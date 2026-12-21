/**
 * FILE: apps/web/src/pages/student/AssessmentPage.tsx
 * PURPOSE: The 48-question interest test plus the 16-skill self-rating, in 7 steps with autosave.
 * USED BY: App.tsx (page "assessment").
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the rating labels -> the arrays with 'Dislike a lot'... and 'Beginner'... near the bottom.
 *  - To change questions per step (8) -> `step * 8` and `.slice(...)` (also the 48 in packages/shared).
 *  - Question text itself -> packages/shared/assessment-questions.ts; skills -> skill-catalog.ts.
 *  - To change the page title -> <PageHeading title="Discover what drives you">.
 */
import { useState } from 'react';
import { ArrowRight, ChevronLeft, Check, Clock, Download } from 'lucide-react';
import { questions, skillCatalog, type Skills } from '../../../../../packages/shared/index';
import { Button } from '../../components/Button';
import { PageHeading } from '../../components/PageHeading';

/** Multi-step assessment (6 steps of 8 questions + skills step) with save and submit. */
export function AssessmentPage({
  draft,
  busy,
  onSave,
  onSubmit,
  notify,
}: {
  draft: any;
  busy: boolean;
  onSave: (p: any) => Promise<any>;
  onSubmit: (p: any) => void;
  notify: (s: string) => void;
}) {
  const [answers, setAnswers] = useState<number[]>(draft?.answers ?? Array(48).fill(0)),
    [skills, setSkills] = useState<Skills>(draft?.skills ?? {}),
    [step, setStep] = useState(draft?.step ?? 0),
    [saving, setSaving] = useState(false);
  const count = answers.filter(Boolean).length;
  const batch = questions.slice(step * 8, step * 8 + 8);
  async function save() {
    setSaving(true);
    try {
      await onSave({ answers, skills, step });
      notify('Progress saved to your account.');
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  const canContinue =
    step < 6
      ? answers.slice(step * 8, step * 8 + 8).every(Boolean)
      : skillCatalog.every((s) => skills[s.id]);
  return (
    <>
      <PageHeading
        title="Discover what drives you"
        eyebrow="MY ASSESSMENT"
        action={
          <Button onClick={save} busy={saving}>
            <Download size={16} />
            Save progress
          </Button>
        }
      >
        Rate what you enjoy, then tell us which skills you have practised.
      </PageHeading>
      <div className="assessment-layout">
        <aside className="panel assessment-aside">
          <h3>A clearer picture of you</h3>
          <p>
            This educational questionnaire explores interests, not ability or a fixed personality.
          </p>
          <div className="assessment-progress">
            <span>{count} of 48 activities</span>
            <strong>{Math.round((count / 48) * 100)}%</strong>
          </div>
          <div className="progress-track">
            <i style={{ width: `${(count / 48) * 100}%` }} />
          </div>
          {Array.from({ length: 7 }, (_, i) => (
            <button
              key={i}
              className={`assessment-step ${step === i ? 'active' : ''}`}
              onClick={() => setStep(i)}
            >
              <span>{i < step ? <Check size={14} /> : i + 1}</span>
              <div>
                <strong>{i === 6 ? 'Your skills' : `Interests · Part ${i + 1}`}</strong>
                <small>{i === 6 ? '16 self-ratings' : '8 short activities'}</small>
              </div>
            </button>
          ))}
          <p className="fine-print">
            Choose based on what interests you, even if you have never tried it. This is an original
            48-item RIASEC-based student project questionnaire, not a standardised O*NET test.
          </p>
        </aside>
        <section className="panel questionnaire">
          <div className="section-head">
            <div>
              <span className="eyebrow">STEP {step + 1} OF 7</span>
              <h2>{step === 6 ? 'What have you practised?' : 'Would you enjoy doing this?'}</h2>
              <p>
                {step === 6
                  ? '1 = beginner · 5 = advanced. Be honest about your current level.'
                  : '1 = strongly dislike · 5 = strongly enjoy. There are no right answers.'}
              </p>
            </div>
            <span className="pill">
              <Clock size={13} />
              12–15 min
            </span>
          </div>
          {step < 6 ? (
            <>
              <div className="scale-legend">
                {/* CHANGE HERE: scale end labels and the 5 rating words below */}
                <span>Strongly dislike</span>
                <span>Strongly enjoy</span>
              </div>
              {batch.map((q, n) => {
                const idx = step * 8 + n;
                return (
                  <fieldset className="question" key={q.id}>
                    <legend>
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      {q.text}
                    </legend>
                    <div className="rating-options">
                      {[1, 2, 3, 4, 5].map((v) => (
                        <label key={v} className={answers[idx] === v ? 'chosen' : ''}>
                          <input
                            type="radio"
                            name={q.id}
                            value={v}
                            checked={answers[idx] === v}
                            onChange={() => setAnswers((a) => a.map((x, i) => (i === idx ? v : x)))}
                          />
                          <span>{v}</span>
                          <small>
                            {['Dislike a lot', 'Dislike', 'Neutral', 'Enjoy', 'Enjoy a lot'][v - 1]}
                          </small>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                );
              })}
            </>
          ) : (
            <div className="skills-form">
              {skillCatalog.map((s) => (
                <label key={s.id}>
                  {s.name}
                  <select
                    value={skills[s.id] ?? ''}
                    onChange={(e) => setSkills({ ...skills, [s.id]: Number(e.target.value) })}
                  >
                    <option value="" disabled>
                      Select level
                    </option>
                    {[1, 2, 3, 4, 5].map((v) => (
                      <option key={v} value={v}>
                        {v} ·{' '}
                        {
                          ['Beginner', 'Basic', 'Working knowledge', 'Proficient', 'Advanced'][
                            v - 1
                          ]
                        }
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
          <div className="questionnaire-actions">
            <Button
              disabled={step === 0 || busy}
              onClick={() => {
                setStep(step - 1);
                window.scrollTo(0, 0);
              }}
            >
              <ChevronLeft size={16} />
              Back
            </Button>
            <span>
              {step === 6
                ? `${Object.keys(skills).length}/16 skills rated`
                : `${answers.slice(step * 8, step * 8 + 8).filter(Boolean).length}/8 answered`}
            </span>
            <Button
              className="primary"
              disabled={!canContinue || busy || (step === 6 && count !== 48)}
              busy={busy}
              onClick={() => {
                if (step < 6) {
                  setStep(step + 1);
                  window.scrollTo(0, 0);
                } else onSubmit({ answers, skills });
              }}
            >
              {step === 6 ? 'See my matches' : 'Continue'}
              <ArrowRight size={17} />
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
