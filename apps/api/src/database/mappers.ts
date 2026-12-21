/**
 * FILE: apps/api/src/database/mappers.ts
 * PURPOSE: Converts raw database rows (snake_case) into the app objects `Career` and `User` (camelCase).
 * USED BY: database.ts, career.service.ts, auth.service.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - When you add a column to the careers or profiles table -> add the same field in `asCareer` / `asUser` and to the types in packages/shared/riasec-types.ts.
 */
import type { Career, User } from '../../../../packages/shared/index.js';

/** Database row -> Career object. */
export const asCareer = (r: any): Career => ({
  id: r.id,
  title: r.title,
  category: r.category,
  summary: r.summary,
  interests: r.interests,
  skills: r.skills,
  degrees: r.degrees,
  active: r.active,
  source: r.source,
  reviewStatus: r.review_status,
});

/** Database row -> User object (the password hash is never copied). */
export const asUser = (r: any): User => ({
  id: r.id,
  email: r.email,
  name: r.name,
  role: r.role,
  degree: r.degree,
  semester: r.semester,
  cgpa: r.cgpa === null ? null : Number(r.cgpa),
  bio: r.bio,
  specialty: r.specialty,
});
