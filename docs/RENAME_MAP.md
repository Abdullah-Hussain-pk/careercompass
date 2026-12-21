# Old name -> new name

| Old | New |
|---|---|
| apps/web/src/main.tsx (everything) | main.tsx (start only) + App.tsx + pages/ + components/ + lib/ |
| apps/web/src/api.ts | apps/web/src/api/apiClient.ts |
| apps/web/src/styles.css | apps/web/src/styles/{base,layout,components,pages,responsive,counsellor-theme}.css |
| Radar / Empty / Stat | components/RadarChart / EmptyState / StatCard |
| Login | pages/LoginPage |
| StudentOverview, AssessmentPage, MatchesPage, CareerDetail, RoadmapPage, Consultations | pages/student/StudentOverviewPage, AssessmentPage, CareerMatchesPage, CareerDetailPage, SkillRoadmapPage, ConsultationsPage |
| CounsellorPage / ExpertPage / SettingsPage | pages/counsellor/CounsellorPage, pages/expert/ExpertPage, pages/SettingsPage |
| AdminOverview, KnowledgePage, Proposals, UsersPage, ScoringPage, CareerEditor | pages/admin/AdminOverviewPage, KnowledgeBasePage, ProposalsPage, UsersPage, ScoringWeightsPage, CareerEditorPage |
| apps/api/src/main.ts (ApiController, Errors, AppModule) | main.ts + app.module.ts + controllers/*.controller.ts + filters/http-error.filter.ts + middleware/request-security.middleware.ts |
| apps/api/src/auth.ts | auth/auth.service.ts, auth/access.guard.ts, auth/roles.decorator.ts |
| apps/api/src/service.ts | services/career.service.ts + schemas/career.schemas.ts |
| apps/api/src/database.ts | database/database.ts + database/mappers.ts |
| apps/api/src/config.ts | config/config.ts |
| packages/shared/domain.ts | riasec-types.ts, assessment-questions.ts, skill-catalog.ts, scoring-weights.ts, scoring.ts, evaluation-metrics.ts, index.ts |
| packages/shared/careers.ts | packages/shared/starter-careers.data.ts |
| scripts/setup.ts / staff-role.ts / evaluate.ts | scripts/run-database-setup.ts / assign-staff-role.ts / evaluate-recommendations.ts |
| tests/api.test.ts / persistence.test.ts / scoring.test.ts | tests/api-permissions-and-workflows.test.ts / demo-snapshot-persistence.test.ts / recommendation-scoring.test.ts |
