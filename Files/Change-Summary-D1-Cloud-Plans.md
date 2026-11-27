# D1 cloud plans and auth (Phase 2)

**Date executed:** 2026-11-27

## Summary

All In Legacy now ships a Worker API with D1 for accounts, named saved plans, org defaults (admin), and read-only plan sharing. The SPA still works offline via localStorage until the user signs in.

## Changes

- `worker/src/index.js` — auth, workspace CRUD, admin system defaults, share + accept.
- `worker/migrations/0001_init.sql` — users, workspaces, system_defaults, plan_shares.
- `wrangler.toml` — Worker `main`, D1 binding, assets.
- Client: `planApi.js`, `authStore.js`, `mergePlan.js`, `PlansBar.jsx`, `usePlanState` cloud sync.
- `vite.config.js` — dev proxy to Wrangler on :8787.

## Prod checklist

1. Create D1 and update `database_id` in `wrangler.toml`.
2. `npx wrangler d1 migrations apply allin-legacy-prod --remote`
3. `npx wrangler secret put JWT_SECRET`
4. Deploy Worker + SPA.