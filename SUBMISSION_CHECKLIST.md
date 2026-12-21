# Lab 10 — Submission Checklist

Maps every requirement in the Lab 10 sheet to the prepared files in this workspace. Items marked **ACTION REQUIRED** must be completed manually after you deploy and run the live apps.

## 1. Desktop JAR Practice Task (`DesktopDemo`)

| Submission Item | Location / Status | Notes |
| --- | --- | --- |
| NetBeans Ant-compatible source project | `lab10-desktop-jar/DesktopDemo/` | Includes `src/desktopapp/CalculatorForm.java`, `build.xml`, `manifest.mf`, `nbproject/` |
| NetBeans source ZIP | `submission/DesktopDemo-source.zip` | Excludes `build/` classes; includes `dist/DesktopDemo.jar` and docs |
| Setup & run instructions | `lab10-desktop-jar/DesktopDemo/README.md` | Covers Java version, `java -jar`, `javac` + `jar cfe`, and Ant |
| Viva structure explanation | `lab10-desktop-jar/DesktopDemo/EXPLANATION.md` | Covers JAR layout, EDT, manifest, validation, and viva Q&A |
| Runnable JAR file | `lab10-desktop-jar/DesktopDemo/dist/DesktopDemo.jar` | Built with `--release 8` and verified with `CalcVerify` + launch check |
| Testing log | `lab10-desktop-jar/DesktopDemo/TESTING_LOG.md` | Automated tests filled; modal `JOptionPane` invalid-input checks marked manual |
| Screenshots running outside NetBeans | **ACTION REQUIRED** | Double-click or run `java -jar dist/DesktopDemo.jar`, test valid (`5 + 7 = 12.0`), Subtract, Multiply, Clear, and invalid input popup, then take screenshots |

## 2. Web Deployment Demo (`WebDemo`)

| Submission Item | Location / Status | Notes |
| --- | --- | --- |
| Standalone deployable project | `lab10-web-demo/WebDemo/` | Root has `Dockerfile`, `src/webapp/WebMain.java`, `README.md`, `TESTING_LOG.md`, `.dockerignore`, `.gitignore` |
| WebDemo source ZIP | `submission/WebDemo-source.zip` | Clean source ZIP without compiled classes or JARs |
| Multi-stage Dockerfile | `lab10-web-demo/WebDemo/Dockerfile` | `eclipse-temurin:17-jdk` build → `eclipse-temurin:17-jre` runtime |
| Testing log | `lab10-web-demo/WebDemo/TESTING_LOG.md` | Default port 8080 and `PORT=9090` verified locally |
| Docker build verification | **ACTION REQUIRED** | Docker not installed locally; verified on Render build or local Docker if installed |
| Optional live demo URL & screenshot | **ACTION REQUIRED** | Push `lab10-web-demo/WebDemo` to `java-web-demo` repo and deploy on Render |

## 3. Semester Project — CareerCompass (Mandatory Web Project)

| Submission Item | Location / Status | Notes |
| --- | --- | --- |
| Source & deployment ZIP | `submission/CareerCompass-source.zip` | Excludes `node_modules`, `dist`, `.data`, `.env`, and any secret files |
| Backend Dockerfile (multi-stage, non-root) | `backend/Dockerfile` (and root `Dockerfile`) | `node:22-alpine`, production deps only, `USER node`, port `3000` |
| Render Blueprint | `render.yaml` | Backend Docker web service (`/health`, `sync:false` secrets) + Frontend static site (SPA rewrite) |
| Env templates (placeholders only) | `.env.example`, `backend/.env.example`, `frontend/.env.example` | No real credentials anywhere in git or ZIPs |
| Health check endpoint | `GET /health` and `GET /api/health` | Returns HTTP 200 `{ status: 'ok', mode }` |
| CORS from `FRONTEND_URL` | `apps/api/src/config/config.ts`, `apps/api/src/main.ts` | Supports comma-separated origins + localhost dev origins |
| Frontend API base URL | `apps/web/src/api/apiClient.ts` | Reads `VITE_API_URL` (falls back to same-origin `/api`) |
| Click-by-click deploy guide | `DEPLOY_GUIDE.md` | Covers GitHub, Supabase keys, Render Blueprint, Auth URLs, troubleshooting |
| Project README | `README.md` | Updated with Lab 10 deployment details if needed |
| Testing log (3+ valid, 3+ invalid) | `TESTING_LOG.md` | Local smoke-test results filled; live HTTPS checks marked `TO RUN ON LIVE SITE` |
| Public live HTTPS URL | **ACTION REQUIRED** | Deploy via `render.yaml` following `DEPLOY_GUIDE.md` |
| Deployment logs screenshot | **ACTION REQUIRED** | Screenshot Render build & live startup log (`listening on http://0.0.0.0:3000`) |
| Browser screenshot (incognito) | **ACTION REQUIRED** | Open live HTTPS URL in incognito/private window and screenshot working app |
| Browser screenshot (second device) | **ACTION REQUIRED** | Open live HTTPS URL on a phone/second device over mobile data and screenshot |

## 4. Security Verification

- [x] `.gitignore` excludes `.env`, `.env.*`, `*.pem`, `*.key`, credential/service-account JSONs, `.data/`, `node_modules/`, `dist/` (except `DesktopDemo/dist/DesktopDemo.jar`).
- [x] `.dockerignore` excludes `.env`, `.env.*`, `*.pem`, `*.key`, credential/service-account JSONs, `.data/`, `node_modules`, `dist`, `submission`, `lab10-*`.
- [x] Secret scan of all tracked files and git history returned **0 real secrets**.
- [x] `git ls-files` confirmed no `.env` or credential file is tracked.
- [ ] **ACTION REQUIRED**: Paste real Supabase credentials directly in Render Dashboard — never commit them.
