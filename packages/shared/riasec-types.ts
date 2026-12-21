/**
 * FILE: packages/shared/riasec-types.ts
 * PURPOSE: Defines the shared data shapes (User, Career, Match...) and the six RIASEC interest types with their names and colours.
 * USED BY: Almost every file: API services, scoring.ts, and all web pages (imported through index.ts).
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the colour or description of an interest letter -> edit that letter inside `interestInfo` below.
 *  - To add a new field to a user (for example "city") -> add it to `interface User`, then to `asUser` in apps/api/src/database/mappers.ts and the profiles table in supabase/migrations/001_initial.sql.
 *  - To add a new user role -> add it to the `Role` type, then to the role checks in apps/api/src/auth/ and the sidebar in apps/web/src/App.tsx.
 *  - To add a field to a career -> add it to `interface Career` and to the careers table + mappers.ts.
 */
export const types = ['R', 'I', 'A', 'S', 'E', 'C'] as const;
export type Interest = (typeof types)[number];
export type Role = 'student' | 'counsellor' | 'admin' | 'expert';
export type Vector = Record<Interest, number>;
export type Skills = Record<string, number>;
export type Weights = { interest: number; skills: number; degree: number };
export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  degree: string | null;
  semester: number | null;
  cgpa: number | null;
  bio: string;
  specialty: string;
}
export interface Career {
  id: string;
  title: string;
  category: string;
  summary: string;
  interests: Vector;
  skills: Skills;
  degrees: string[];
  active: boolean;
  source: string;
  reviewStatus: string;
}
export interface Assessment {
  id: string;
  user_id: string;
  answers: number[];
  scores: Vector;
  skills: Skills;
  created_at: string;
}
export interface Match {
  career: Career;
  score: number;
  factors: { label: string; value: number; contribution: number; detail: string }[];
  gaps: { skill: string; current: number; required: number; resource: string; url: string }[];
}
// CHANGE HERE: colours (hex) and descriptions shown for each RIASEC letter on charts and cards.
export const interestInfo: Record<Interest, { name: string; color: string; description: string }> =
  {
    R: {
      name: 'Realistic',
      color: '#f4ae75',
      description: 'Building, fixing and working with practical systems',
    },
    I: {
      name: 'Investigative',
      color: '#a69aff',
      description: 'Exploring ideas, analysing evidence and solving problems',
    },
    A: {
      name: 'Artistic',
      color: '#e997cf',
      description: 'Creating, designing and expressing original ideas',
    },
    S: {
      name: 'Social',
      color: '#7acbea',
      description: 'Teaching, supporting and connecting with people',
    },
    E: {
      name: 'Enterprising',
      color: '#e8c56f',
      description: 'Leading, persuading and starting new initiatives',
    },
    C: {
      name: 'Conventional',
      color: '#9be2bd',
      description: 'Organising information and following reliable processes',
    },
  };
