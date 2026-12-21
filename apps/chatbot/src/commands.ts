/**
 * FILE: apps/chatbot/src/commands.ts
 * PURPOSE: Rule-based command handlers for the Career Assistant TCP server (ported from the switch statement in Server.java).
 * USED BY: apps/chatbot/src/server.ts and unit tests.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the chatbot's answers or wording -> edit the handler functions below (handleHelp, handleCareerInfo, handleSkillGap, handleExplainMatch, handleRiasecHelp, handleBookingHelp).
 *  - To change how free-text questions are routed -> edit the keyword rules in `routeAskIntent`.
 *  - To add a new command -> add its ID in packages/shared/chatbot-types.ts, add a `case` in `handleCommand`, and write a short handler function.
 *  - Career, skill, RIASEC, and scoring data all come from packages/shared (never duplicated here).
 */
import {
  starterCareers,
  skillCatalog,
  skillName,
  interestInfo,
  types,
  rankCareers,
  defaultWeights,
  type Career,
  type ChatbotContext,
  type ChatbotPayload,
  type Interest,
  type Match,
} from '../../../packages/shared/index.js';

export interface CommandResult {
  ok: boolean;
  text: string;
  close?: boolean;
}

const UNSUPPORTED_REPLY =
  "I can't answer that, but I can help with CareerCompass careers, your match score explanations, skill gaps and learning resources, the six RIASEC interest types, and counselling session booking or consent.";

// Small shorthand aliases so natural questions like "ml" or "ux" still find the real career.
const CAREER_ALIASES: Record<string, string> = {
  ml: 'ml-engineer',
  'machine learning': 'ml-engineer',
  ai: 'ml-engineer',
  ux: 'ux-designer',
  ui: 'ui-designer',
  'ui/ux': 'ux-designer',
  cyber: 'cybersecurity-analyst',
  security: 'cybersecurity-analyst',
  devops: 'devops-engineer',
  frontend: 'frontend-developer',
  'front-end': 'frontend-developer',
  'front end': 'frontend-developer',
  backend: 'backend-developer',
  'back-end': 'backend-developer',
  'back end': 'backend-developer',
  fullstack: 'fullstack-developer',
  'full-stack': 'fullstack-developer',
  'full stack': 'fullstack-developer',
  qa: 'qa-engineer',
  tester: 'qa-engineer',
  pm: 'product-manager',
};

/** Returns the top 3 RIASEC letters for a vector, strongest first. */
function topInterestCode(scores: Record<Interest, number>): string {
  return [...types]
    .sort((a, b) => scores[b] - scores[a] || a.localeCompare(b))
    .slice(0, 3)
    .join('');
}

