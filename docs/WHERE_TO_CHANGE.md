# CareerCompass: Where to change things (viva cheat sheet)

Every source file starts with a header comment (FILE / PURPOSE / USED BY / HOW TO CHANGE). Search the project for `CHANGE HERE` to jump to the exact lines.

## Folder map

| Folder | What lives there |
|---|---|
| `apps/web/src/` | The website (React). `main.tsx` starts it, `App.tsx` is the shell. |
| `apps/web/src/pages/student/` | Student pages: overview, assessment, matches, career detail, roadmap, consultations |
| `apps/web/src/pages/counsellor/` | Counsellor workspace |
| `apps/web/src/pages/admin/` | Admin pages: overview, knowledge base, career editor, proposals, users, scoring weights |
| `apps/web/src/pages/expert/` | Industry expert workspace |
| `apps/web/src/components/` | Reusable pieces: Button, Modal, EmptyState, RadarChart, CareerCard, PageHeading, StatCard |
| `apps/web/src/lib/` | Small helpers: date/role/initials formatting, career icons |
| `apps/web/src/api/` | `apiClient.ts`, the one function that calls the backend |
| `apps/web/src/styles/` | CSS split by purpose (base, layout, components, pages, responsive, counsellor theme) |
| `apps/api/src/controllers/` | The API routes (URLs), grouped by topic |
| `apps/api/src/services/` | `career.service.ts`, the business logic behind the routes |
| `apps/api/src/auth/` | Login, cookies, role guard, `@Roles` / `@Public` tags |
| `apps/api/src/schemas/` | Validation rules for career data |
| `apps/api/src/database/` | Database connection, seed data, row-to-object mappers |
| `apps/api/src/config/` | Reads `.env` settings |
| `apps/api/src/middleware/` | Anti-forgery check and rate limiting |
| `apps/api/src/filters/` | Turns errors into clean messages |
| `apps/chatbot/src/` | Multi-client TCP socket server (`server.ts`), Base64 protocol (`protocol.ts`), rule-based commands (`commands.ts`), CLI client (`client.ts`) |
| `packages/shared/` | Code used by website, API, and chatbot: questions, skills, scoring, starter careers, chatbot types |
| `supabase/migrations/` | SQL that creates the tables |
| `scripts/` | Command-line helpers (setup, roles, evaluation, demo accounts) |
| `tests/` | Automated tests |

## If the professor says...

