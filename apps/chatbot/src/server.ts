/**
 * FILE: apps/chatbot/src/server.ts
 * PURPOSE: Multi-client TCP socket server for the CareerCompass Career Assistant (TypeScript port of Server.java).
 * USED BY: npm scripts (dev:chatbot, start:chatbot), apps/chatbot/src/client.ts, apps/api ChatbotService, and Vitest tests.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the host or port -> set CHATBOT_HOST / CHATBOT_PORT in .env (defaults: 127.0.0.1:5000).
 *  - To change the idle client timeout -> edit `DEFAULT_IDLE_TIMEOUT_MS` below.
 *  - To change how commands are answered -> edit apps/chatbot/src/commands.ts.
 *
 * IMPROVEMENTS OVER Server.java:
 *  - Serves many clients concurrently via Node's non-blocking event loop (instead of one blocking accept loop).
 *  - Splits on the first colon only and Base64-encodes payloads (instead of naive split(":")).
 *  - Enforces a max line length and idle socket timeout.
 *  - Reads host/port from environment variables and shuts down cleanly on SIGINT/SIGTERM.
 */
import 'dotenv/config';
import net from 'node:net';
import { pathToFileURL } from 'node:url';
import { MAX_LINE_LENGTH, parseRequest, formatOk, formatErr } from './protocol.js';
import { handleCommand } from './commands.js';

// CHANGE HERE: idle timeout before disconnecting a silent client (60 seconds).
export const DEFAULT_IDLE_TIMEOUT_MS = 60_000;

export interface ChatbotServerOptions {
  idleTimeoutMs?: number;
  maxLineLength?: number;
  quiet?: boolean;
}

/** Processes a single framed request line into a single framed reply line. */
function processLine(line: string): { reply: string; close: boolean } {
  const parsed = parseRequest(line);
  if (!parsed.ok) {
    return { reply: formatErr(parsed.error), close: false };
  }
  const result = handleCommand(parsed.command, parsed.payload);
  return {
    reply: result.ok ? formatOk(result.text) : formatErr(result.text),
    close: Boolean(result.close),
  };
}

/** Creates the TCP server (exported so tests can bind on port 0). */
export function createChatbotServer(options: ChatbotServerOptions = {}) {
  const idleTimeoutMs = options.idleTimeoutMs ?? DEFAULT_IDLE_TIMEOUT_MS;
  const maxLineLength = options.maxLineLength ?? MAX_LINE_LENGTH;
  const quiet = options.quiet ?? false;
  const log = (...args: unknown[]) => {
    if (!quiet) console.log('[chatbot]', ...args);
  };

  // Track open sockets so SIGINT/SIGTERM can shut down cleanly without hanging.
  const clients = new Set<net.Socket>();

  const server = net.createServer((socket) => {
    clients.add(socket);
    socket.setEncoding('utf8');
    socket.setTimeout(idleTimeoutMs);

    const peer = `${socket.remoteAddress ?? 'local'}:${socket.remotePort ?? '?'}`;
    log(`Client connected: ${peer} (active: ${clients.size})`);

    let buffer = '';
    let droppingOversized = false;

    const cleanup = () => {
      clients.delete(socket);
      log(`Session ended: ${peer} (active: ${clients.size})`);
    };

    socket.on('data', (chunk: string) => {
      buffer += chunk;

      // Guard against huge payloads with no newline delimiter.
      if (droppingOversized) {
        const nl = buffer.indexOf('\n');
        if (nl === -1) {
          buffer = '';
          return;
        }
        buffer = buffer.slice(nl + 1);
        droppingOversized = false;
      }

      let newlineIndex = buffer.indexOf('\n');
      while (newlineIndex !== -1) {
        const rawLine = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);

        if (Buffer.byteLength(rawLine, 'utf8') > maxLineLength) {
          socket.write(`${formatErr(`Request line exceeds the ${maxLineLength}-byte limit.`)}\n`);
        } else {
          const { reply, close } = processLine(rawLine);
          const cmd = rawLine.slice(0, Math.max(0, rawLine.indexOf(':'))).trim().toUpperCase() || '?';
          const status = reply.startsWith('OK:') ? 'OK' : 'ERR';
          log(`${peer} -> ${cmd} -> ${status}`);

          if (close) {
            socket.end(`${reply}\n`);
            return;
          }
          socket.write(`${reply}\n`);
        }
        newlineIndex = buffer.indexOf('\n');
      }

      if (Buffer.byteLength(buffer, 'utf8') > maxLineLength) {
        buffer = '';
        droppingOversized = true;
        socket.write(`${formatErr(`Request line exceeds the ${maxLineLength}-byte limit.`)}\n`);
      }
    });

    socket.on('timeout', () => {
      log(`Client timed out (idle ${idleTimeoutMs}ms): ${peer}`);
      socket.end(`${formatErr('Connection closed due to inactivity.')}\n`);
    });

    socket.on('error', (err) => {
      // Never crash the server when a single client drops abruptly.
      log(`Socket error (${peer}): ${err.message}`);
    });

    socket.on('close', cleanup);
  });

  /** Closes the listening socket and ends all active client sockets. */
  const shutdown = () =>
    new Promise<void>((resolve) => {
      for (const s of clients) s.destroy();
      server.close(() => resolve());
    });

  return { server, shutdown };
}

// Start listening only when executed directly (not when imported by Vitest or Netlify Server).
if (
  !process.env.CAREERCOMPASS_EMBEDDED &&
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const host = process.env.CHATBOT_HOST ?? '127.0.0.1';
  const port = Number(process.env.CHATBOT_PORT ?? 5000);
  const { server, shutdown } = createChatbotServer();

  server.on('error', (err) => {
    console.error(`[chatbot] Server failed to start on ${host}:${port}:`, err.message);
    process.exit(1);
  });

  server.listen(port, host, () => {
    console.log(`[chatbot] CareerCompass socket server listening on ${host}:${port}`);
  });

  let closing = false;
  const handleSignal = async (signal: string) => {
    if (closing) return;
    closing = true;
    console.log(`[chatbot] Received ${signal}, shutting down cleanly...`);
    await shutdown();
    process.exit(0);
  };

  process.on('SIGINT', () => void handleSignal('SIGINT'));
  process.on('SIGTERM', () => void handleSignal('SIGTERM'));
}
