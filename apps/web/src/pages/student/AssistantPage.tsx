/**
 * FILE: apps/web/src/pages/student/AssistantPage.tsx
 * PURPOSE: Student-only rule-based Career Assistant chat page backed by POST /api/chatbot -> local TCP socket server.
 * USED BY: App.tsx (page "assistant").
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the starter suggestion chips -> edit `initialSuggestions` below (follow-up chips come from the API response).
 *  - To change the page title or eyebrow -> edit <PageHeading>.
 *  - To change the chat bubble colours or layout -> edit apps/web/src/styles/assistant.css.
 */
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  ArrowRight,
  Bot,
  LoaderCircle,
  MessageSquareText,
  RotateCcw,
  Send,
  Sparkles,
  User as UserIcon,
  AlertCircle,
} from 'lucide-react';
import type { ChatbotResponse, Match } from '../../../../../packages/shared/index';
import { api } from '../../api/apiClient';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { PageHeading } from '../../components/PageHeading';

interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  showAssessmentButton?: boolean;
}

const MAX_LENGTH = 500;
const URL_PATTERN = /(https:\/\/[^\s)]+)/g;

/** Safely renders plain text while turning https:// resource URLs into clickable links. */
function renderMessageText(text: string) {
  return text.split(URL_PATTERN).map((part, index) =>
    /^https:\/\//.test(part) ? (
      <a
        key={`${index}-${part}`}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="chat-link"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}

/** Student-only Career Assistant chat interface. */
export function AssistantPage({
  matches,
  hasAssessment,
  go,
}: {
  matches: Match[];
  hasAssessment: boolean;
  go: (page: string) => void;
}) {
  const topCareer = matches[0]?.career.title;

  // CHANGE HERE: default suggestion chips shown before the first message.
  const initialSuggestions = hasAssessment && topCareer
    ? [
        'Why is my top match ranked first?',
        `What skills do I lack for ${topCareer}?`,
        'Explain the six RIASEC interest types',
        'How do counselling sessions and consent work?',
      ]
    : [
        'Explain the six RIASEC interest types',
        'Tell me about Frontend Developer',
        'How do counselling sessions and consent work?',
        'What can you help me with?',
      ];

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [failedMessage, setFailedMessage] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>(initialSuggestions);

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setSuggestions(initialSuggestions);
    // Refresh initial chips only if the user hasn't started chatting yet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasAssessment, topCareer]);

  useEffect(() => {
    if (!messages.length && !sending && !error) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    endRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'end' });
  }, [messages, sending, error]);

  async function sendMessage(rawText: string, appendUserBubble = true) {
    const text = rawText.trim();
    if (!text || sending) return;
    if (text.length > MAX_LENGTH) {
      setError(`Keep your message under ${MAX_LENGTH} characters.`);
      return;
    }

    setError('');
    setFailedMessage('');
    setSending(true);
    if (appendUserBubble) {
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}-${prev.length}`, role: 'user', text },
      ]);
      setInput('');
    }

    try {
      const res = await api<ChatbotResponse>('/chatbot', 'POST', { message: text });
      const mentionsAssessment =
        !hasAssessment && /assessment/i.test(res.reply);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}-${prev.length}`,
          role: 'bot',
          text: res.reply,
          showAssessmentButton: mentionsAssessment,
        },
      ]);
      if (Array.isArray(res.suggestions) && res.suggestions.length) {
        setSuggestions(res.suggestions);
      }
    } catch (e) {
      const msg = (e as Error).message || 'The assistant is offline right now. Try again shortly.';
      setError(msg);
      setFailedMessage(text);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void sendMessage(input);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(input);
    }
  }

  function resetChat() {
    setMessages([]);
    setError('');
    setFailedMessage('');
    setInput('');
    setSuggestions(initialSuggestions);
    inputRef.current?.focus();
  }

  return (
    <>
      <PageHeading
        title="Ask your Career Assistant"
        eyebrow="RULE-BASED ASSISTANT"
        action={
          messages.length ? (
            <Button type="button" className="ghost" onClick={resetChat}>
              <RotateCcw size={15} />
              New chat
            </Button>
          ) : null
        }
      >
        Get clear, explainable answers grounded in your CareerCompass profile — no external AI or
        invented claims.
      </PageHeading>

      {!hasAssessment ? (
        <section className="panel assistant-callout" role="note">
          <div className="assistant-callout-icon">
            <Bot size={20} />
          </div>
          <div className="assistant-callout-body">
            <strong>Assessment not finished yet</strong>
            <p>
              I can already explain careers, RIASEC types, and counselling consent. Complete your
              assessment so I can explain your personal match scores and skill gaps.
            </p>
          </div>
          <Button type="button" className="primary" onClick={() => go('assessment')}>
            Start assessment
            <ArrowRight size={15} />
          </Button>
        </section>
      ) : null}

      <section className="panel assistant-shell" aria-label="Career Assistant conversation">
        <div
          className="assistant-messages"
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
        >
          {messages.length === 0 ? (
            <EmptyState
              title="What would you like to understand?"
              action={
                !hasAssessment ? (
                  <Button type="button" className="primary" onClick={() => go('assessment')}>
                    Go to my assessment
                    <ArrowRight size={15} />
                  </Button>
                ) : undefined
              }
            >
              Ask about a career, why your top match ranked first, which skills to build next, or
              how counselling sessions and consent work.
            </EmptyState>
          ) : (
            messages.map((msg) => (
              <article
                key={msg.id}
                className={`chat-row ${msg.role === 'user' ? 'is-user' : 'is-bot'}`}
              >
                <span className="chat-avatar" aria-hidden="true">
                  {msg.role === 'user' ? <UserIcon size={16} /> : <Bot size={16} />}
                </span>
                <div className="chat-bubble">
                  <span className="sr-only">
                    {msg.role === 'user' ? 'You said:' : 'Assistant replied:'}
                  </span>
                  <p className="chat-text">{renderMessageText(msg.text)}</p>
                  {msg.showAssessmentButton ? (
                    <div className="chat-inline-action">
                      <Button type="button" className="primary" onClick={() => go('assessment')}>
                        Take assessment
                        <ArrowRight size={14} />
                      </Button>
                    </div>
                  ) : null}
                </div>
              </article>
            ))
          )}

          {sending ? (
            <div className="chat-row is-bot" role="status" aria-label="Assistant is thinking">
              <span className="chat-avatar" aria-hidden="true">
                <Bot size={16} />
              </span>
              <div className="chat-bubble chat-loading">
                <LoaderCircle size={16} className="spin" />
                <span>Checking your CareerCompass profile…</span>
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="assistant-error" role="alert">
              <AlertCircle size={18} />
              <div>
                <strong>Couldn’t reach the assistant</strong>
                <p>{error}</p>
              </div>
              {failedMessage ? (
                <Button
                  type="button"
                  onClick={() => void sendMessage(failedMessage, false)}
                  disabled={sending}
                >
                  <RotateCcw size={14} />
                  Retry
                </Button>
              ) : null}
            </div>
          ) : null}

          <div ref={endRef} />
        </div>

        <div className="assistant-chips" aria-label="Suggested questions">
          <span className="assistant-chips-label">
            <Sparkles size={13} />
            Try asking
          </span>
          <div className="assistant-chip-list">
            {suggestions.map((chip) => (
              <button
                key={chip}
                type="button"
                className="assistant-chip"
                disabled={sending}
                onClick={() => void sendMessage(chip)}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        <form className="assistant-composer" onSubmit={onSubmit}>
          <label htmlFor="assistant-input" className="sr-only">
            Ask the Career Assistant a question
          </label>
          <textarea
            id="assistant-input"
            ref={inputRef}
            rows={1}
            maxLength={MAX_LENGTH}
            placeholder="Ask about a career, skill gaps, match scores, RIASEC, or bookings…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={sending}
          />
          <Button type="submit" className="primary" busy={sending} disabled={!input.trim()}>
            <Send size={15} />
            <span>Send</span>
          </Button>
        </form>

        <div className="assistant-footnote">
          <MessageSquareText size={13} />
          <span>
            Press <kbd>Enter</kbd> to send · <kbd>Shift</kbd>+<kbd>Enter</kbd> for a new line ·{' '}
            {input.length}/{MAX_LENGTH}
          </span>
        </div>
      </section>
    </>
  );
}