/** Finds a career from starterCareers matching the user's message (exact id/title, substring, or alias). */
function findCareer(message: string): Career | null {
  const clean = message.toLowerCase().replace(/[^a-z0-9/\-\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return null;

  // 1. Exact ID or title match
  for (const career of starterCareers) {
    if (clean === career.id || clean === career.title.toLowerCase()) return career;
  }

  // 2. Full title or ID contained in the message (prefer longest title to avoid "Data" beating "Data Scientist")
  const byTitle = [...starterCareers].sort((a, b) => b.title.length - a.title.length);
  for (const career of byTitle) {
    if (clean.includes(career.title.toLowerCase()) || clean.includes(career.id)) return career;
  }

  // 3. Common shorthand aliases (e.g. "frontend", "ml", "qa")
  for (const [alias, id] of Object.entries(CAREER_ALIASES)) {
    const pattern = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
    if (pattern.test(clean)) {
      return starterCareers.find((c) => c.id === id) ?? null;
    }
  }

  // 4. Strong word overlap (ignoring generic words)
  const stopWords = new Set([
    'what', 'about', 'tell', 'me', 'career', 'role', 'job', 'explain', 'match', 'score', 'why',
    'is', 'my', 'for', 'the', 'skills', 'skill', 'gap', 'gaps', 'lack', 'need', 'missing', 'do',
    'i', 'to', 'a', 'an', 'in', 'of', 'ranked', 'first', 'top', 'describe', 'info', 'information',
    'developer', 'engineer', 'analyst', 'designer', 'specialist', 'manager', 'how',
  ]);
  const tokens = clean.split(' ').filter((w) => w.length >= 3 && !stopWords.has(w));
  if (tokens.length === 0) return null;

  let best: { career: Career; hits: number } | null = null;
  for (const career of starterCareers) {
    const haystack = `${career.title} ${career.id}`.toLowerCase();
    const hits = tokens.filter((t) => haystack.includes(t)).length;
    if (hits > 0 && (!best || hits > best.hits)) {
      best = { career, hits };
    }
  }
  return best?.career ?? null;
}

/** Computes a live Match for one career using shared rankCareers() when the student has an assessment. */
function computeMatch(career: Career, context?: ChatbotContext): Match | null {
  if (!context?.hasAssessment || !context.scores) return null;
  const weights = context.weights ?? defaultWeights;
  return (
    rankCareers(context.scores, context.skills ?? {}, context.degree ?? null, [career], weights)[0] ??
    null
  );
}

/** Formats factor lines consistently using real rankCareers() output. */
function formatFactors(
  factors: { label: string; value: number; contribution: number; detail: string }[],
  weights = defaultWeights,
): string[] {
  const weightMap: Record<string, number> = {
    'Interest alignment': Math.round(weights.interest * 100),
    'Skill readiness': Math.round(weights.skills * 100),
    'Academic fit': Math.round(weights.degree * 100),
  };
  return factors.map((f) => {
    const w = weightMap[f.label];
    const weightNote = w !== undefined ? `, weight ${w}%` : '';
    return `- ${f.label}: ${f.value}% (contributes ${f.contribution.toFixed(1)} pts${weightNote}) — ${f.detail}`;
  });
}

// ===== COMMAND HANDLERS (CHANGE HERE to edit any bot reply) =====

function handleHelp(context?: ChatbotContext): CommandResult {
  const greeting = context?.studentName ? `Hi ${context.studentName}! ` : '';
  const lines = [
    `${greeting}I'm the CareerCompass Assistant (rule-based, powered by a local TCP socket server).`,
    '',
    'Commands I support:',
    '- HELP — Show this menu',
    '- CAREER_INFO — Describe any CareerCompass career (skills, degrees, RIASEC code)',
    '- SKILL_GAP — List the skills you still need for a career and learning resources',
    '- EXPLAIN_MATCH — Break down a match score (interest, skill coverage, academic fit)',
    '- RIASEC_HELP — Explain the six Holland/RIASEC interest types',
    '- BOOKING_HELP — Explain counselling bookings, slots, and sharing consent',
    '- ASK — Ask a question in plain English and I will route it to the best command',
    '- EXIT — End the socket session',
    '',
    'Note: I only answer from CareerCompass data and never invent salary, job market, or external facts.',
  ];
  return { ok: true, text: lines.join('\n') };
}

function handleCareerInfo(message: string, context?: ChatbotContext): CommandResult {
  const career = findCareer(message);
  if (!career) {
    // Default to top match if student asks "tell me about my top career"
    if (/\b(top|first|best|#1)\b/i.test(message) && context?.topMatches?.[0]) {
      const top = starterCareers.find((c) => c.id === context.topMatches[0].careerId);
      if (top) return describeCareer(top, context);
    }
    const sample = starterCareers
      .slice(0, 6)
      .map((c) => c.title)
      .join(', ');
    return {
      ok: true,
      text: `I have ${starterCareers.length} CareerCompass starter careers. Name one to explore it — for example: ${sample}.`,
    };
  }
  return describeCareer(career, context);
}

function describeCareer(career: Career, context?: ChatbotContext): CommandResult {
  const code = topInterestCode(career.interests);
  const requiredSkills = Object.entries(career.skills)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id, lvl]) => `${skillName(id)} (level ${lvl}/5)`)
    .join(', ');
  const degrees = career.degrees.length ? career.degrees.join(', ') : 'Open to any degree';
  const match = computeMatch(career, context);

  const lines = [
    `${career.title} (${career.category})`,
    career.summary,
    '',
    `- Top RIASEC profile: ${code} (${code
      .split('')
      .map((k) => interestInfo[k as Interest].name)
      .join(', ')})`,
    `- Starter required skills: ${requiredSkills}`,
    `- Matching degrees: ${degrees}`,
  ];
  if (match) {
    lines.push(`- Your current match score: ${match.score}/100`);
  } else if (context && !context.hasAssessment) {
    lines.push('- Complete your assessment to see your personal match score for this career.');
  }
  lines.push(
    '',
    'These starter profiles are editorial educational guides, not salary or labour-market guarantees.',
  );
  return { ok: true, text: lines.join('\n') };
}

