/**
 * FILE: apps/api/src/services/chatbot.service.ts
 * PURPOSE: Bridges HTTP POST /api/chatbot to the local TCP chatbot socket server (builds student context, enforces per-user rate limit, handles timeouts).
 * USED BY: apps/api/src/controllers/chatbot.controller.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the chatbot host/port -> CHATBOT_HOST / CHATBOT_PORT in .env (read via config.ts).
 *  - To change the TCP connect/response timeout -> edit `SOCKET_TIMEOUT_MS` below.
 *  - To change the per-student rate limit -> edit `CHATBOT_USER_LIMIT_PER_MINUTE` below.
 *  - To change the quick suggestion chips shown in the UI -> edit `buildSuggestions`.
 *  - To change the chatbot's replies -> edit apps/chatbot/src/commands.ts.
 */
import {
  Injectable,
  Inject,
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
} from '@nestjs/common';
import net from 'node:net';
import { z } from 'zod';
import { CareerService } from './career.service.js';
import { config } from '../config/config.js';
import { formatRequest, parseResponse } from '../../../chatbot/src/protocol.js';
import type {
  ChatbotContext,
  ChatbotResponse,
  User,
} from '../../../../packages/shared/index.js';

// CHANGE HERE: per-user rate limit (on top of the global per-IP limiter) and socket timeout.
const CHATBOT_USER_LIMIT_PER_MINUTE = 20;
const SOCKET_TIMEOUT_MS = 3000;
const OFFLINE_MESSAGE = 'The assistant is offline right now. Try again shortly.';

// Validation rule for POST /api/chatbot body.
const messageSchema = z
  .object({
    message: z
      .string()
      .trim()
      .min(1, 'Enter a question for the assistant.')
      .max(500, 'Keep your message under 500 characters.'),
  })
  .strict();

@Injectable()
export class ChatbotService {
  private readonly userCounters = new Map<string, { count: number; resetAt: number }>();

  constructor(@Inject(CareerService) private readonly careerService: CareerService) {}

  /** Enforces a tighter per-student rate limit in addition to the global per-IP middleware. */
  private checkUserRateLimit(userId: string) {
    if (process.env.NODE_ENV === 'test') return;
    const now = Date.now();
    // Clean expired entries occasionally so memory stays bounded.
    if (this.userCounters.size > 5000) {
      for (const [k, v] of this.userCounters) if (v.resetAt < now) this.userCounters.delete(k);
    }
    let entry = this.userCounters.get(userId);
    if (!entry || entry.resetAt < now) {
      entry = { count: 0, resetAt: now + 60_000 };
      this.userCounters.set(userId, entry);
    }
    entry.count++;
    if (entry.count > CHATBOT_USER_LIMIT_PER_MINUTE) {
      throw new HttpException(
        'Too many assistant messages. Please wait a minute and try again.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  /**
   * Builds the stateless context for ONLY the logged-in student.
   * Never includes another user's records, credentials, or private counsellor notes.
   */
  private async buildContext(user: User): Promise<ChatbotContext> {
    const rec = await this.careerService.recommendations(user);
    return {
      studentName: user.name,
      degree: user.degree,
      hasAssessment: Boolean(rec.assessment),
      scores: rec.assessment?.scores ?? null,
      skills: rec.assessment?.skills ?? {},
      weights: rec.weights,
      topMatches: rec.matches.map((m) => ({
        careerId: m.career.id,
        title: m.career.title,
        category: m.career.category,
        score: m.score,
        factors: m.factors,
        gaps: m.gaps,
      })),
    };
  }

  /** Suggestion chips tailored to the student's current assessment state. */
  private buildSuggestions(context: ChatbotContext): string[] {
    if (!context.hasAssessment || !context.topMatches[0]) {
      return [
        'Explain the six RIASEC interest types',
        'Tell me about Frontend Developer',
        'How do counselling sessions and consent work?',
        'What can you help me with?',
      ];
    }
    const topTitle = context.topMatches[0].title;
    const secondTitle = context.topMatches[1]?.title;
    return [
      'Why is my top match ranked first?',
      `What skills do I lack for ${topTitle}?`,
      secondTitle ? `Tell me about ${secondTitle}` : 'Explain the six RIASEC interest types',
      'How do counselling sessions and consent work?',
    ];
  }

  /**
   * Sends one framed line over a short-lived TCP socket and returns the decoded reply.
   * Closes the socket on every path (success, error, timeout, unexpected close).
   */
  private sendTcpRequest(line: string, host: string, port: number): Promise<string> {
    return new Promise((resolve, reject) => {
      let settled = false;
      let buffer = '';

      const socket = net.createConnection({ host, port });
      socket.setEncoding('utf8');

      // Separate timer covers both connect hang and slow response hang.
      const timer = setTimeout(() => {
        fail(new ServiceUnavailableException(OFFLINE_MESSAGE));
      }, SOCKET_TIMEOUT_MS);

      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        socket.removeAllListeners();
        socket.destroy();
        fn();
      };

      const fail = (err: Error) => finish(() => reject(err));

      socket.on('connect', () => {
        socket.write(`${line}\n`);
      });

      socket.on('data', (chunk: string) => {
        buffer += chunk;
        const nl = buffer.indexOf('\n');
        if (nl === -1) return;
        const rawReply = buffer.slice(0, nl);
        const parsed = parseResponse(rawReply);
        if (!parsed.ok) {
          fail(new ServiceUnavailableException(OFFLINE_MESSAGE));
          return;
        }
        finish(() => resolve(parsed.text));
      });

      socket.on('error', () => {
        fail(new ServiceUnavailableException(OFFLINE_MESSAGE));
      });

      socket.on('end', () => {
        if (!settled) fail(new ServiceUnavailableException(OFFLINE_MESSAGE));
      });

      socket.on('close', () => {
        if (!settled) fail(new ServiceUnavailableException(OFFLINE_MESSAGE));
      });
    });
  }

  /** Validates input, attaches student context, queries the socket server, and returns the reply. */
  async ask(user: User, body: unknown): Promise<ChatbotResponse> {
    this.checkUserRateLimit(user.id);
    const { message } = messageSchema.parse(body);
    const context = await this.buildContext(user);
    const line = formatRequest('ASK', { message, context });

    const reply = await this.sendTcpRequest(line, config.chatbotHost, config.chatbotPort);
    return {
      reply,
      suggestions: this.buildSuggestions(context),
    };
  }
}
