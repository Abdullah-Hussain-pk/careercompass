/**
 * FILE: apps/web/src/lib/formatters.ts
 * PURPOSE: Small text helpers: format a date/time (Pakistan time), role display names, and initials for avatars.
 * USED BY: App.tsx and several pages.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the date format or time zone -> edit `dateTime` (locale en-PK, timeZone Asia/Karachi).
 *  - To rename a role shown to users (e.g. "Industry expert") -> edit `roleLabel`.
 *  - To change avatar initials -> edit `initials`.
 */
import { type Role } from '../../../../packages/shared/index';

/** Formats an ISO date as e.g. "15 Dec 2026, 12:41 pm" in Pakistan time. */
export const dateTime = (s: string) =>
  new Intl.DateTimeFormat('en-PK', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Karachi',
  }).format(new Date(s));
/** Friendly name for each role. CHANGE HERE to rename roles on screen. */
export const roleLabel: Record<Role, string> = {
  student: 'Student',
  counsellor: 'Counsellor',
  admin: 'Administrator',
  expert: 'Industry expert',
};
/** "Abdullah Hussain" -> "AH". */
export const initials = (s: string) =>
  s
    .split(' ')
    .map((x) => x[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
