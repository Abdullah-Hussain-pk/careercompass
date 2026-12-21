# CareerCompass — Cloud Deployment Guide (Render + Supabase)

This guide walks through every manual step required to publish **CareerCompass** (and optionally the **WebDemo** Java app) to a public HTTPS URL on **Render** backed by **Supabase**.

---

## 1. Create GitHub Repositories & Push

1. Sign in to [GitHub](https://github.com) and create **private** (or public if your instructor requires) repositories:
   - `careercompass` — main semester project (already has git history locally).
   - `java-web-demo` — standalone repo for `lab10-web-demo/WebDemo` (`Dockerfile`, `src/`, `README.md`).
2. Confirm no `.env` or secret file is staged before pushing:
   ```powershell
   git status
   git ls-files | Select-String '\.env$|\.pem$|\.key$'
   ```
   *(Only `.env.example`, `backend/.env.example`, and `frontend/.env.example` should appear.)*
3. Push `careercompass` to your repo:
   ```powershell
   git remote set-url origin https://github.com/<YOUR_USERNAME>/careercompass.git
   git push -u origin main
   ```
4. For the standalone Java WebDemo repo, copy the contents of `lab10-web-demo/WebDemo` to a separate folder and push:
   ```powershell
   cd <folder-with-WebDemo-contents>
   git init -b main
   git add .
   git commit -m "feat: add Lab 10 Java WebDemo"
   git remote add origin https://github.com/<YOUR_USERNAME>/java-web-demo.git
   git push -u origin main
   ```

---

## 2. Verify Supabase Database & Find Every Secret Value

1. Open your [Supabase Dashboard](https://supabase.com/dashboard) and select your CareerCompass project.
2. Make sure the schema migration (`supabase/migrations/001_initial.sql`) has been applied. From your local machine with your `.env` configured in `supabase` mode:
   ```powershell
   npm.cmd run db:setup
   ```
   *(This creates all tables with RLS enabled and inserts the 42 starter career profiles.)*
3. Collect each value from Supabase (**do NOT commit these to Git**):

| Environment Variable | Where to Find It in Supabase |
| --- | --- |
| `SUPABASE_URL` | **Project Settings → API → Project URL** (`https://<ref>.supabase.co`) |
| `SUPABASE_ANON_KEY` | **Project Settings → API → Project API keys → `anon` `public`** |
| `SUPABASE_SERVICE_ROLE_KEY` | **Project Settings → API → Project API keys → `service_role` `secret`** (backend only — never put in `VITE_*`) |
| `DATABASE_URL` | **Project Settings → Database → Connection string → URI → Session pooler** (recommended for Render IPv4 connectivity). Replace `[YOUR-PASSWORD]` with your DB password. |
| `JWT_SECRET` | Generate locally: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |

---

## 3. Create Render Account & Deploy Using `render.yaml` Blueprint

1. Go to [render.com](https://render.com) and create a free account.
2. Click **New + → Blueprint**.
3. Click **Connect GitHub**, authorize Render, and select your `careercompass` repository.
4. Render reads `render.yaml` at the root and proposes two services:
   - **`careercompass-api`** — Docker Web Service (`backend/Dockerfile`, Free plan, health check `/health`).
   - **`careercompass-web`** — Static Site (build command `npm ci && npm run build`, publish dir `dist/web`, SPA rewrite `/*` → `/index.html`).
5. Before clicking **Apply**, paste the secret values prompted for `careercompass-api`:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `FRONTEND_URL` — temporarily enter `https://careercompass-web.onrender.com` (you will confirm/update it right after deploy).
6. For `careercompass-web`, paste:
   - `VITE_API_URL` — temporarily enter `https://careercompass-api.onrender.com` (confirm/update once assigned).
7. Click **Apply** and wait for both builds to finish (first build takes ~3–5 minutes).
8. Check the deployment logs of `careercompass-api` for:
   ```
   CareerCompass API listening on http://0.0.0.0:3000 (supabase)
   ```
   and verify `https://<your-api-url>/health` returns HTTP 200 `{ "status": "ok", "mode": "supabase" }`.

---

## 4. Wire Exact Live URLs After First Deploy

1. Copy the **exact** HTTPS URL assigned to `careercompass-web` (no trailing slash).
2. Open **`careercompass-api` → Environment** and set:
   - `FRONTEND_URL` = exact `careercompass-web` URL (e.g., `https://careercompass-web.onrender.com`).
   - Confirm `COOKIE_SECURE` = `true` and `COOKIE_SAMESITE` = `none` (required because the static site and API are on separate `onrender.com` subdomains).
   - Save changes (triggers automatic redeploy).
3. Copy the **exact** HTTPS URL assigned to `careercompass-api` (no trailing slash).
4. Open **`careercompass-web` → Environment** and confirm:
   - `VITE_API_URL` = exact `careercompass-api` URL.
   - If you changed it, click **Manual Deploy → Clear build cache & deploy** (Vite bakes `VITE_API_URL` in at build time).

---

## 5. Update Supabase Auth Redirect & Site URLs

1. In Supabase Dashboard, go to **Authentication → URL Configuration**.
2. Set **Site URL** to your exact live frontend HTTPS URL (`https://careercompass-web.onrender.com`).
3. Under **Redirect URLs**, add:
   - `https://careercompass-web.onrender.com/**`
   - `http://localhost:5174/**` (keep for local development)
4. Click **Save**.

---

## 6. (Optional) Deploy the Java WebDemo on Render

1. Click **New + → Web Service** → connect `java-web-demo`.
2. Choose **Runtime: Docker**, **Instance Type: Free**.
3. Click **Create Web Service** and open the assigned HTTPS URL to confirm `"CareerCompass"`, `"Server is running."`, and the UTC timestamp.

---

## 7. Verify Live Site

1. Open your frontend HTTPS URL in an **incognito/private window** and verify register/login, assessment/matches, and refresh on deep pages.
2. Open the same URL on a **second device** (e.g., phone over mobile data) and verify it loads over HTTPS.
3. Capture screenshots for your submission and fill in the remaining rows of `TESTING_LOG.md`.

---

## 8. Troubleshooting

| Issue | Likely Cause | Fix |
| --- | --- | --- |
| **CORS error in browser console** | `FRONTEND_URL` missing, wrong scheme (`http` vs `https`), or has a trailing slash | Set `FRONTEND_URL` on `careercompass-api` to the exact `https://...` origin with **no trailing slash** and redeploy. |
| **Login succeeds but immediately returns 401 / logged out** | Cross-site cookie blocked between `*.onrender.com` subdomains | Ensure `COOKIE_SECURE=true` and `COOKIE_SAMESITE=none` are set on `careercompass-api`. Note some browsers block third-party cookies in strict incognito mode; if needed, deploy single-origin using the root `Dockerfile` on one Render Web Service (serves both `/api` and `dist/web` from the same URL). |
| **502 Bad Gateway / port mismatch** | App listening on `127.0.0.1` or wrong port | Confirm `HOST=0.0.0.0`, `PORT=3000` (Render sets `PORT` automatically and our code reads `process.env.PORT`). Check `/health` endpoint in logs. |
| **First request hangs for ~50–60 seconds** | Render Free tier cold start (spins down after 15 min idle) | Wait ~1 minute and refresh; warn evaluators during your demo to open the link a minute early. |
| **Startup crash: "Configure Supabase URL, anon key..."** | Missing or misspelled environment variable | Verify `SUPABASE_URL` (starts with `https://`), `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `DATABASE_URL` in Render Environment settings. |
| **Database connection / SSL error (`ENETUNREACH` or `self-signed certificate`)** | Direct IPv6 host used instead of pooler, or SSL disabled | Switch `DATABASE_URL` to Supabase **Session pooler** URI (IPv4-compatible) and keep `DATABASE_SSL=true`. |
| **Frontend calls `/api/...` on static site (404/HTML)** | `VITE_API_URL` was not set before building | Set `VITE_API_URL` in `careercompass-web` Environment settings and trigger **Manual Deploy → Clear build cache & deploy**. |
| **Career Assistant returns 503** | Optional TCP chatbot server (`apps/chatbot`) is not running in this single-container service | Expected if you did not deploy a separate chatbot sidecar; all core CareerCompass workflows continue working normally. |
