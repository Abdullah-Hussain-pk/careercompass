# CareerCompass — Testing Log

Local environment: Windows, Node.js `v24.18.0`, npm `11.16.0`, compiled API (`dist/api/apps/api/src/main.js`) running in `APP_MODE=demo` with isolated in-memory PostgreSQL (`DEMO_DATA_DIR=memory://smoke`), `DOTENV_CONFIG_PATH=nonexistent.env` (to verify default `PORT=3000`), `HOST=0.0.0.0`, `FRONTEND_URL=http://localhost:5174`.

## Local Build & Automated Test Suite

| Test | Input | Expected | Actual | Pass/Fail |
| --- | --- | --- | --- | --- |
| TypeScript & production build | `npm.cmd run build` (`typecheck`, API, chatbot, Vite web) | Exit 0, zero errors | `BUILD_EXIT=0` (`dist/web/index.html`, CSS/JS bundles built in 14.59s; chunk-size warning only) | Pass |
| Automated Vitest suite | `npm.cmd test` | All tests pass | `TEST_EXIT=0` — 5 test files passed, 34/34 tests passed (25.43s) | Pass |

## Local HTTP Smoke Tests (Real Requests vs Built Server)

| Test | Input | Expected | Actual | Pass/Fail |
| --- | --- | --- | --- | --- |
| Startup port & host default | Start server with `PORT` unset | Listens on `http://0.0.0.0:3000` | `CareerCompass API listening on http://0.0.0.0:3000 (demo)` | Pass |
| Valid: Root health check | `GET /health` | HTTP 200 `{ status: "ok" }` | HTTP 200 `{"status":"ok","mode":"demo"}` | Pass |
| Valid: API health check | `GET /api/health` | HTTP 200 `{ status: "ok" }` | HTTP 200 `{"status":"ok","mode":"demo"}` | Pass |
| Valid: Register student | `POST /api/auth/register` (`Smoke Student`, `smoketest@university.edu.pk`, valid password) | HTTP 201, returns user, sets `cc_access` cookie | HTTP 201, `user=smoketest@university.edu.pk`, `cookie=true` | Pass |
| Valid: Login student | `POST /api/auth/login` (registered email + password) | HTTP 201, returns student user | HTTP 201, `role=student` | Pass |
| Valid: Read careers endpoint | `GET /api/careers` (authenticated cookie) | HTTP 200, array of active careers | HTTP 200, `count=42` | Pass |
| Valid: DB-writing profile update | `PUT /api/me` (`name`, `degree`, `semester`, `cgpa`, `bio`, `specialty`) | HTTP 200, updated profile persisted | HTTP 200, `name="Smoke Student Updated"`, `degree="BS Software Engineering"` | Pass |
| Invalid: Wrong password login | `POST /api/auth/login` (valid email, wrong password) | HTTP 401 unauthorized | HTTP 401 `Email or password is incorrect.` | Pass |
| Invalid: Malformed email | `POST /api/auth/register` (`email: "not-an-email"`) | HTTP 400 validation error | HTTP 400 `email: Invalid email` | Pass |
| Invalid: Empty required field | `POST /api/auth/register` (`name: ""`) | HTTP 400 validation error | HTTP 400 `name: String must contain at least 2 character(s)` | Pass |
| Invalid: Duplicate registration | `POST /api/auth/register` (existing email) | HTTP 400/409 rejected | HTTP 400 `An account with this email already exists.` | Pass |

## Live Deployment Checks (Pending User Deployment)

| Test | Input | Expected | Actual | Pass/Fail |
| --- | --- | --- | --- | --- |
| Backend Docker image build | `docker build -f backend/Dockerfile .` | Multi-stage image builds cleanly as non-root `node` | NOT VERIFIED locally (Docker not installed) — runs on Render | Unverified |
| Live backend health check | `GET https://<api>.onrender.com/health` | HTTP 200 `{"status":"ok","mode":"supabase"}` | TO RUN ON LIVE SITE | Pending Manual |
| Live frontend HTTPS load (incognito) | Open `https://<web>.onrender.com` in incognito window | Loads React UI with no CORS errors | TO RUN ON LIVE SITE | Pending Manual |
| Live Supabase register/login + DB persistence | Register & update profile on live site, refresh page | Account & profile persist in Supabase PostgreSQL | TO RUN ON LIVE SITE | Pending Manual |
| Live second-device access | Open live HTTPS URL on phone (mobile data) | App loads and works over HTTPS | TO RUN ON LIVE SITE | Pending Manual |
