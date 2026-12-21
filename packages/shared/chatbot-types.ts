/**
 * FILE: packages/shared/chatbot-types.ts
 * PURPOSE: Shared TypeScript types for the Career Assistant TCP socket protocol, student context, and API request/response.
 * USED BY: apps/chatbot (server, commands, protocol, client), apps/api (chatbot.service, chatbot.controller), apps/web (AssistantPage).
 *
 * HOW TO CHANGE (quick edits):
 *  - To add a new chatbot command -> add its name to `CHATBOT_COMMANDS` below, then handle it in apps/chatbot/src/commands.ts.
 *  - To send an extra student field to the chatbot -> add it to `ChatbotContext` below and populate it in apps/api/src/services/chatbot.service.ts.
 */
import type { Skills, Vector, Weights } from './riasec-types.js';

// CHANGE HERE: the supported TCP protocol command IDs (mirroring Server.java's switch cases).
export const CHATBOT_COMMANDS = [
  'HELP',
  'CAREER_INFO',
  'SKILL_GAP',
  'EXPLAIN_MATCH',
  'RIASEC_HELP',
  'BOOKING_HELP',
  'ASK',
  'EXIT',
] as const;

export type ChatbotCommand = (typeof CHATBOT_COMMANDS)[number];

/** One factor from rankCareers() explaining part of a match score. */
export interface ChatbotFactor {
  label: string;
  value: number;
  contribution: number;
  detail: string;
}

/** One skill gap from rankCareers() for a career. */
export interface ChatbotGap {
  skill: string;
  current: number;
  required: number;
  resource: string;
  url: string;
}

/** One ranked career match sent in the stateless student context. */
export interface ChatbotMatch {
  careerId: string;
  title: string;
  category: string;
  score: number;
  factors: ChatbotFactor[];
  gaps: ChatbotGap[];
}

/**
 * Stateless per-request snapshot of the logged-in student's own data.
 * Never includes another user's data, passwords, or private counsellor notes.
 */
export interface ChatbotContext {
  studentName: string;
  degree: string | null;
  hasAssessment: boolean;
  scores: Vector | null;
  skills: Skills;
  weights: Weights;
  topMatches: ChatbotMatch[];
}

/** JSON object placed (Base64-encoded) after the first colon in a TCP request line. */
export interface ChatbotPayload {
  message?: string;
  context?: ChatbotContext;
}

/** HTTP body accepted by POST /api/chatbot. */
export interface ChatbotRequest {
  message: string;
}

/** HTTP JSON returned by POST /api/chatbot. */
export interface ChatbotResponse {
  reply: string;
  suggestions: string[];
}
