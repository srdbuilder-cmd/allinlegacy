import { hashPassword, verifyPassword, signJwt, verifyJwt, bearerToken } from './auth.js';

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = String(env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
  if (!origin || allowed.length === 0 || allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin || allowed[0] || '*';
    headers.Vary = 'Origin';
  }
  return headers;
}

function json(data, status, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...extra } });
}

function nowIso() {
  return new Date().toISOString();
}

async function readJson(request, maxBytes = 1_500_000) {
  const text = await request.text();
  if (text.length > maxBytes) throw new Error('Payload too large');
  return text ? JSON.parse(text) : {};
}

async function requireAuth(request, env) {
  const token = bearerToken(request);
  if (!token) return null;
  const secret = env.JWT_SECRET;
  if (!secret) return null;
  return verifyJwt(token, secret);
}

async function getUser(db, userId) {
  return db.prepare('SELECT id, email, role, created_at FROM users WHERE id = ?').bind(userId).first();
}

async function ensureWorkspace(db, userId) {
  const row = await db.prepare('SELECT user_id FROM workspaces WHERE user_id = ?').bind(userId).first();
  if (row) return;
  await db
    .prepare('INSERT INTO workspaces (user_id, plans_json, active_plan_id, updated_at) VALUES (?, ?, ?, ?)')
    .bind(userId, '[]', null, nowIso())
    .run();
}

async function getSystemDefaults(db) {
  const row = await db.prepare('SELECT defaults_json FROM system_defaults WHERE id = 1').first();
  if (!row?.defaults_json) return null;
  try {
    return JSON.parse(row.defaults_json);
  } catch {
    return null;
  }
}

function parsePlans(json) {
  try {
    const plans = JSON.parse(json || '[]');
    return Array.isArray(plans) ? plans : [];
  } catch {
    return [];
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/')) {
      try {
        return await handleApi(request, url, env, cors);
      } catch (err) {
        console.error('API error', url.pathname, err);
        const message = err?.message === 'Payload too large' ? err.message : 'Server error';
        const status = err?.message === 'Payload too large' ? 413 : 500;
        return json({ error: message }, status, cors);
      }
    }

    return env.ASSETS.fetch(request);
  },
};

