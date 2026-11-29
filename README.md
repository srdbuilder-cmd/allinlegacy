# Elder Care Financial Planner (All In Legacy)

Compare three paths for aging parents:

1. Move to a professional care facility
2. Build a casita on the adult child's lot
3. Sell and build a new multi-generational home

The Decision tab gives a plain-English verdict. Your Situation holds family numbers. Scenarios and Projection show the paths. Defaults holds care costs, home-care hours, rental assumptions, and economics.

This is a planning tool for the All In Planner and Strong Roots Legacy program. It is not tax, legal, or investment advice.

## Local development

```bash
npm install
cp .dev.vars.example .dev.vars   # set JWT_SECRET (32+ chars)
npx wrangler d1 migrations apply allin-legacy-prod --local
npm run dev:worker               # terminal 1 — API on :8787
npm run dev                      # terminal 2 — UI with /api proxy
```

Open Vite’s URL (usually `http://localhost:5173`). Sign in from the plans bar to save named projections to D1.

Without the worker, the app still runs from `localStorage` only.

```bash
npm test
npm run build
npm run preview
```

### One-time production D1 (before cloud save works in prod)

1. `npx wrangler d1 create allin-legacy-prod` — paste `database_id` into `wrangler.toml`.
2. `npx wrangler d1 migrations apply allin-legacy-prod --remote`
3. `npx wrangler secret put JWT_SECRET` on the `allin-legacy-prod` Worker.
4. Deploy as usual (`npm run build && npx wrangler deploy`).

## Deploy (Cloudflare Workers)

There is only a `main` branch. Cloudflare **Workers Builds** watches that branch: every push to `main` builds and goes live. No pull request is required.

The Worker name in `wrangler.toml` is **`allinlegacy`** (same as the Workers & Pages Git connection). Do not use a second Worker name or `legacy` will serve CI deploys without `JWT_SECRET`.

### One-time Cloudflare setup

1. Open [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages).
2. **Create** → **Import a repository** → connect the GitHub account that owns `srdbuilder-cmd/allinlegacy` (or `AllInLegacy`).
3. Select this repository.
4. Use these build settings:

   | Setting | Value |
   | --- | --- |
   | Worker name | `allinlegacy` |
   | Production branch | `main` |
   | Build command | `npm run build` |
   | Deploy command | `npx wrangler deploy` |
   | Root directory | `/` (leave default) |

5. **Save and Deploy**. Cloudflare creates the Worker, generates a build token, and publishes the first version.
6. **Required for sign-in:** Worker → **Settings** → **Variables and Secrets** → add secret **`JWT_SECRET`** (32+ random characters; e.g. `openssl rand -base64 32`). Without it, register/login returns **Auth is not configured**. Workers Builds does not set this for you; add it once in the dashboard (or `npx wrangler secret put JWT_SECRET` from a logged-in Mac).
7. Preview at `https://allin-legacy-prod.<your-subdomain>.workers.dev`.
8. Custom domain is in `wrangler.toml` (`legacy.buildwithstrongroots.com`); `wrangler deploy` attaches it. Without that, the hostname may hit an older Worker without secrets.

After that, `git push origin main` is the release. Cloudflare will show each build under the Worker → **Deployments**.

Do not also add a GitHub Actions deploy workflow for the same Worker. Two pipelines on `main` would publish twice.

### Deploy from this machine (optional)

```bash
npx wrangler login
npm run deploy:local
```

### After you add a second branch later

If you later add `dev` or pull requests, turn on **non-production branch builds** in Worker → **Settings** → **Build**. Those commits get a preview URL and do not replace production. Until then, treat `main` as live.

## Project layout

```
src/
  App.jsx                  header + tabs
  state/                   defaults, plan hook, localStorage store
  lib/                     finance, care, rental, projection, compare
  components/tabs/         Decision, Situation, Scenarios, Projection, Defaults
```