| If the professor says... | Open this file | Edit this |
|---|---|---|
| "Change the scoring formula" | `packages/shared/scoring.ts` | `rankCareers` (interest, skill coverage, academic fit) |
| "Change the weights (50/35/15)" | `packages/shared/scoring-weights.ts` | `defaultWeights`. Live values: admin Scoring page |
| "Penalise a wrong degree less/more" | `packages/shared/scoring.ts` | the `0.25` in `eligibility` |
| "Show top 5 instead of top 10 matches" | `apps/api/src/services/career.service.ts` | the `.slice(0, 10)` in `recommendations`, `assessment`, `context` |
| "Add or reword an assessment question" | `packages/shared/assessment-questions.ts` | the `activities` lists |
| "Change the 1-5 rating words" | `apps/web/src/pages/student/AssessmentPage.tsx` | the arrays near `Dislike a lot` / `Beginner` |
| "Add a new skill" | `packages/shared/skill-catalog.ts` | a new row in `skillCatalog` (then give careers a level for it) |
| "Add a new career" | `packages/shared/starter-careers.data.ts` (or admin Knowledge Base page) | a new row in `rows` |
| "Change a career's required skills" | admin Knowledge Base page, or `starter-careers.data.ts` | the `{ skill: level }` object |
| "Change the colours of the website" | `apps/web/src/styles/base.css` | the variables at the top of `:root` |
| "Change the counsellor's light theme" | `apps/web/src/styles/counsellor-theme.css` | variables in `.role-counsellor` |
| "Change the font" | `apps/web/src/styles/base.css` | `font-family` in `:root` |
| "Change a button's look" | `apps/web/src/styles/base.css` | the `.button` rules |
| "Change a page title or description" | the page file in `apps/web/src/pages/...` | the `<PageHeading title=... eyebrow=...>` |
| "Rename a menu item / add a page" | `apps/web/src/App.tsx` | the `navs` list, then the page switch |
| "Change the sidebar text or footer" | `apps/web/src/App.tsx` | the JSX in the sidebar / footer |
| "Rename a role label (Industry expert...)" | `apps/web/src/lib/formatters.ts` | `roleLabel` |
| "Change the date/time format" | `apps/web/src/lib/formatters.ts` | `dateTime` |
| "Change the demo login buttons/password" | `apps/web/src/pages/LoginPage.tsx` and `apps/api/src/database/database.ts` | demo credentials in both |
| "Add a new API endpoint" | a file in `apps/api/src/controllers/` | add a method with `@Get/@Post(...)` and call a service method |
| "Add the logic behind an endpoint" | `apps/api/src/services/career.service.ts` | add an `async` method |
| "Register a new controller" | `apps/api/src/app.module.ts` | the `controllers` list |
| "Who can call this endpoint?" | the controller | the `@Roles(...)` tag above the method |
| "Make an endpoint public" | the controller | replace `@Roles` with `@Public()` |
| "Add a database column or table" | `supabase/migrations/001_initial.sql` | the `create table`; then `database/mappers.ts` and `packages/shared/riasec-types.ts` |
| "Add a field to the user profile" | `riasec-types.ts` (User), `mappers.ts` (`asUser`), `career.service.ts` (`profile`), `SettingsPage.tsx` | one line in each |
| "Add a new role" | `packages/shared/riasec-types.ts` (`Role`), `App.tsx` (`navs`), `career.service.ts` (`setRole`, `dashboard`) | the role name / its menu |
| "Change password rules" | `apps/api/src/auth/auth.service.ts` | `credentials` |
| "Change how long login lasts" | `apps/api/src/auth/auth.service.ts` | `maxAge` in `cookies`, `expiresIn: '30m'` |
| "Change the rate limit" | `apps/api/src/middleware/request-security.middleware.ts` | `AUTH_LIMIT_PER_MINUTE`, `API_LIMIT_PER_MINUTE` |
| "Change booking slot rules" | `apps/api/src/services/career.service.ts` | `addSlot` (30-minute steps, 90-day limit), `book` |
| "Change career field limits" | `apps/api/src/schemas/career.schemas.ts` | `careerSchema` |
| "Change an error message" | `apps/api/src/filters/http-error.filter.ts` | the `message` text |
| "Change the server port" | `.env` | `PORT` |
| "Change the evaluation metric" | `packages/shared/evaluation-metrics.ts` | `precisionAtK`, `ndcgAtK` |
| "Change the chatbot's answers" | `apps/chatbot/src/commands.ts` | the handler functions (`handleCareerInfo`, `handleSkillGap`, `handleExplainMatch`, `handleRiasecHelp`, `handleBookingHelp`) |
| "Change the socket port" | `.env` (and `.env.example`) | `CHATBOT_HOST`, `CHATBOT_PORT` (default `127.0.0.1:5000`) |
| "Add a new chatbot command" | `packages/shared/chatbot-types.ts`, `apps/chatbot/src/commands.ts` | add ID to `CHATBOT_COMMANDS`, add a `case` in `handleCommand`, write handler |
| "Change the chatbot timeout or user rate limit" | `apps/api/src/services/chatbot.service.ts` | `SOCKET_TIMEOUT_MS`, `CHATBOT_USER_LIMIT_PER_MINUTE` |
| "Change the chatbot idle timeout or line cap" | `apps/chatbot/src/server.ts`, `apps/chatbot/src/protocol.ts` | `DEFAULT_IDLE_TIMEOUT_MS`, `MAX_LINE_LENGTH` |
| "Change the assistant suggestion chips" | `apps/api/src/services/chatbot.service.ts`, `apps/web/src/pages/student/AssistantPage.tsx` | `buildSuggestions`, `initialSuggestions` |

## Data flow: one assessment from click to result

1. **Assessment page** (`pages/student/AssessmentPage.tsx`) collects 48 answers and 16 skill ratings, then App.tsx calls `api('/assessments', 'POST', ...)`.
2. **API route** `POST /api/assessments` in `controllers/assessment.controller.ts` (student role only).
3. **Service** `CareerService.assessment` in `services/career.service.ts` validates the input with zod.
4. **Scoring** (`packages/shared/scoring.ts`): `scoreInterests` makes six 0-100 scores, then `rankCareers` ranks careers with the weights.
5. **Database** (`database/database.ts`) saves the assessment (table `assessments`).
6. **Matches page** (`pages/student/CareerMatchesPage.tsx`) shows the saved top 10 from `GET /api/dashboard`.