function handleSkillGap(message: string, context?: ChatbotContext): CommandResult {
  if (!context) {
    const career = findCareer(message);
    if (!career) {
      return {
        ok: true,
        text: 'To calculate personal skill gaps, use the CareerCompass web app after finishing your assessment. You can also name a career here to see its required starter skills.',
      };
    }
    const reqs = Object.entries(career.skills)
      .sort((a, b) => b[1] - a[1])
      .map(([s, n]) => {
        const entry = skillCatalog.find((x) => x.id === s);
        return `- ${skillName(s)}: level ${n}/5${entry ? ` — ${entry.resource} (${entry.url})` : ''}`;
      });
    return {
      ok: true,
      text: [
        `No student context was attached (standalone socket mode), so here are the required skills for ${career.title}:`,
        ...reqs,
      ].join('\n'),
    };
  }

  if (!context.hasAssessment || !context.scores) {
    return {
      ok: true,
      text: "You haven't completed your CareerCompass assessment yet, so I can't calculate your skill gaps. Finish the 48-activity + 16-skill assessment on the Assessment page first, then ask me again!",
    };
  }

  // Pick requested career or fall back to student's #1 match.
  let career = findCareer(message);
  if (!career && context.topMatches[0]) {
    career = starterCareers.find((c) => c.id === context.topMatches[0].careerId) ?? null;
  }
  if (!career) {
    return {
      ok: true,
      text: 'Tell me which career you want a skill-gap check for (for example: "What skills do I lack for Data Scientist?").',
    };
  }

  const match = computeMatch(career, context);
  if (!match) {
    return { ok: true, text: `I couldn't compute a skill gap for ${career.title} right now.` };
  }

  if (match.gaps.length === 0) {
    return {
      ok: true,
      text: `Good news! Your current self-rated skills meet every starter requirement for ${career.title} (score: ${match.score}/100).`,
    };
  }

  const gapLines = match.gaps.map(
    (g) =>
      `- ${skillName(g.skill)}: you are at ${g.current}/5, starter profile expects ${g.required}/5 (gap: ${g.required - g.current}). Resource: ${g.resource} — ${g.url}`,
  );
  return {
    ok: true,
    text: [
      `Skill gaps for ${career.title} (your current match: ${match.score}/100):`,
      ...gapLines,
      '',
      'Tip: Track these milestones on your Learning roadmap page. Progress is self-reported and does not silently alter your assessed skill ratings.',
    ].join('\n'),
  };
}

