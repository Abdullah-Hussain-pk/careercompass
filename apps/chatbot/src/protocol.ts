/**
 * FILE: apps/chatbot/src/protocol.ts
 * PURPOSE: Encodes and parses the newline-framed TCP protocol (COMMAND:base64(payload) -> OK:base64(text) | ERR:message).
 * USED BY: apps/chatbot/src/server.ts, apps/chatbot/src/client.ts, apps/api/src/services/chatbot.service.ts, and unit tests.
 *
 * HOW TO CHANGE (quick edits):
 *  - To raise or lower the maximum line size -> edit `MAX_LINE_LENGTH` below.
 *  - Why Base64 and first-colon splitting? The Java lab used `request.split(":")`, which breaks if user text contains a colon or newline.
 *    Splitting at `indexOf(':')` and Base64-encoding the payload keeps framing safe for any characters.
 */
import type { ChatbotCommand, ChatbotPayload } from '../../../packages/shared/index.js';

// CHANGE HERE: maximum allowed bytes/characters for a single TCP request line (64 KB).
export const MAX_LINE_LENGTH = 65536;

export type ParsedRequest =
  | { ok: true; command: string; payload: ChatbotPayload }
  | { ok: false; error: string };

export type ParsedResponse =
  | { ok: true; text: string }
  | { ok: false; error: string };

const BASE64_PATTERN = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

/** Encodes UTF-8 text as standard Base64. */
export function encodeBase64(text: string): string {
  return Buffer.from(text, 'utf8').toString('base64');
}

/** Strictly decodes Base64 to UTF-8 text, throwing if the input is malformed. */
export function decodeBase64(encoded: string): string {
  const cleaned = encoded.trim();
  if (!cleaned) return '';
  if (!BASE64_PATTERN.test(cleaned)) {
    throw new Error('Payload is not valid Base64.');
  }
  const buf = Buffer.from(cleaned, 'base64');
  // Re-encode check catches non-canonical trailing bits in malformed strings.
  if (buf.toString('base64') !== cleaned) {
    throw new Error('Payload is not valid Base64.');
  }
  return buf.toString('utf8');
}

/** Formats one request line: COMMAND:base64(payload) (without trailing newline). */
export function formatRequest(command: ChatbotCommand | string, payload?: ChatbotPayload): string {
  const cmd = command.trim().toUpperCase();
  if (!payload) return `${cmd}:`;
  return `${cmd}:${encodeBase64(JSON.stringify(payload))}`;
}

/** Formats one success reply line: OK:base64(text) (without trailing newline). */
export function formatOk(text: string): string {
  return `OK:${encodeBase64(text)}`;
}

/** Formats one error reply line: ERR:message (always single-line). */
export function formatErr(message: string): string {
  const safe = message.replace(/[\r\n]+/g, ' ').trim() || 'Request could not be processed.';
  return `ERR:${safe}`;
}

/**
 * Parses a single TCP request line safely (never throws).
 * Always splits on the FIRST colon only, fixing the naive split(":") bug from Server.java.
 */
export function parseRequest(rawLine: string): ParsedRequest {
  if (Buffer.byteLength(rawLine, 'utf8') > MAX_LINE_LENGTH) {
    return { ok: false, error: `Request line exceeds the ${MAX_LINE_LENGTH}-byte limit.` };
  }

  const line = rawLine.replace(/\r$/, '');
  if (!line.trim()) {
    return { ok: false, error: 'Empty request. Expected format: COMMAND:base64(payload)' };
  }

  const separator = line.indexOf(':');
  if (separator === -1) {
    return { ok: false, error: 'Invalid format. Expected: COMMAND:base64(payload)' };
  }

  const command = line.slice(0, separator).trim().toUpperCase();
  const rawPayload = line.slice(separator + 1);

  if (!/^[A-Z0-9_]{2,32}$/.test(command)) {
    return { ok: false, error: 'Invalid command identifier.' };
  }

  // Empty payload is allowed for commands like HELP: or EXIT: (like "4:" in the Java lab).
  if (!rawPayload) {
    return { ok: true, command, payload: {} };
  }

  let decoded: string;
  try {
    decoded = decodeBase64(rawPayload);
  } catch {
    return { ok: false, error: 'Invalid Base64 payload.' };
  }

  if (!decoded.trim()) {
    return { ok: true, command, payload: {} };
  }

  // JSON objects carry { message, context }; plain text is treated as { message }.
  if (decoded.trimStart().startsWith('{')) {
    try {
      const parsed = JSON.parse(decoded);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, error: 'Payload JSON must be an object.' };
      }
      if (parsed.message !== undefined && typeof parsed.message !== 'string') {
        return { ok: false, error: 'Payload message must be a string.' };
      }
      return { ok: true, command, payload: parsed as ChatbotPayload };
    } catch {
      return { ok: false, error: 'Invalid JSON inside Base64 payload.' };
    }
  }

  return { ok: true, command, payload: { message: decoded } };
}

/** Parses a single TCP reply line (OK:base64(text) or ERR:message). */
export function parseResponse(rawLine: string): ParsedResponse {
  const line = rawLine.replace(/\r$/, '');
  const separator = line.indexOf(':');
  if (separator === -1) {
    return { ok: false, error: 'Malformed server response.' };
  }
  const status = line.slice(0, separator).trim().toUpperCase();
  const body = line.slice(separator + 1);

  if (status === 'OK') {
    try {
      return { ok: true, text: decodeBase64(body) };
    } catch {
      return { ok: false, error: 'Server returned invalid Base64.' };
    }
  }
  if (status === 'ERR') {
    return { ok: false, error: body.trim() || 'Unknown server error.' };
  }
  return { ok: false, error: 'Unexpected server response prefix.' };
}
