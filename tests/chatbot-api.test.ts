/**
 * FILE: tests/chatbot-api.test.ts
 * PURPOSE: Integration tests for POST /api/chatbot (auth, role checks, validation, offline 503, and live TCP round-trip).
 * USED BY: npm test
 */
import net from 'node:net';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import { createChatbotServer } from '../apps/chatbot/src/server.js';

process.env.NODE_ENV = 'test';
process.env.APP_MODE = 'demo';
process.env.DEMO_DATA_DIR = 'memory://';

const password = 'CompassDemo!2026';
const post = (agent: any, path: string, body: any) =>
  agent.post(`/api${path}`).set('X-CareerCompass', '1').send(body);

let app: any;
let configRef: any;
let student: any;
let newStudent: any;
let counsellor: any;
let admin: any;
let expert: any;
let originalPort: number;
let chatbotServer: ReturnType<typeof createChatbotServer>;
let livePort: number;

beforeAll(async () => {
  // Start a real TCP chatbot socket server on a random free port.
  chatbotServer = createChatbotServer({ quiet: true, idleTimeoutMs: 5000 });
  await new Promise<void>((resolve) => chatbotServer.server.listen(0, '127.0.0.1', resolve));
  livePort = (chatbotServer.server.address() as net.AddressInfo).port;

  const { createApp } = await import('../apps/api/src/main.js');
  const cfg = await import('../apps/api/src/config/config.js');
  configRef = cfg.config;
  originalPort = configRef.chatbotPort;
  configRef.chatbotPort = livePort;

  app = await createApp();
  student = request.agent(app.getHttpServer());
  newStudent = request.agent(app.getHttpServer());
  counsellor = request.agent(app.getHttpServer());
  admin = request.agent(app.getHttpServer());
  expert = request.agent(app.getHttpServer());

  for (const [agent, role] of [
    [student, 'student'],
    [counsellor, 'counsellor'],
    [admin, 'admin'],
    [expert, 'expert'],
  ]) {
    expect(
      (await post(agent, '/auth/login', { email: `${role}@careercompass.demo`, password })).status,
    ).toBe(201);
  }

  expect(
    (
      await post(newStudent, '/auth/register', {
        name: 'No Assessment Student',
        email: 'no-assessment-chat@example.com',
        password,
      })
    ).status,
  ).toBe(201);
});

afterAll(async () => {
  if (configRef) configRef.chatbotPort = originalPort;
  await app?.close();
  await chatbotServer?.shutdown();
});

describe.sequential('POST /api/chatbot', () => {
  it('rejects unauthenticated requests and non-student roles', async () => {
    expect(
      (
        await request(app.getHttpServer())
          .post('/api/chatbot')
          .set('X-CareerCompass', '1')
          .send({ message: 'Hello' })
      ).status,
    ).toBe(401);

    for (const agent of [counsellor, admin, expert]) {
      expect((await post(agent, '/chatbot', { message: 'Hello' })).status).toBe(403);
    }
  });

  it('validates message length and shape', async () => {
    expect((await post(student, '/chatbot', {})).status).toBe(400);
    expect((await post(student, '/chatbot', { message: '   ' })).status).toBe(400);
    expect((await post(student, '/chatbot', { message: 'a'.repeat(501) })).status).toBe(400);
    expect((await post(student, '/chatbot', { message: 'hi', extra: true })).status).toBe(400);
  });

  it('answers end-to-end through the real TCP chatbot server using student context', async () => {
    const matchRes = await post(student, '/chatbot', {
      message: 'Why is my top match ranked first?',
    });
    expect(matchRes.status).toBe(201);
    expect(matchRes.body.reply).toContain('Your #1 match is');
    expect(matchRes.body.reply).toContain('Interest alignment');
    expect(Array.isArray(matchRes.body.suggestions)).toBe(true);
    expect(matchRes.body.suggestions.length).toBeGreaterThan(0);

    // Colons and newlines must pass through safely without breaking framing.
    const specialRes = await post(student, '/chatbot', {
      message: 'Skill gap: Data Scientist\nWhat do I lack?',
    });
    expect(specialRes.status).toBe(201);
    expect(specialRes.body.reply).toContain('Data Scientist');

    // Unsupported question gets honest refusal.
    const offTopic = await post(student, '/chatbot', {
      message: 'What is the weather in Islamabad right now?',
    });
    expect(offTopic.status).toBe(201);
    expect(offTopic.body.reply).toContain("I can't answer that, but I can help with");
  });

  it('tells students without an assessment to complete it first', async () => {
    const res = await post(newStudent, '/chatbot', {
      message: 'What skills do I lack?',
    });
    expect(res.status).toBe(201);
    expect(res.body.reply).toContain("haven't completed your CareerCompass assessment");
  });

  it('returns 503 with a friendly message when the socket server is offline', async () => {
    // Grab an unused closed port so the connection is immediately refused.
    const closedPort = await new Promise<number>((resolve) => {
      const tmp = net.createServer();
      tmp.listen(0, '127.0.0.1', () => {
        const port = (tmp.address() as net.AddressInfo).port;
        tmp.close(() => resolve(port));
      });
    });
    configRef.chatbotPort = closedPort;

    try {
      const res = await post(student, '/chatbot', { message: 'Help me' });
      expect(res.status).toBe(503);
      expect(res.body.message).toBe('The assistant is offline right now. Try again shortly.');
    } finally {
      configRef.chatbotPort = livePort;
    }
  });
});
