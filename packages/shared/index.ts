/**
 * FILE: packages/shared/index.ts
 * PURPOSE: Single doorway to the shared package: re-exports everything so other files import from one place.
 * USED BY: apps/api, apps/web, scripts and tests.
 *
 * HOW TO CHANGE (quick edits):
 *  - When you add a new shared file -> add one `export * from` line here.
 */
export * from './riasec-types.js';
export * from './assessment-questions.js';
export * from './skill-catalog.js';
export * from './scoring-weights.js';
export * from './scoring.js';
export * from './evaluation-metrics.js';
export * from './chatbot-types.js';
export { starterCareers } from './starter-careers.data.js';
