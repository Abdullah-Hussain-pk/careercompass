/**
 * FILE: netlify/server/env.mjs
 * PURPOSE: Sets safe production defaults for the Netlify Server process before the compiled
 *          NestJS config module reads process.env at import time.
 * USED BY: netlify/server/index.mjs (imported first).
 *
 * HOW TO CHANGE:
 *  - Real secrets (SUPABASE_*, DATABASE_URL, JWT_SECRET) come from Netlify environment
 *    variables with the Functions scope; never put secrets here.
 *  - Existing environment variables are never overridden, so local tests can pass overrides.
 */
const defaults = {
  NODE_ENV: 'production',
  APP_MODE: 'supabase',
  COOKIE_SECURE: 'true',
  COOKIE_SAMESITE: 'lax',
  DATABASE_SSL: 'true',
  FRONTEND_URL:
    process.env.FRONTEND_URL || process.env.URL || 'https://careercompass-9hul.netlify.app',
  // Prevents the compiled API/chatbot "run directly" guards from firing inside the server bundle.
  CAREERCOMPASS_EMBEDDED: '1',
};

for (const [key, value] of Object.entries(defaults)) {
  if (!process.env[key]) process.env[key] = value;
}

if (!process.env.JWT_SECRET) {
  console.warn(
    '[netlify] JWT_SECRET is not set. Sessions will be invalidated whenever the server restarts; set JWT_SECRET in the Netlify environment variables.',
  );
}
