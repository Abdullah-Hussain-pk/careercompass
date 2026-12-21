/**
 * FILE: packages/shared/scoring.ts
 * PURPOSE: The recommendation maths: turns 48 answers into six interest scores and ranks careers by a weighted match score.
 * USED BY: API career.service.ts, database seed, scripts/evaluate-recommendations.ts, tests/scoring.test.ts, web RadarChart/Matches pages.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change how matches are scored -> edit `rankCareers` (interest = cosine similarity, skills = coverage, academic fit = degree match).
 *  - To change the penalty for a degree that is not listed -> edit the 0.25 in `eligibility` inside `rankCareers`.
 *  - To change how an answer becomes 0-100 -> edit `scoreInterests` (answer-1, divided by 32, times 100).
 *  - To change how many careers are returned -> the .slice(0, 10) calls in apps/api/src/services/career.service.ts.
 *  - To change the explanation text shown under each factor -> edit the `detail` strings in `rankCareers`.
 */
import {
  types,
  type Vector,
  type Skills,
  type Weights,
  type Career,
  type Match,
} from './riasec-types.js';
import { questions } from './assessment-questions.js';
import { skillCatalog } from './skill-catalog.js';
import { defaultWeights } from './scoring-weights.js';

/** Converts 48 answers (1-5) into one 0-100 score per RIASEC letter. */
export function scoreInterests(answers: number[]): Vector {
  if (answers.length !== 48 || answers.some((x) => !Number.isInteger(x) || x < 1 || x > 5))
    throw new Error('Answer all 48 activities using a rating from 1 to 5.');
  return Object.fromEntries(
    types.map((type) => [
      type,
      Math.round(
        (questions.reduce((sum, q, i) => sum + (q.type === type ? answers[i] - 1 : 0), 0) / 32) *
          100,
      ),
    ]),
  ) as Vector;
}

/** Cosine similarity of two interest vectors: 1 = same direction, 0 = nothing in common. */
export function cosine(a: Vector, b: Vector) {
  const dot = types.reduce((s, k) => s + a[k] * b[k], 0);
  const denom =
    Math.sqrt(types.reduce((s, k) => s + a[k] ** 2, 0)) *
    Math.sqrt(types.reduce((s, k) => s + b[k] ** 2, 0));
  return denom ? dot / denom : 0;
}

/** Scores every active career for one student and returns them best-first. */
// CHANGE HERE: the matching formula lives in this function.
export function rankCareers(
  scores: Vector,
  skills: Skills,
  degree: string | null,
  careers: Career[],
  weights: Weights = defaultWeights,
): Match[] {
  return careers
    .filter((c) => c.active)
    .map((career) => {
      const interest = cosine(scores, career.interests);
      const required = Object.entries(career.skills);
      const coverage = required.length
        ? required.reduce((sum, [s, n]) => sum + Math.min((skills[s] ?? 1) / n, 1), 0) /
          required.length
        : 0;
      const eligibility = !degree
        ? 0.5
        : career.degrees.length === 0 ||
            career.degrees.some((d) => d.toLowerCase() === degree.toLowerCase())
          ? 1
          : 0.25;
      const factors = [
        {
          label: 'Interest alignment',
          value: Math.round(interest * 100),
          contribution: interest * weights.interest * 100,
          detail: 'Cosine similarity between your six interest scores and this career profile.',
        },
        {
          label: 'Skill readiness',
          value: Math.round(coverage * 100),
          contribution: coverage * weights.skills * 100,
          detail: 'Average fraction of each required skill level that you currently meet.',
        },
        {
          label: 'Academic fit',
          value: Math.round(eligibility * 100),
          contribution: eligibility * weights.degree * 100,
          detail: !degree
            ? 'No degree supplied. A neutral academic value of 50% is used.'
            : eligibility === 1
              ? 'Your degree matches the starter profile.'
              : 'Your degree is outside the starter list. This reduces the score, but does not rule out the career.',
        },
      ].sort((a, b) => b.contribution - a.contribution);
      const gaps = required
        .filter(([s, n]) => (skills[s] ?? 1) < n)
        .sort(
          (a, b) =>
            b[1] - (skills[b[0]] ?? 1) - (a[1] - (skills[a[0]] ?? 1)) || a[0].localeCompare(b[0]),
        )
        .map(([skill, n]) => {
          const r = skillCatalog.find((s) => s.id === skill)!;
          return {
            skill,
            current: skills[skill] ?? 1,
            required: n,
            resource: r.resource,
            url: r.url,
          };
        });
      return {
        career,
        score: Math.round(factors.reduce((s, f) => s + f.contribution, 0) * 10) / 10,
        factors,
        gaps,
      };
    })
    .sort((a, b) => b.score - a.score || a.career.title.localeCompare(b.career.title));
}
