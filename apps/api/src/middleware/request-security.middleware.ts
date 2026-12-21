/**
 * FILE: apps/api/src/middleware/request-security.middleware.ts
 * PURPOSE: Blocks forged cross-site requests (needs the X-CareerCompass header and an allowed Origin) and rate-limits requests per IP.
 * USED BY: main.ts (mounted on /api).
 *
 * HOW TO CHANGE (quick edits):
 *  - To change rate limits -> edit `AUTH_LIMIT_PER_MINUTE` (login/register) and `API_LIMIT_PER_MINUTE` below.
 *  - To allow another website to call the API -> add its address in `allowedOrigins` in main.ts (or set WEB_ORIGIN in .env).
 *  - Limits are switched off when NODE_ENV is "test" so automated tests can run fast.
 */
import type { Request, Response, NextFunction } from 'express';

// CHANGE HERE: how many requests one IP may make per minute.
const AUTH_LIMIT_PER_MINUTE = 20; // login / register / refresh
const API_LIMIT_PER_MINUTE = 300; // everything else
const MAX_TRACKED_CLIENTS = 10000;

/** Builds the middleware. `allowedOrigins` are the website addresses allowed to send changes. */
export function createRequestSecurity(allowedOrigins: string[]) {
  const counters = new Map<string, { count: number; resetAt: number }>();

  return (request: Request, response: Response, next: NextFunction) => {
    // 1. Anti-forgery: any non-read request must carry our header and a trusted Origin.
    const isReadOnly = ['GET', 'HEAD', 'OPTIONS'].includes(request.method);
    const origin = request.get('Origin');
    if (
      !isReadOnly &&
      (request.get('X-CareerCompass') !== '1' || (origin && !allowedOrigins.includes(origin)))
    )
      return response.status(403).json({ message: 'Request origin could not be verified.' });

    // 2. Keep memory small: forget expired counters, refuse if still too many.
    if (counters.size > MAX_TRACKED_CLIENTS) {
      for (const [key, entry] of counters) if (entry.resetAt < Date.now()) counters.delete(key);
      if (counters.size > MAX_TRACKED_CLIENTS)
        return response.status(429).json({ message: 'Too many requests. Try again later.' });
    }

    // 3. Rate limit: count requests per IP per minute (login routes have their own bucket).
    const isAuthRoute = /\/auth\/(login|register|refresh)/.test(request.path);
    const key = `${request.ip}:${isAuthRoute ? 'auth' : 'api'}`;
    const now = Date.now();
    let entry = counters.get(key);
    if (!entry || entry.resetAt < now) {
      entry = { count: 0, resetAt: now + 60000 };
      counters.set(key, entry);
    }
    entry.count++;
    const limit = isAuthRoute ? AUTH_LIMIT_PER_MINUTE : API_LIMIT_PER_MINUTE;
    if (process.env.NODE_ENV !== 'test' && entry.count > limit)
      return response
        .status(429)
        .json({ message: 'Too many requests. Wait a minute before trying again.' });
    next();
  };
}
