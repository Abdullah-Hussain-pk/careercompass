# Netlify Deployment (Frontend + API + Chatbot, no Render needed)

CareerCompass deploys as one Netlify project:

- **Website:** built by Vite into `dist/web` and served from Netlify's CDN.
- **Backend:** the NestJS API and the Career Assistant TCP server run together in one long-lived
  **Netlify Server** process (`netlify/server/index.mjs`, Node.js 24+).
- **Database/Auth:** Supabase (PostgreSQL + Auth). No Render or credit card required.

The browser calls `/api/*` on the same domain, so there is no CORS or cross-site cookie issue and
`VITE_API_URL` must be left **empty/unset**.

## 1. Create a new Supabase project

1. Sign in at [supabase.com](https://supabase.com) and create a free project. Wait until it is
   healthy (Database + Auth ready).
2. Open **Project Settings → Database → Connection string → URI → Session pooler** and copy the
   `postgresql://...` URI. Replace `[YOUR-PASSWORD]` with your database password.
3. Open **Project Settings → API** and copy:
   - Project URL (`https://<ref>.supabase.co`)
   - `anon` public key
   - `service_role` secret key (server-only; never put it in frontend code)
4. Apply the schema and seed the 42 starter careers. Put the new values in your local `.env`
   (`APP_MODE=supabase`, the keys above, `DATABASE_SSL=true`) and run:

   ```powershell
   npm.cmd run db:setup
   ```

   (Do not commit `.env`; keep `.env`/`.env.supabase.bak` local only.)

## 2. Set Netlify environment variables

Netlify UI: **Project configuration → Environment variables**. Add the variables below with the
**Functions** scope (they are read by the Netlify Server at runtime). Keep a copy in **Build** scope
too if you also run scripts during builds.

| Variable | Example value | Notes |
| --- | --- | --- |
| `SUPABASE_URL` | `https://<new-ref>.supabase.co` | Must start with `https://` |
| `SUPABASE_ANON_KEY` | `<anon key>` | Public client key |
| `SUPABASE_SERVICE_ROLE_KEY` | `<service role key>` | Secret; server only |
| `DATABASE_URL` | `postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres` | Session pooler URI |
| `JWT_SECRET` | long random string (e.g. 48+ chars) | Set explicitly, otherwise sessions reset on every restart |
| `FRONTEND_URL` | `https://careercompass-9hul.netlify.app` | Allowed Origin / CSP connect source; default is this URL |

Also:

- **Remove `VITE_API_URL`** (or leave it empty) so the website calls the same-origin `/api`. If it is
  set, trigger a new deploy because Vite bakes it in at build time.
- `APP_MODE=supabase`, `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=lax`,
  `DATABASE_SSL=true` and the `FRONTEND_URL` default are already applied by
  `netlify/server/env.mjs`, so you do not have to set them (you may set them explicitly if you
  prefer).
- `PORT` is provided by Netlify automatically. `netlify.toml` pins `NODE_VERSION = "24"` because
  Netlify Server requires Node 24+.

After changing environment variables, redeploy the site so the server receives the new values.

## 3. Deploy

Push to `main` (or click **Trigger deploy** in Netlify). The build runs `npm run build`, which
compiles `dist/api`, `dist/chatbot`, and `dist/web`. `netlify/server/index.mjs` starts:

1. The chatbot TCP server on `127.0.0.1:5000` (internal only; if it cannot start, the REST API
   still runs and `/api/chatbot` returns its friendly unavailable message).
2. The NestJS API on Netlify's `PORT`, handling `/api/*` and `/health`.

`netlify.toml` intentionally has no SPA `/* -> /index.html` rewrite: the app uses hash routing
(`#overview`, `#matches`, ...), and the rewrite would swallow `/api/*` before it reaches the
server.

## 4. Verify

- `https://careercompass-9hul.netlify.app/` loads the CareerCompass login screen.
- `https://careercompass-9hul.netlify.app/health` returns `{"status":"ok","mode":"supabase"}`.
- `https://careercompass-9hul.netlify.app/api/meta` returns JSON (not HTML).
- Register or log in, complete the assessment, view matches/roadmap, and open the Career
  Assistant.

## Local check of the Netlify Server entry

```powershell
npm.cmd run build
# Demo-mode smoke test without Supabase (override the production defaults):
$env:NODE_ENV='development'; $env:APP_MODE='demo'; $env:COOKIE_SECURE='false'
$env:FRONTEND_URL='http://localhost:5174'; $env:PORT='3100'; $env:CHATBOT_PORT='5055'
$env:DEMO_DATA_DIR='memory://netlify-test'; $env:JWT_SECRET='local-test-secret'
npm.cmd run start:netlify
```

Then check `http://127.0.0.1:3100/health`, `/api/meta`, login, and `/api/chatbot`.
