/**
 * FILE: tests/chatbot-protocol-and-commands.test.ts
 * PURPOSE: Unit tests for the TCP chatbot protocol framing/parser, rule-based command handlers, and concurrent socket server.
 * USED BY: npm test
 */
import net from 'node:net';
import { describe, it, expect } from 'vitest';
import {
  MAX_LINE_LENGTH,
  formatRequest,
  formatOk,
  formatErr,
  parseRequest,
  parseResponse,
} from '../apps/chatbot/src/protocol.js';
import { handleCommand, routeAskIntent } from '../apps/chatbot/src/commands.js';
import { createChatbotServer } from '../apps/chatbot/src/server.js';
import {
  defaultWeights,
  rankCareers,
  starterCareers,
  type ChatbotContext,
} from '../packages/shared/index.js';

function makeStudentContext(): ChatbotContext {
  const scores = { R: 35, I: 85, A: 60, S: 40, E: 30, C: 55 };
  const skills = {
    programming: 3,
    data: 2,
    design: 3,
    communication: 3,
    research: 3,
    math: 3,
    leadership: 2,
    writing: 3,
    business: 2,
    systems: 2,
    security: 2,
    project: 2,
    empathy: 3,
    finance: 2,
    science: 3,
    practical: 2,
  };
  const ranked = rankCareers(scores, skills, 'BS Computer Science', starterCareers, defaultWeights).slice(0, 10);
  return {
    studentName: 'Ayesha',
    degree: 'BS Computer Science',
    hasAssessment: true,
    scores,
    skills,
    weights: defaultWeights,
    topMatches: ranked.map((m) => ({
      careerId: m.career.id,
      title: m.career.title,
      category: m.career.category,
      score: m.score,
      factors: m.factors,
      gaps: m.gaps,
    })),
  };
}

function sendOneLine(port: number, line: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: '127.0.0.1', port });
    socket.setEncoding('utf8');
    let buf = '';
    socket.on('connect', () => socket.write(`${line}\n`));
    socket.on('data', (chunk) => {
      buf += chunk;
      const nl = buf.indexOf('\n');
      if (nl !== -1) {
        socket.destroy();
        resolve(buf.slice(0, nl));
      }
    });
    socket.on('error', reject);
  });
}

describe('chatbot protocol framing', () => {
  it('round-trips colons, newlines, and Unicode safely via Base64', () => {
    const trickyMessage = 'Tell me about: Data Scientist\nSecond line: with colons & café 🚀';
    const raw = formatRequest('ASK', { message: trickyMessage });
    const parsed = parseRequest(raw);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.command).toBe('ASK');
      expect(parsed.payload.message).toBe(trickyMessage);
    }

    const okWire = formatOk(trickyMessage);
    const decoded = parseResponse(okWire);
    expect(decoded).toEqual({ ok: true, text: trickyMessage });
  });

  it('splits on the first colon only and strips newlines from ERR messages', () => {
    const errWire = formatErr('Bad format: expected\nCOMMAND:base64(payload)');
    expect(errWire.includes('\n')).toBe(false);
    expect(parseResponse(errWire)).toEqual({
      ok: false,
      error: 'Bad format: expected COMMAND:base64(payload)',
    });
  });

  it('accepts empty payloads like HELP: and EXIT:', () => {
    expect(parseRequest('HELP:')).toEqual({ ok: true, command: 'HELP', payload: {} });
    expect(parseRequest('exit:')).toEqual({ ok: true, command: 'EXIT', payload: {} });
  });

  it('rejects bad Base64, missing colons, invalid JSON, and oversized lines', () => {
    expect(parseRequest('NO_COLON').ok).toBe(false);
    expect(parseRequest('').ok).toBe(false);
    expect(parseRequest('ASK:!!!not-base64!!!').ok).toBe(false);
    expect(parseRequest(`ASK:${Buffer.from('{bad json', 'utf8').toString('base64')}`).ok).toBe(
      false,
    );
    const huge = `ASK:${Buffer.from('a'.repeat(MAX_LINE_LENGTH), 'utf8').toString('base64')}`;
    expect(parseRequest(huge).ok).toBe(false);
  });
});

