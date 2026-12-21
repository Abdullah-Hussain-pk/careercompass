/**
 * FILE: apps/web/src/pages/admin/ProposalsPage.tsx
 * PURPOSE: Table of expert-proposed career updates; admins can approve or reject, experts see their own.
 * USED BY: App.tsx (admin "reviews") and ExpertPage.tsx.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change status wording -> the status badges below.
 *  - Approval logic is in apps/api/src/services/career.service.ts `review`.
 */
import { Check, X, ExternalLink } from 'lucide-react';
import { types, skillName } from '../../../../../packages/shared/index';
import { api } from '../../api/apiClient';
import { dateTime } from '../../lib/formatters';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { PageHeading } from '../../components/PageHeading';

/** Lists expert proposals; admins get Approve/Reject buttons. */
export function ProposalsPage({
  data,
  admin = false,
  busy,
  act,
}: {
  data: any[];
  admin?: boolean;
  busy: boolean;
  act: (f: () => Promise<unknown>, s?: string) => void;
}) {
  return (
    <>
      <PageHeading
        title={admin ? 'Review before publishing' : 'Your contributions'}
        eyebrow={admin ? 'EXPERT REVIEW QUEUE' : 'INDUSTRY KNOWLEDGE'}
      >
        {admin
          ? 'Approve an update to apply its profile changes atomically.'
          : 'Every submission stays unpublished until an administrator approves it.'}
      </PageHeading>
      {data.length ? (
        <div className="proposal-list">
          {data.map((p) => (
            <article className="panel proposal" key={p.id}>
              <div className="section-head">
                <div>
                  <span className="eyebrow">{p.career_title}</span>
                  <h3>{p.expert_name}</h3>
                </div>
                <span className={`status ${p.status}`}>{p.status}</span>
              </div>
              <p>{p.summary}</p>
              <a className="resource-link" href={p.source} target="_blank" rel="noreferrer">
                Supporting source
                <ExternalLink size={14} />
              </a>
              <details>
                <summary>Inspect proposed changes</summary>
                <p>{p.patch.summary}</p>
                <div className="tags">
                  {Object.entries(p.patch.skills).map(([s, n]) => (
                    <span key={s}>
                      {skillName(s)} · level {String(n)}
                    </span>
                  ))}
                </div>
                <p className="subtle">
                  RIASEC: {types.map((t) => `${t} ${p.patch.interests[t]}`).join(' · ')}
                </p>
                <p className="subtle">
                  Degrees: {p.patch.degrees.join(', ') || 'Open to multiple backgrounds'}
                </p>
              </details>
              <div className="section-head">
                <small className="muted">Submitted {dateTime(p.created_at)} PKT</small>
                {admin && p.status === 'pending' ? (
                  <div className="inline-actions">
                    <Button
                      disabled={busy}
                      onClick={() =>
                        act(
                          () => api(`/admin/proposals/${p.id}`, 'PATCH', { approve: false }),
                          'Proposal rejected.',
                        )
                      }
                    >
                      Reject
                      <X size={15} />
                    </Button>
                    <Button
                      className="primary"
                      busy={busy}
                      onClick={() =>
                        act(
                          () => api(`/admin/proposals/${p.id}`, 'PATCH', { approve: true }),
                          'Update approved and published.',
                        )
                      }
                    >
                      Approve and publish
                      <Check size={15} />
                    </Button>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel">
          <EmptyState title={admin ? 'The review queue is clear' : 'No submissions yet'}>
            {admin
              ? 'Expert updates will appear here for approval.'
              : 'Choose a career and propose an evidence-supported improvement.'}
          </EmptyState>
        </div>
      )}
    </>
  );
}
