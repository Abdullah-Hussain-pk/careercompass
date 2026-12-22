/**
 * FILE: netlify/server/index.mjs
 * PURPOSE: Netlify Server entry point that runs the compiled CareerCompass backend (NestJS API)
 *          and the Career Assistant TCP socket server in one long-lived Node.js process.
 * USED BY: Netlify Server (auto-detected at netlify/server/index.mjs) and `npm run start:netlify`.
 *
 * HOW TO CHANGE:
 *  - Build the compiled files first: `npm run build` creates dist/api and dist/chatbot.
 *  - Environment variables must be set in Netlify (Functions scope) or in the shell locally:
 *    SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, DATABASE_URL, JWT_SECRET.
 *  - Server routing: only /api/* and /health reach this process; static files are served by Netlify.
 */
import './env.mjs';
import http from 'node:http';
import { createChatbotServer } from '../../dist/chatbot/apps/chatbot/src/server.js';
import { createApp } from '../../dist/api/apps/api/src/main.js';

export const config = {
  path: ['/api/*', '/health'],
};

const port = Number(process.env.PORT || 3000);

// Start the Career Assistant TCP server on loopback. If it fails, the REST API still works.
const chatbotHost = process.env.CHATBOT_HOST || '127.0.0.1';
const chatbotPort = Number(process.env.CHATBOT_PORT || 5000);
let chatbotShutdown;

try {
  const chatbot = createChatbotServer({ quiet: true, idleTimeoutMs: 120000 });
  chatbotShutdown = chatbot.shutdown;
  await new Promise((resolve, reject) => {
    chatbot.server.once('error', reject);
    chatbot.server.listen(chatbotPort, chatbotHost, resolve);
  });
  console.log(`[netlify] Chatbot TCP server listening on ${chatbotHost}:${chatbotPort}`);
} catch (error) {
  chatbotShutdown = undefined;
  console.warn(
    `[netlify] Chatbot TCP server could not start (${error.message}); /api/chatbot will report it as unavailable.`,
  );
}

let app;
try {
  app = await createApp();
} catch (error) {
  // A production Netlify deploy only publishes if its server starts. If configuration or the
  // database is not ready yet, keep listening with clear JSON errors so the website still
  // deploys and shows a helpful message instead of blocking the whole deploy.
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[netlify] CareerCompass API could not start: ${message}`);
  const fallback = http.createServer((_request, response) => {
    response.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(
      JSON.stringify({ message: `CareerCompass API is not configured: ${message}` }),
    );
  });
  await new Promise((resolve, reject) => {
    fallback.once('error', reject);
    fallback.listen(port, '0.0.0.0', resolve);
  });
  console.error(
    `[netlify] Running in fallback mode on 0.0.0.0:${port}. Set the Netlify environment variables and redeploy.`,
  );
}

if (app) {
  await app.listen(port, '0.0.0.0');
  console.log(
    `[netlify] CareerCompass API listening on 0.0.0.0:${port} (${process.env.APP_MODE})`,
  );
}

// Nest's enableShutdownHooks closes the app on SIGINT/SIGTERM; also close the chatbot listener.
const stopChatbot = () => {
  chatbotShutdown?.().catch(() => {});
};
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, stopChatbot);
}
