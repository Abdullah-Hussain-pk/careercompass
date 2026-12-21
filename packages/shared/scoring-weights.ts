/**
 * FILE: packages/shared/scoring-weights.ts
 * PURPOSE: Stores the default blend of the match score: how much interest, skills and degree each count.
 * USED BY: scoring.ts, apps/api/src/database/database.ts (seed), scripts/create-demo-accounts.ts; admins can override it at runtime from the Scoring page.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the default blend -> edit the three numbers in `defaultWeights` (they must add up to 1).
 *  - Live values come from the database settings table, changed on the admin Scoring page (ScoringWeightsPage.tsx).
 */
import type { Weights } from './riasec-types.js';
// CHANGE HERE: default weights (interest 50%, skills 35%, degree 15%). Must add up to 1.
export const defaultWeights: Weights = { interest: 0.5, skills: 0.35, degree: 0.15 };
