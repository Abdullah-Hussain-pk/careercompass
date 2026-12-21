/**
 * FILE: apps/api/src/schemas/career.schemas.ts
 * PURPOSE: Zod validation rules for skills, interest vectors, source links and the full career record sent by admins/experts.
 * USED BY: career.service.ts (assessment, draft, saveCareer, propose).
 *
 * HOW TO CHANGE (quick edits):
 *  - To change career field limits (title length, summary length) -> edit `careerSchema`.
 *  - To allow non-HTTPS source links -> edit `resourceUrl`.
 *  - To change the allowed skill level range (1-5) -> edit the .min(1).max(5) parts.
 *  - To change the review status choices -> edit the `reviewStatus` enum.
 */
import { z } from 'zod';
import { types, skillCatalog } from '../../../../packages/shared/index.js';

/** The ids of all known skills. */
export const skillIds = skillCatalog.map((s) => s.id);

/** Student skill ratings: every skill, each 1-5. */
export const skillSchema = z
  .record(z.number().int().min(1).max(5))
  .refine(
    (x) =>
      Object.keys(x).length === skillIds.length &&
      Object.keys(x).every((k) => skillIds.includes(k)),
    'Rate all 16 listed skills.',
  );
/** Six RIASEC values (0-100), at least one above 0. */
export const vectorSchema = z
  .object({
    R: z.number().min(0).max(100),
    I: z.number().min(0).max(100),
    A: z.number().min(0).max(100),
    S: z.number().min(0).max(100),
    E: z.number().min(0).max(100),
    C: z.number().min(0).max(100),
  })
  .strict()
  .refine((x) => types.some((k) => x[k] > 0), 'At least one interest value must be positive.');
/** A source link; must be https. */
export const resourceUrl = z
  .string()
  .url()
  .max(500)
  .refine((x) => x.startsWith('https://'), 'Use an HTTPS source URL.');
/** Full career record. */
export const careerSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]{3,70}$/),
    title: z.string().trim().min(3).max(100),
    category: z.string().trim().min(2).max(80),
    summary: z.string().trim().min(15).max(1500),
    interests: vectorSchema,
    skills: z
      .record(z.number().int().min(1).max(5))
      .refine(
        (x) => Object.keys(x).length > 0 && Object.keys(x).every((k) => skillIds.includes(k)),
        'Use listed skills with required levels 1–5.',
      ),
    degrees: z.array(z.string().trim().min(2).max(100)).max(20),
    active: z.boolean(),
    source: resourceUrl,
    reviewStatus: z.enum(['Starter profile — expert review required', 'Reviewed by administrator']),
  })
  .strict();