function handleExplainMatch(message: string, context?: ChatbotContext): CommandResult {
  const weights = context?.weights ?? defaultWeights;
  const pct = (w: number) => `${Math.round(w * 100)}%`;

  if (!context || !context.hasAssessment || !context.scores) {
    return {
      ok: true,
      text: [
        context && !context.hasAssessment
          ? "You haven't completed your assessment yet, so you don't have match scores to explain."
          : 'No student assessment context was attached.',
        '',
        'How CareerCompass scores matches:',
        `- Interest alignment (${pct(weights.interest)}): cosine similarity between your 6 RIASEC scores and the career profile.`,
        `- Skill readiness (${pct(weights.skills)}): average fraction of each required skill level you currently meet.`,
        `- Academic fit (${pct(weights.degree)}): 100% if your degree is listed, 50% if no degree is set, or 25% if outside the starter list.`,
        '',
        'Complete your assessment on the Assessment page to see your personal breakdown.',
      ].join('\n'),
    };
  }

  const askedCareer = findCareer(message);
  const top = context.topMatches[0];

  // If the student named a career (and didn't just ask about "top/first match"), explain that career.
  if (askedCareer) {
    const match = computeMatch(askedCareer, context);
    if (match) {
      return {
        ok: true,
        text: [
          `Why ${askedCareer.title} scored ${match.score}/100 for you:`,
          ...formatFactors(match.factors, weights),
          '',
          `Note: Scores are weighted similarity estimates (not probabilities of success). Weights: ${pct(weights.interest)} interest, ${pct(weights.skills)} skills, ${pct(weights.degree)} degree.`,
        ].join('\n'),
      };
    }
  }

  if (!top) {
    return {
      ok: true,
      text: 'I could not find any ranked matches in your context. Try opening Career matches or retaking the assessment.',
    };
  }

  const runnerUp = context.topMatches[1];
  const lines = [
    `Your #1 match is ${top.title} with ${top.score}/100:`,
    ...formatFactors(top.factors, weights),
  ];
  if (runnerUp) {
    const diff = (top.score - runnerUp.score).toFixed(1);
    lines.push(
      '',
      `It ranks above #2 (${runnerUp.title}, ${runnerUp.score}/100) by ${diff} points under the current weights (${pct(weights.interest)} interest / ${pct(weights.skills)} skills / ${pct(weights.degree)} degree).`,
    );
  }
  lines.push('', 'Remember: the score is a weighted similarity estimate, not a guarantee.');
  return { ok: true, text: lines.join('\n') };
}

function handleRiasecHelp(message: string, context?: ChatbotContext): CommandResult {
  const lower = message.toLowerCase();
  const specific = types.find((letter) => {
    const info = interestInfo[letter];
    return lower.includes(info.name.toLowerCase()) || new RegExp(`\\b${letter.toLowerCase()}\\b`).test(lower);
  });

  if (specific && !/\b(all|six|6|types|riasec|holland|code|scores)\b/i.test(lower)) {
    const info = interestInfo[specific];
    const studentScore = context?.scores ? ` (Your score: ${context.scores[specific]}/100)` : '';
    return {
      ok: true,
      text: `${specific} — ${info.name}${studentScore}\n${info.description}.`,
    };
  }

  const lines = ['The six RIASEC interest types used by CareerCompass:'];
  for (const letter of types) {
    const info = interestInfo[letter];
    const studentScore = context?.scores ? ` — Your score: ${context.scores[letter]}/100` : '';
    lines.push(`- ${letter} (${info.name}): ${info.description}${studentScore}`);
  }
  if (context?.scores) {
    lines.push('', `Your top 3 interest code is: ${topInterestCode(context.scores)}.`);
  }
  lines.push(
    '',
    'Your scores come from 48 original educational activities (8 per type), rated 1–5 and scaled to 0–100.',
  );
  return { ok: true, text: lines.join('\n') };
}

function handleBookingHelp(): CommandResult {
  return {
    ok: true,
    text: [
      'How counselling sessions and consent work in CareerCompass:',
      '- Sessions are 30 minutes long, booked from available future slots (on the hour or half hour, within 90 days).',
      '- The system prevents double-booking the same slot and prevents you from booking two overlapping sessions.',
      '- Go to the Consultations page to pick a counsellor, choose a slot, and set your sharing preference.',
      '- Data-sharing consent is optional: when enabled, your counsellor can see your latest assessment scores, degree, semester, and top matches for that active booking only.',
      '- You can turn consent on or off at any time, and cancelling a session automatically withdraws consent.',
      '- Counsellor session notes are private to the counsellor and are never shared with this chatbot or other users.',
    ].join('\n'),
  };
}

