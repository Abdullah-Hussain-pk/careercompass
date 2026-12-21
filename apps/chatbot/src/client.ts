/**
 * FILE: apps/chatbot/src/client.ts
 * PURPOSE: Interactive CLI demo client for the Career Assistant TCP socket server (TypeScript port of Client.java).
 * USED BY: `npm run chatbot:client` (standalone viva demo without the web app).
 *
 * HOW TO CHANGE (quick edits):
 *  - To connect to a different host or port -> set CHATBOT_HOST / CHATBOT_PORT in .env (defaults: 127.0.0.1:5000).
 *  - To add a menu option -> add it to the menu prompt and switch block inside `main()`.
 */
import 'dotenv/config';
import net from 'node:net';
import readline from 'node:readline';
import { formatRequest, parseResponse } from './protocol.js';
import type { ChatbotCommand } from '../../../packages/shared/index.js';

const host = process.env.CHATBOT_HOST ?? '127.0.0.1';
const port = Number(process.env.CHATBOT_PORT ?? 5000);

/** Creates a line-by-line reader on the TCP socket (mirrors Java BufferedReader.readLine). */
function createSocketClient() {
  const socket = net.createConnection({ host, port });
  socket.setEncoding('utf8');
  let buffer = '';
  const waiters: Array<{ resolve: (line: string) => void; reject: (err: Error) => void }> = [];

  socket.on('data', (chunk: string) => {
    buffer += chunk;
    let nl = buffer.indexOf('\n');
    while (nl !== -1) {
      const line = buffer.slice(0, nl).replace(/\r$/, '');
      buffer = buffer.slice(nl + 1);
      waiters.shift()?.resolve(line);
      nl = buffer.indexOf('\n');
    }
  });

  socket.on('error', (err) => {
    while (waiters.length) waiters.shift()?.reject(err);
  });

  socket.on('close', () => {
    while (waiters.length) waiters.shift()?.reject(new Error('Server closed the connection.'));
  });

  const sendLine = (command: ChatbotCommand | string, message?: string): Promise<string> =>
    new Promise((resolve, reject) => {
      waiters.push({ resolve, reject });
      const line = formatRequest(command, message !== undefined ? { message } : undefined);
      socket.write(`${line}\n`);
    });

  const connected = new Promise<void>((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('error', reject);
  });

  return { socket, connected, sendLine };
}

/** Queues lines from stdin so both interactive typing and piped scripts work cleanly. */
function createPromptReader(rl: readline.Interface) {
  const queue: string[] = [];
  let waiter: ((line: string) => void) | null = null;
  let closed = false;

  rl.on('line', (line) => {
    if (waiter) {
      const resolve = waiter;
      waiter = null;
      resolve(line);
    } else {
      queue.push(line);
    }
  });

  rl.on('close', () => {
    closed = true;
    if (waiter) {
      const resolve = waiter;
      waiter = null;
      resolve('4'); // Exit cleanly on EOF
    }
  });

  return (prompt: string): Promise<string> => {
    process.stdout.write(prompt);
    if (queue.length > 0) {
      return Promise.resolve(queue.shift()!);
    }
    if (closed) return Promise.resolve('4');
    return new Promise((resolve) => {
      waiter = resolve;
    });
  };
}

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = createPromptReader(rl);
  const client = createSocketClient();

  try {
    await client.connected;
    console.log(`Connected to CareerCompass chatbot server at ${host}:${port}`);

    let choice = '';
    while (choice !== '4') {
      console.log('\n=== CAREER ASSISTANT MENU ===');
      console.log('1) Career info (e.g. Data Scientist, Frontend Developer)');
      console.log('2) Ask a free-text question (routed via ASK)');
      console.log('3) RIASEC / Booking / Help');
      console.log('4) Exit');

      choice = (await ask('Select option (1-4): ')).trim();

      let rawReply: string;
      switch (choice) {
        case '1': {
          const career = await ask('Enter career name: ');
          rawReply = await client.sendLine('CAREER_INFO', career);
          break;
        }
        case '2': {
          const question = await ask('Your question: ');
          rawReply = await client.sendLine('ASK', question);
          break;
        }
        case '3': {
          console.log('  a) HELP  b) RIASEC_HELP  c) BOOKING_HELP  d) SKILL_GAP');
          const sub = (await ask('Choose (a-d): ')).trim().toLowerCase();
          if (sub === 'b') rawReply = await client.sendLine('RIASEC_HELP');
          else if (sub === 'c') rawReply = await client.sendLine('BOOKING_HELP');
          else if (sub === 'd') {
            const career = await ask('Enter career name: ');
            rawReply = await client.sendLine('SKILL_GAP', career);
          } else rawReply = await client.sendLine('HELP');
          break;
        }
        case '4':
          // Matches option 4 ("4:") in Client.java.
          rawReply = await client.sendLine('EXIT');
          break;
        default:
          console.log('Please select a valid option (1-4).');
          continue;
      }

      const parsed = parseResponse(rawReply);
      if (parsed.ok) {
        console.log(`\nServer:\n${parsed.text}`);
      } else {
        console.log(`\nServer error: ${parsed.error}`);
      }
    }
  } catch (err) {
    console.error('Socket client error:', (err as Error).message);
    process.exitCode = 1;
  } finally {
    client.socket.destroy();
    rl.close();
  }
}

void main();
