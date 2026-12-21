/**
 * FILE: apps/web/src/pages/student/CareerDetailPage.tsx
 * PURPOSE: Pop-up with full career details: match breakdown, skill gaps, rating buttons and link to the roadmap.
 * USED BY: App.tsx (opens when a career card is clicked).
 *
 * HOW TO CHANGE (quick edits):
 *  - To change how the match breakdown is explained -> the factor texts come from `rankCareers` in packages/shared/scoring.ts.
 *  - To change feedback buttons -> the ThumbsUp/ThumbsDown and rating section.
 */
import { useState } from 'react';
import { Route, ExternalLink, ThumbsUp, ThumbsDown } from 'lucide-react';
import { skillName, type Match, type Career } from '../../../../../packages/shared/index';
import { api } from '../../api/apiClient';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';

/** Pop-up with full details, score breakdown, gaps and feedback for one career. */
export function CareerDetailPage({
  career,
  match,
  onClose,
  roadmap,
  feedback,
  busy,
  act,
}: {
  career: Career;
  match?: Match;
  onClose: () => void;
  roadmap: (id: string) => void;
  feedback: any;
  busy: boolean;
  act: (fn: () => Promise<unknown>, s?: string) => void;
}) {
  const [rating, setRating] = useState(feedback?.rating ?? 0);
  return (
    <Modal title={career.title} onClose={onClose} wide>
      <div className="detail-intro">
        <span className="eyebrow">{career.category}</span>
        <p>{career.summary}</p>
        {match ? (
          <div className="detail-score">
            <strong>
              {match.score}
              <small>%</small>
            </strong>
            <div>
              <h3>Current profile match</h3>
              <p>Interest alignment, skill readiness and academic fit.</p>
            </div>
          </div>
        ) : null}
      </div>
      {match ? (
        <>
          <h3>Why this career appears</h3>
          <p className="muted">The three weighted contributions add up to your match score.</p>
          <div className="factor-list">
            {match.factors.map((f, i) => (
              <div className="factor" key={f.label}>
                <div className="factor-head">
                  <span>
                    <i style={{ background: ['#b5f5c4', '#b0a0ff', '#f2b08d'][i] }} />
                    {f.label}
                  </span>
                  <strong>+{f.contribution.toFixed(1)} points</strong>
                </div>
                <div className="progress-track">
                  <i
                    style={{
                      width: `${f.value}%`,
                      background: ['#b5f5c4', '#b0a0ff', '#f2b08d'][i],
                    }}
                  />
                </div>
                <p>
                  {f.detail} Component score: {f.value}%.
                </p>
              </div>
            ))}
          </div>
          <div className="detail-columns">
            <section>
              <h3>Skills to develop</h3>
              {match.gaps.length ? (
                match.gaps.map((g) => (
                  <div className="compact-row" key={g.skill}>
                    <span>{skillName(g.skill)}</span>
                    <span>
                      Level {g.current} → {g.required}
                    </span>
                  </div>
                ))
              ) : (
                <p>You meet all current starter skill levels.</p>
              )}
            </section>
            <section>
              <h3>Suggested degree backgrounds</h3>
              <p className="muted">
                {career.degrees.join(', ') || 'Open to multiple degree backgrounds.'}
              </p>
              <p className="fine-print">
                These suggestions are not formal admission or professional licensing requirements.
              </p>
            </section>
          </div>
          <Button className="primary full" onClick={() => roadmap(career.id)}>
            Build my learning roadmap
            <Route size={18} />
          </Button>
          {feedback !== undefined || true ? (
            <section className="feedback-section">
              <h3>Does this direction feel relevant?</h3>
              <p>Your feedback helps evaluate the recommendations.</p>
              <div className="feedback-actions">
                <Button
                  disabled={busy}
                  className={feedback?.relevant === true ? 'selected' : ''}
                  onClick={() =>
                    act(
                      () =>
                        api(`/careers/${career.id}/feedback`, 'PUT', {
                          relevant: true,
                          rating: rating || null,
                        }),
                      'Feedback saved.',
                    )
                  }
                >
                  <ThumbsUp size={16} />
                  Relevant
                </Button>
                <Button
                  disabled={busy}
                  className={feedback?.relevant === false ? 'selected' : ''}
                  onClick={() =>
                    act(
                      () =>
                        api(`/careers/${career.id}/feedback`, 'PUT', {
                          relevant: false,
                          rating: rating || null,
                        }),
                      'Feedback saved.',
                    )
                  }
                >
                  <ThumbsDown size={16} />
                  Not relevant
                </Button>
                <label>
                  Relevance rating
                  <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                    <option value={0}>Optional</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} / 5
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="fine-print">
                Choose a rating first, then save it with Relevant or Not relevant. Only careers in
                your top 10 can receive feedback.
              </p>
            </section>
          ) : null}
        </>
      ) : (
        <p className="muted">
          Complete an assessment to see your match explanation and skill roadmap.
        </p>
      )}
      <div className="source-note">
        <span>{career.reviewStatus}</span>
        <a href={career.source} target="_blank" rel="noreferrer">
          Background source
          <ExternalLink size={13} />
        </a>
      </div>
    </Modal>
  );
}