async function handleApi(request, url, env, cors) {
  const db = env.DB;
  if (!db) {
    return json({ error: 'Database not configured' }, 503, cors);
  }

  if (url.pathname === '/auth/register' && request.method === 'POST') {
    try {
      const body = await readJson(request);
      const email = String(body.email || '')
        .trim()
        .toLowerCase();
      const password = String(body.password || '');
      if (!email.includes('@') || password.length < 8) {
        return json({ error: 'Valid email and password (8+ chars) required' }, 400, cors);
      }
      if (!env.JWT_SECRET) {
        return json({ error: 'Auth is not configured' }, 503, cors);
      }
      const existing = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
      if (existing) return json({ error: 'Email already registered' }, 409, cors);

      const userCount = await db.prepare('SELECT COUNT(*) AS c FROM users').first();
      const role = Number(userCount?.c) === 0 ? 'admin' : 'user';
      const id = crypto.randomUUID();
      const password_hash = await hashPassword(password);
      const createdAt = nowIso();
      await db
        .prepare('INSERT INTO users (id, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(id, email, password_hash, role, createdAt)
        .run();
      await ensureWorkspace(db, id);
      const token = await signJwt({ sub: id, email, role }, env.JWT_SECRET);
      const user = await getUser(db, id);
      return json({ token, user }, 201, cors);
    } catch (err) {
      console.error('register failed', err);
      const detail = err?.message || String(err);
      const status = detail.toLowerCase().includes('unique') || detail.toLowerCase().includes('constraint') ? 409 : 500;
      return json({ error: status === 500 ? 'Server error' : detail }, status, cors);
    }
  }

  if (url.pathname === '/auth/login' && request.method === 'POST') {
    const body = await readJson(request);
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const password = String(body.password || '');
    const row = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
    if (!row || !(await verifyPassword(password, row.password_hash))) {
      return json({ error: 'Invalid credentials' }, 401, cors);
    }
    const token = await signJwt({ sub: row.id, email: row.email, role: row.role }, env.JWT_SECRET);
    const user = await getUser(db, row.id);
    return json({ token, user }, 200, cors);
  }

  const auth = await requireAuth(request, env);
  if (!auth?.sub) {
    return json({ error: 'Unauthorized' }, 401, cors);
  }

  if (url.pathname === '/auth/me' && request.method === 'GET') {
    const user = await getUser(db, auth.sub);
    if (!user) return json({ error: 'Unauthorized' }, 401, cors);
    return json({ user }, 200, cors);
  }

  await ensureWorkspace(db, auth.sub);

  if (url.pathname === '/api/me/workspace' && request.method === 'GET') {
    const ws = await db.prepare('SELECT plans_json, active_plan_id FROM workspaces WHERE user_id = ?').bind(auth.sub).first();
    const systemDefaults = await getSystemDefaults(db);
    return json(
      {
        plans: parsePlans(ws?.plans_json),
        activePlanId: ws?.active_plan_id || null,
        systemDefaults,
        isAdmin: auth.role === 'admin',
      },
      200,
      cors
    );
  }

  if (url.pathname === '/api/me/workspace' && request.method === 'PUT') {
    const body = await readJson(request);
    const plans = Array.isArray(body.plans) ? body.plans : [];
    const activePlanId = body.activePlanId ?? null;
    if (plans.length > 50) return json({ error: 'Too many plans' }, 400, cors);
    await db
      .prepare('UPDATE workspaces SET plans_json = ?, active_plan_id = ?, updated_at = ? WHERE user_id = ?')
      .bind(JSON.stringify(plans), activePlanId, nowIso(), auth.sub)
      .run();
    return json({ ok: true }, 200, cors);
  }

  if (url.pathname === '/api/admin/system-defaults' && auth.role !== 'admin') {
    return json({ error: 'Forbidden' }, 403, cors);
  }

  if (url.pathname === '/api/admin/system-defaults' && request.method === 'GET') {
    const defaults = await getSystemDefaults(db);
    return json({ defaults }, 200, cors);
  }

  if (url.pathname === '/api/admin/system-defaults' && request.method === 'PUT') {
    const body = await readJson(request);
    if (!body.defaults || typeof body.defaults !== 'object') {
      return json({ error: 'defaults object required' }, 400, cors);
    }
    const jsonStr = JSON.stringify(body.defaults);
    const existing = await db.prepare('SELECT id FROM system_defaults WHERE id = 1').first();
    if (existing) {
      await db.prepare('UPDATE system_defaults SET defaults_json = ?, updated_at = ? WHERE id = 1').bind(jsonStr, nowIso()).run();
    } else {
      await db.prepare('INSERT INTO system_defaults (id, defaults_json, updated_at) VALUES (1, ?, ?)').bind(jsonStr, nowIso()).run();
    }
    return json({ ok: true }, 200, cors);
  }

  if (url.pathname === '/api/me/shares/incoming' && request.method === 'GET') {
    const user = await getUser(db, auth.sub);
    const rows = await db
      .prepare(
        `SELECT s.id, s.owner_user_id, s.recipient_email, s.plan_id, s.permission, s.created_at, u.email AS owner_email
         FROM plan_shares s
         LEFT JOIN users u ON u.id = s.owner_user_id
         WHERE s.recipient_email = ?
         ORDER BY s.created_at DESC`
      )
      .bind(user.email)
      .all();
    return json({ shares: rows.results || [] }, 200, cors);
  }

  if (url.pathname === '/api/me/shares' && request.method === 'POST') {
    const body = await readJson(request);
    const recipientEmail = String(body.recipientEmail || '')
      .trim()
      .toLowerCase();
    const planId = String(body.planId || '');
    if (!recipientEmail.includes('@') || !planId) return json({ error: 'planId and recipientEmail required' }, 400, cors);
    const ws = await db.prepare('SELECT plans_json FROM workspaces WHERE user_id = ?').bind(auth.sub).first();
    const plans = parsePlans(ws?.plans_json);
    const found = plans.find((p) => p.id === planId);
    if (!found) return json({ error: 'Plan not found' }, 404, cors);
    const id = crypto.randomUUID();
    await db
      .prepare(
        `INSERT INTO plan_shares (id, owner_user_id, recipient_email, plan_id, plan_snapshot_json, permission, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(id, auth.sub, recipientEmail, planId, JSON.stringify(found.plan || {}), body.permission === 'write' ? 'write' : 'read', nowIso())
      .run();
    return json({ id }, 201, cors);
  }

  const acceptMatch = url.pathname.match(/^\/api\/me\/shares\/([^/]+)\/accept$/);
  if (acceptMatch && request.method === 'POST') {
    const shareId = acceptMatch[1];
    const user = await getUser(db, auth.sub);
    const share = await db
      .prepare('SELECT * FROM plan_shares WHERE id = ? AND recipient_email = ?')
      .bind(shareId, user.email)
      .first();
    if (!share) return json({ error: 'Share not found' }, 404, cors);
    const ws = await db.prepare('SELECT plans_json, active_plan_id FROM workspaces WHERE user_id = ?').bind(auth.sub).first();
    const plans = parsePlans(ws?.plans_json);
    const newPlan = {
      id: crypto.randomUUID(),
      name: `Shared ${share.plan_id.slice(0, 8)}`,
      plan: JSON.parse(share.plan_snapshot_json || '{}'),
      updatedAt: nowIso(),
    };
    plans.push(newPlan);
    await db
      .prepare('UPDATE workspaces SET plans_json = ?, active_plan_id = ?, updated_at = ? WHERE user_id = ?')
      .bind(JSON.stringify(plans), newPlan.id, nowIso(), auth.sub)
      .run();
    return json({ plan: newPlan, plans, activePlanId: newPlan.id }, 200, cors);
  }

  return json({ error: 'Not found' }, 404, cors);
}