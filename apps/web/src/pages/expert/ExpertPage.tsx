/**
 * FILE: apps/web/src/pages/expert/ExpertPage.tsx
 * PURPOSE: Industry expert workspace: overview, submit a career update proposal, and list own contributions.
 * USED BY: App.tsx (expert role).
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the proposal form fields -> the inputs in the "submit" view; server rules are in `propose` in apps/api/src/services/career.service.ts.
 */
import { useState } from 'react';
import { ArrowUpRight, ArrowRight, Send, Clock, CheckCircle2 } from 'lucide-react';
import { type Career } from '../../../../../packages/shared/index';
import { api } from '../../api/apiClient';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { PageHeading } from '../../components/PageHeading';
import { StatCard } from '../../components/StatCard';
import { ProposalsPage } from '../admin/ProposalsPage';
import { CareerEditorPage } from '../admin/CareerEditorPage';

/** Expert views: overview, submit proposal, contributions (chosen by `page` prop). */
export function ExpertPage({
  page,
  careers,
  proposals,
  busy,
  act,
  go,
}: {
  page: string;
  careers: Career[];
  proposals: any[];
  busy: boolean;
  act: (f: () => Promise<unknown>, s?: string) => void;
  go: (s: string) => void;
}) {
  const [selected, setSelected] = useState<Career>(),
    [careerId, setCareerId] = useState(''),
    [search, setSearch] = useState('');
  if (page === 'settings') return null;
  if (page === 'contributions') return <ProposalsPage data={proposals} busy={busy} act={act} />;
  return (
    <>
      <PageHeading
        title={
          page === 'submit' ? 'Share what your industry knows' : 'Help keep career guidance useful'
        }
        eyebrow="INDUSTRY EXPERT WORKSPACE"
      >
        Propose a profile improvement with a supporting source. Administrators review every change.
      </PageHeading>
      {page === 'overview' ? (
        <div className="stats-grid">
          <StatCard
            label="Your submissions"
            value={proposals.length}
            description="All career profile updates"
            icon={Send}
          />
          <StatCard
            label="Pending review"
            value={proposals.filter((p) => p.status === 'pending').length}
            description="Unpublished until approved"
            icon={Clock}
            color="violet"
          />
          <StatCard
            label="Published updates"
            value={proposals.filter((p) => p.status === 'approved').length}
            description="Approved by an administrator"
            icon={CheckCircle2}
            color="peach"
          />
        </div>
      ) : null}
      <section className="panel">
        <div className="section-head">
          <div>
            <h2>Choose a career to improve</h2>
            <p>Update skills, interests, degree backgrounds or the career summary.</p>
          </div>
        </div>
        <div className="inline-form">
          <label className="grow">
            Career profile
            <select value={careerId} onChange={(e) => setCareerId(e.target.value)}>
              <option value="">Select a career</option>
              {careers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <Button
            className="primary"
            disabled={!careerId}
            onClick={() => setSelected(careers.find((c) => c.id === careerId))}
          >
            Propose update
            <ArrowUpRight size={16} />
          </Button>
        </div>
        <p className="fine-print">
          The source should support the proposed changes. Submitting an update does not grant
          publishing rights.
        </p>
      </section>
      {page === 'overview' ? (
        <>
          <div className="section-head outside">
            <h2>Recent contributions</h2>
            <button className="text-button" onClick={() => go('contributions')}>
              View all
              <ArrowRight size={16} />
            </button>
          </div>
          {proposals.length ? (
            <div className="panel">
              {proposals.slice(0, 5).map((p) => (
                <div className="compact-row" key={p.id}>
                  <span>{p.career_title}</span>
                  <span className={`status ${p.status}`}>{p.status}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="panel">
              <EmptyState title="Your experience can improve the next recommendation">
                Choose a career above to submit your first update.
              </EmptyState>
            </div>
          )}
        </>
      ) : null}
      {selected ? (
        <CareerEditorPage
          career={selected}
          expert
          busy={busy}
          onClose={() => setSelected(undefined)}
          onSave={(c, reason) =>
            act(async () => {
              await api('/proposals', 'POST', {
                careerId: c.id,
                summary: reason,
                source: c.source,
                patch: {
                  summary: c.summary,
                  skills: c.skills,
                  interests: c.interests,
                  degrees: c.degrees,
                },
              });
              setSelected(undefined);
            }, 'Your update was submitted for administrator review.')
          }
        />
      ) : null}
    </>
  );
}
