const API_BASE = '';

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { error: text || 'Invalid response' };
  }
  if (!res.ok) {
    const err = new Error(data?.error || res.statusText || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

export function login(email, password) {
  return api('/auth/login', { method: 'POST', body: { email, password } });
}

export function register(email, password) {
  return api('/auth/register', { method: 'POST', body: { email, password } });
}

export function fetchWorkspace(token) {
  return api('/api/me/workspace', { token });
}

export function saveWorkspace(token, workspace) {
  return api('/api/me/workspace', { method: 'PUT', token, body: workspace });
}

export function saveSystemDefaults(token, defaults) {
  return api('/api/admin/system-defaults', { method: 'PUT', token, body: { defaults } });
}

export function fetchIncomingShares(token) {
  return api('/api/me/shares/incoming', { token });
}

export function createShare(token, recipientEmail, planId) {
  return api('/api/me/shares', { method: 'POST', token, body: { recipientEmail, planId, permission: 'read' } });
}

export function acceptShare(token, shareId) {
  return api(`/api/me/shares/${shareId}/accept`, { method: 'POST', token });
}