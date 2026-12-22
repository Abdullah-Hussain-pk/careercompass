/**
 * FILE: apps/api/src/main.ts
 * PURPOSE: Starts the backend: builds the app (security headers, cookies, CORS, rate limit, error filter) and listens on the port.
 * USED BY: npm scripts (dev:api, start), tests/api.test.ts (imports createApp).
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the port -> PORT in .env.
 *  - To allow another frontend address -> WEB_ORIGIN in .env, or the `allowedOrigins` list below.
 *  - To loosen browser security rules (scripts, images, fonts) -> the `contentSecurityPolicy` block.
 *  - To change rate limits -> apps/api/src/middleware/request-security.middleware.ts.
 */
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { AppModule } from './app.module.js';
import { Database } from './database/database.js';
import { HttpErrorFilter } from './filters/http-error.filter.js';
import { createRequestSecurity } from './middleware/request-security.middleware.js';
import { config, validateConfig } from './config/config.js';

/** Builds and configures the NestJS app (also used by the tests). */
export async function createApp() {
  validateConfig();
  const app = await NestFactory.create(AppModule, {
    logger: process.env.NODE_ENV === 'test' ? false : ['error', 'warn', 'log'],
  });
  await app.get(Database).init();

  // Security headers. CHANGE HERE: what the browser may load.
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'", ...config.allowedOrigins],
          fontSrc: ["'self'"],
        },
      },
    }),
  );

  // CHANGE HERE: websites allowed to talk to this API (FRONTEND_URL / WEB_ORIGIN env vars).
  const allowedOrigins = !config.production
    ? Array.from(
        new Set([
          ...config.allowedOrigins,
          'http://localhost:5174',
          'http://127.0.0.1:5174',
          'http://localhost:3000',
          'http://127.0.0.1:3000',
        ]),
      )
    : config.allowedOrigins;
  app.use(cookieParser());
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    allowedHeaders: ['Content-Type', 'X-CareerCompass'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });
  app.use('/api', createRequestSecurity(allowedOrigins));
  app.useGlobalFilters(new HttpErrorFilter());

  // In production the API can also serve the built website from dist/web with SPA fallback.
  if (config.production && existsSync('dist/web/index.html')) {
    const express = await import('express');
    const webDir = join(process.cwd(), 'dist/web');
    const indexPath = join(webDir, 'index.html');
    app.use(express.default.static(webDir));
    app.use((req: any, res: any, next: any) => {
      if (
        req.method === 'GET' &&
        !req.path.startsWith('/api') &&
        req.path !== '/health' &&
        String(req.headers.accept ?? '').includes('text/html')
      ) {
        return res.sendFile(indexPath);
      }
      next();
    });
  }
  app.enableShutdownHooks();
  await app.init();
  return app;
}

// Start listening only when this file is run directly (not when imported by tests or Netlify Server).
if (
  !process.env.CAREERCOMPASS_EMBEDDED &&
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const app = await createApp();
    const host = process.env.HOST ?? '0.0.0.0';
    await app.listen(config.port, host);
    console.log(`CareerCompass API listening on http://${host}:${config.port} (${config.mode})`);
  } catch (error) {
    console.error('CareerCompass startup failed:', (error as Error).message);
    process.exit(1);
  }
}