/** Keyword/intent matcher that routes free-text ASK messages to the right command. */
// CHANGE HERE: add or adjust keywords for natural-language routing.
export function routeAskIntent(message: string):
  | 'EXIT'
  | 'HELP'
  | 'SKILL_GAP'
  | 'EXPLAIN_MATCH'
  | 'RIASEC_HELP'
  | 'BOOKING_HELP'
  | 'CAREER_INFO'
  | 'UNSUPPORTED' {
  const m = message.toLowerCase().trim();
  if (!m) return 'HELP';

  // Reject obviously unsupported out-of-scope requests first so keywords like "career" don't hijack them.
  if (/\b(salary|salaries|pay|wage|stipend|weather|temperature|joke|recipe|horoscope|stock|crypto|bitcoin|medical|diagnos|lawyer|legal advice|visa|passport|write my essay|live job|job opening|hiring now)\b/.test(m)) {
    return 'UNSUPPORTED';
  }

  if (/^(bye|goodbye|exit|quit)\b/.test(m)) return 'EXIT';
  if (/\b(help|what can you do|commands|menu|options)\b/.test(m)) return 'HELP';
  if (/\b(book|booking|counsellor|counselor|counselling|counseling|consultation|session|slot|consent|privacy|notes)\b/.test(m)) {
    return 'BOOKING_HELP';
  }
  if (/\b(riasec|holland|interest type|interest types|interest code|realistic|investigative|artistic|social|enterprising|conventional)\b/.test(m)) {
    return 'RIASEC_HELP';
  }
  if (/\b(gap|gaps|lack|missing|learn next|need to learn|skills? (do i|for|needed|required)|improve|roadmap|milestone)\b/.test(m)) {
    return 'SKILL_GAP';
  }
  if (/\b(why|explain|ranked|ranking|top match|first match|best match|score|scored|scoring|breakdown|contribution|cosine|weight|weights|academic fit)\b/.test(m)) {
    return 'EXPLAIN_MATCH';
  }
  if (findCareer(m) || /\b(career|careers|job|role|profession|tell me about|describe|list careers)\b/.test(m)) {
    return 'CAREER_INFO';
  }
  return 'UNSUPPORTED';
}

/**
 * Main command dispatcher — direct TypeScript port of the switch(choice) in Server.java.
 * Never throws on bad input: unknown commands return ok: false so the server replies ERR:<message>.
 */
export function handleCommand(command: string, payload: ChatbotPayload = {}): CommandResult {
  const message = payload.message ?? '';
  const context = payload.context;

  // CHANGE HERE: add a new `case 'YOUR_COMMAND':` to support another TCP command.
  switch (command.toUpperCase()) {
    case 'HELP':
      return handleHelp(context);

    case 'CAREER_INFO':
      return handleCareerInfo(message, context);

    case 'SKILL_GAP':
      return handleSkillGap(message, context);

    case 'EXPLAIN_MATCH':
      return handleExplainMatch(message, context);

    case 'RIASEC_HELP':
      return handleRiasecHelp(message, context);

    case 'BOOKING_HELP':
      return handleBookingHelp();

    case 'ASK': {
      const intent = routeAskIntent(message);
      if (intent === 'UNSUPPORTED') {
        return { ok: true, text: UNSUPPORTED_REPLY };
      }
      if (intent === 'EXIT') {
        return { ok: true, text: 'Goodbye! Use the Reset button or type another question anytime.' };
      }
      return handleCommand(intent, payload);
    }

    case 'EXIT':
      // Matches case 4 in Server.java: send goodbye and close the client socket.
      return { ok: true, text: 'Goodbye! Connection closing.', close: true };

    default:
      return {
        ok: false,
        text: `Unknown command "${command}". Send HELP to see available commands.`,
      };
  }
}
