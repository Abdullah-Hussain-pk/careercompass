/**
 * FILE: packages/shared/assessment-questions.ts
 * PURPOSE: Holds the 48 assessment statements (8 for each RIASEC letter) and builds the `questions` list the Assessment page shows.
 * USED BY: scoring.ts, API /meta route, apps/web/src/pages/student/AssessmentPage.tsx.
 *
 * HOW TO CHANGE (quick edits):
 *  - To reword a question -> edit the sentence inside the `activities` object for that letter.
 *  - To add a question -> add a sentence to a letter list AND change the 8 in `Array.from({ length: 8 ...` plus the 48 limits in scoring.ts, schemas in apps/api/src/services/ and AssessmentPage.tsx.
 *  - To change the rating scale (1-5) -> see `scoreInterests` in scoring.ts.
 */
import { types, type Interest } from './riasec-types.js';
// Original educational items. These are not the licensed O*NET instrument or a validated psychometric scale.
// CHANGE HERE: the question sentences (8 per letter).
const activities: Record<Interest, string[]> = {
  R: [
    'Assemble a small electronic device',
    'Repair a tool or piece of equipment',
    'Build a working prototype',
    'Work outdoors on a practical task',
    'Set up a computer network',
    'Test how a machine works',
    'Use tools to make a useful object',
    'Install and configure hardware',
  ],
  I: [
    'Investigate why a system failed',
    'Analyse a dataset for patterns',
    'Design an experiment to test an idea',
    'Solve a challenging logic problem',
    'Read about a scientific discovery',
    'Compare evidence before reaching a conclusion',
    'Research a technical question in depth',
    'Develop a mathematical model',
  ],
  A: [
    'Design a visual identity for a project',
    'Write a story or a creative article',
    'Create an illustration or animation',
    'Experiment with colours and layouts',
    'Make a short film or audio project',
    'Develop a new concept from a blank page',
    'Design an engaging digital experience',
    'Express an idea through an original artwork',
  ],
  S: [
    'Explain a difficult topic to a classmate',
    'Support someone who is facing a problem',
    'Teach a small group a new skill',
    'Listen carefully to another person’s concerns',
    'Organise a community learning activity',
    'Help someone identify their strengths',
    'Work with people from different backgrounds',
    'Guide a newcomer through an unfamiliar process',
  ],
  E: [
    'Pitch a new idea to a group',
    'Lead a team toward a shared goal',
    'Negotiate an agreement',
    'Start a small project or business',
    'Persuade others to support an initiative',
    'Take responsibility for a team decision',
    'Present a proposal to decision makers',
    'Identify an opportunity for a new service',
  ],
  C: [
    'Organise records so they are easy to find',
    'Check a report for errors',
    'Maintain an accurate project schedule',
    'Follow a clear process to complete a task',
    'Track spending in a spreadsheet',
    'Document how a system is configured',
    'Classify information using consistent rules',
    'Review details before submitting work',
  ],
};
export const questions = Array.from({ length: 8 }, (_, n) =>
  types.map((type) => ({ id: `${type}${n + 1}`, type, text: activities[type][n] })),
).flat();