describe('chatbot command handlers', () => {
  const ctx = makeStudentContext();

  it('handles HELP, RIASEC_HELP, BOOKING_HELP, and EXIT', () => {
    expect(handleCommand('HELP', { context: ctx }).text).toContain('Hi Ayesha!');
    expect(handleCommand('RIASEC_HELP', { context: ctx }).text).toContain('Realistic');
    expect(handleCommand('RIASEC_HELP', { context: ctx }).text).toContain('Your top 3 interest code');
    expect(handleCommand('BOOKING_HELP').text).toContain('30 minutes');
    expect(handleCommand('BOOKING_HELP').text).toContain('consent');
    const exit = handleCommand('EXIT');
    expect(exit.ok).toBe(true);
    expect(exit.close).toBe(true);
  });

  it('describes careers from packages/shared and computes skill gaps + match explanation', () => {
    const info = handleCommand('CAREER_INFO', { message: 'Data Scientist', context: ctx });
    expect(info.ok).toBe(true);
    expect(info.text).toContain('Data Scientist');
    expect(info.text).toContain('Your current match score:');

    const gap = handleCommand('SKILL_GAP', { message: 'Data Scientist', context: ctx });
    expect(gap.ok).toBe(true);
    expect(gap.text).toContain('Skill gaps for Data Scientist');
    expect(gap.text).toContain('Kaggle Learn');

    const explain = handleCommand('EXPLAIN_MATCH', { message: 'Why is my top match ranked first?', context: ctx });
    expect(explain.ok).toBe(true);
    expect(explain.text).toContain(ctx.topMatches[0].title);
    expect(explain.text).toContain('Interest alignment');
    expect(explain.text).toContain('Skill readiness');
    expect(explain.text).toContain('Academic fit');
  });

  it('handles students who have not completed the assessment yet', () => {
    const emptyCtx: ChatbotContext = {
      studentName: 'New Student',
      degree: null,
      hasAssessment: false,
      scores: null,
      skills: {},
      weights: defaultWeights,
      topMatches: [],
    };
    expect(handleCommand('SKILL_GAP', { message: 'Frontend Developer', context: emptyCtx }).text).toContain(
      "haven't completed",
    );
    expect(handleCommand('EXPLAIN_MATCH', { context: emptyCtx }).text).toContain(
      "haven't completed",
    );
  });

  it('routes free-text ASK intents and refuses unsupported questions honestly', () => {
    expect(routeAskIntent('What skills do I lack for Backend Developer?')).toBe('SKILL_GAP');
    expect(routeAskIntent('Why is my top match ranked first?')).toBe('EXPLAIN_MATCH');
    expect(routeAskIntent('Explain RIASEC')).toBe('RIASEC_HELP');
    expect(routeAskIntent('How does booking consent work?')).toBe('BOOKING_HELP');
    expect(routeAskIntent('Tell me about Frontend Developer')).toBe('CAREER_INFO');
    expect(routeAskIntent('What salary will I earn as a Data Scientist?')).toBe('UNSUPPORTED');
    expect(routeAskIntent('What is the weather today?')).toBe('UNSUPPORTED');

    const unsupported = handleCommand('ASK', { message: 'Tell me a joke about cats' });
    expect(unsupported.ok).toBe(true);
    expect(unsupported.text).toContain("I can't answer that, but I can help with");
  });

  it('returns ok: false for unknown commands without crashing', () => {
    const res = handleCommand('DROP_TABLE');
    expect(res.ok).toBe(false);
    expect(res.text).toContain('Unknown command');
  });

  it('serves multiple clients concurrently and recovers from malformed lines', async () => {
    const { server, shutdown } = createChatbotServer({ quiet: true, idleTimeoutMs: 5000 });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as net.AddressInfo).port;

    try {
      const replies = await Promise.all([
        sendOneLine(port, formatRequest('HELP')),
        sendOneLine(port, 'BADLINE'),
        sendOneLine(port, formatRequest('CAREER_INFO', { message: 'Frontend Developer' })),
        sendOneLine(port, formatRequest('UNKNOWN_CMD')),
        sendOneLine(port, formatRequest('EXIT')),
      ]);

      expect(parseResponse(replies[0]).ok).toBe(true);
      expect(parseResponse(replies[1])).toEqual({
        ok: false,
        error: 'Invalid format. Expected: COMMAND:base64(payload)',
      });
      const careerReply = parseResponse(replies[2]);
      expect(careerReply.ok && careerReply.text).toContain('Frontend Developer');
      expect(parseResponse(replies[3]).ok).toBe(false);
      expect(parseResponse(replies[4])).toEqual({
        ok: true,
        text: 'Goodbye! Connection closing.',
      });
    } finally {
      await shutdown();
    }
  });
});
