/**
 * FILE: apps/web/src/pages/student/SkillRoadmapPage.tsx
 * PURPOSE: Learning roadmap for one chosen career: skill gaps, free resources and tick-off milestones.
 * USED BY: App.tsx (page "roadmap").
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the title -> <PageHeading title="A direction becomes a plan">.
 *  - Learning links come from packages/shared/skill-catalog.ts.
 *  - Saving ticks calls PUT /api/careers/:id/milestones/:skill.
 */
import { Route, ArrowRight, Check, BookOpen, ExternalLink } from 'lucide-react';
import { skillName, type Match } from '../../../../../packages/shared/index';
import { api } from '../../api/apiClient';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { PageHeading } from '../../components/PageHeading';

/** Skill-gap roadmap with milestone check-boxes for the selected career. */
export function SkillRoadmapPage({
  id,
  matches,
  setId,
  data,
  busy,
  act,
  go,
}: {
  id: string;
  matches: Match[];
  setId: (s: string) => void;
  data: any;
  busy: boolean;
  act: (f: () => Promise<unknown>, s?: string) => void;
  go: (s: string) => void;
}) {
  const match = matches.find((m) => m.career.id === id);
  if (!match)
    return (
      <>
        <PageHeading title="Make your next step practical" eyebrow="LEARNING ROADMAP" />
        <div className="panel">
          <EmptyState
            title="Choose a direction first"
            action={
              <Button className="primary" onClick={() => go('matches')}>
                Explore career matches
                <ArrowRight size={16} />
              </Button>
            }
          >
            Complete your assessment and choose a career to reveal its skill gaps.
          </EmptyState>
        </div>
      </>
    );
  const done = match.gaps.filter((g) =>
    data.milestones.some((m: any) => m.career_id === id && m.skill === g.skill && m.complete),
  ).length;
  return (
    <>
      <PageHeading title="A direction becomes a plan" eyebrow="LEARNING ROADMAP">
        Close one skill gap at a time. Progress is self-reported and does not change your assessed
        skill ratings.
      </PageHeading>
      <div className="roadmap-layout">
        <aside className="panel roadmap-summary">
          <span className="eyebrow">YOUR CHOSEN DIRECTION</span>
          <label className="sr-only" htmlFor="roadmap-career">
            Career
          </label>
          <select id="roadmap-career" value={id} onChange={(e) => setId(e.target.value)}>
            {matches.map((m) => (
              <option key={m.career.id} value={m.career.id}>
                {m.career.title}
              </option>
            ))}
          </select>
          <span className="big-match">
            {match.score}
            <small>%</small>
          </span>
          <span className="muted">current profile match</span>
          <div className="roadmap-progress">
            <div>
              <strong>
                {done} of {match.gaps.length}
              </strong>
              <span> milestones complete</span>
            </div>
            <div className="progress-track">
              <i
                style={{ width: `${match.gaps.length ? (done / match.gaps.length) * 100 : 100}%` }}
              />
            </div>
          </div>
          <h3>Your learning approach</h3>
          <p>
            Start with your largest gaps. Explore the linked resource, practise on a small project,
            then mark the milestone complete.
          </p>
          <p className="fine-print">
            Resource starting points are curated. Course availability and cost can change. Reassess
            when your actual skill levels improve.
          </p>
        </aside>
        <section>
          <div className="section-head outside">
            <div>
              <h2>Your learning milestones</h2>
              <p>Ordered by the distance to the career’s required skill level.</p>
            </div>
            <span className="pill">
              <Route size={14} />
              {match.gaps.length} milestones
            </span>
          </div>
          {match.gaps.length ? (
            match.gaps.map((g, i) => {
              const complete = data.milestones.some(
                (m: any) => m.career_id === id && m.skill === g.skill && m.complete,
              );
              return (
                <article className={`milestone panel ${complete ? 'complete' : ''}`} key={g.skill}>
                  <div className="milestone-number">
                    {complete ? <Check size={20} /> : String(i + 1).padStart(2, '0')}
                  </div>
                  <div className="milestone-body">
                    <div className="section-head">
                      <h3>{skillName(g.skill)}</h3>
                      <span className="pill">
                        Level {g.current} → {g.required}
                      </span>
                    </div>
                    <p>
                      Build from your current level {g.current} toward level {g.required}. Use the
                      resource, then create a small example that demonstrates what you learned.
                    </p>
                    <a className="resource-link" href={g.url} target="_blank" rel="noreferrer">
                      <BookOpen size={17} />
                      {g.resource}
                      <ExternalLink size={14} />
                    </a>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={complete}
                        disabled={busy}
                        onChange={() =>
                          act(() =>
                            api(`/careers/${id}/milestones/${g.skill}`, 'PUT', {
                              complete: !complete,
                            }),
                          )
                        }
                      />
                      {complete ? 'Milestone complete' : 'Mark complete after practising'}
                    </label>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="panel">
              <EmptyState title="You meet the current skill levels">
                Explore a practical project or discuss your next steps with a counsellor.
              </EmptyState>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
