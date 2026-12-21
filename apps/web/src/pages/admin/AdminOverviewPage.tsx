/**
 * FILE: apps/web/src/pages/admin/AdminOverviewPage.tsx
 * PURPOSE: Administrator home: platform statistics, most-recommended careers and quick links.
 * USED BY: App.tsx (admin, page "overview").
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the numbers shown -> the <StatCard> tiles; the data comes from `analytics` in apps/api/src/services/career.service.ts.
 */
import {
  ClipboardList,
  ArrowUpRight,
  BookOpen,
  Target,
  Users,
  SlidersHorizontal,
  FileCheck,
} from 'lucide-react';
import { type Career } from '../../../../../packages/shared/index';
import { PageHeading } from '../../components/PageHeading';
import { StatCard } from '../../components/StatCard';

/** Admin dashboard with totals, top careers and review status. */
export function AdminOverviewPage({
  data,
  careers,
  go,
}: {
  data: any;
  careers: Career[];
  go: (s: string) => void;
}) {
  const a = data.analytics,
    pending = data.proposals.filter((p: any) => p.status === 'pending').length;
  const max = Math.max(...a.top.map((r: any) => r.count), 1);
  return (
    <>
      <PageHeading title="A clearer view of the platform" eyebrow="ADMINISTRATOR WORKSPACE">
        Keep career information useful, publishing controlled and performance measurable.
      </PageHeading>
      <div className="stats-grid four">
        <StatCard
          label="Completed assessments"
          value={a.assessments}
          description="Includes seeded records in demo mode"
          icon={ClipboardList}
        />
        <StatCard
          label="Student accounts"
          value={a.students}
          description="Registered on this instance"
          icon={Users}
          color="violet"
        />
        <StatCard
          label="Average relevance"
          value={a.average_rating ? `${Number(a.average_rating).toFixed(1)}/5` : 'No ratings'}
          description={`${a.feedback_count} relevance feedback records`}
          icon={Target}
          color="peach"
        />
        <StatCard
          label="Pending reviews"
          value={pending}
          description="Expert submissions awaiting review"
          icon={FileCheck}
          color="blue"
        />
      </div>
      <div className="dashboard-columns">
        <section className="panel">
          <div className="section-head">
            <div>
              <h2>Most recommended careers</h2>
              <p>Appearances in stored top-10 assessment results.</p>
            </div>
          </div>
          <div className="bar-chart">
            {a.top.length ? (
              a.top.map((r: any, i: number) => (
                <div className="bar-row" key={r.title}>
                  <div>
                    <span>{r.title}</span>
                    <strong>{r.count}</strong>
                  </div>
                  <div className="progress-track">
                    <i
                      style={{
                        width: `${(r.count / max) * 100}%`,
                        background: i % 2 ? '#a99aff' : '#b5f5c4',
                      }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p>No assessments yet.</p>
            )}
          </div>
        </section>
        <section className="panel admin-actions">
          <h2>Keep the knowledge base honest</h2>
          <p>
            {careers.filter((c) => c.active).length} active careers ·{' '}
            {careers.filter((c) => c.reviewStatus.startsWith('Starter')).length} profiles awaiting
            content review.
          </p>
          <button className="next-move" onClick={() => go('knowledge')}>
            <BookOpen />
            <div>
              <h3>Review career profiles</h3>
              <p>Check skills, degree mappings and sources.</p>
            </div>
            <ArrowUpRight />
          </button>
          <button className="next-move" onClick={() => go('reviews')}>
            <FileCheck />
            <div>
              <h3>Moderate expert updates</h3>
              <p>{pending} submissions awaiting a decision.</p>
            </div>
            <ArrowUpRight />
          </button>
          <button className="next-move" onClick={() => go('scoring')}>
            <SlidersHorizontal />
            <div>
              <h3>Inspect scoring weights</h3>
              <p>Changes affect the current recommendation view.</p>
            </div>
            <ArrowUpRight />
          </button>
          <p className="education-note">
            These are operational counts. They do not demonstrate the proposal’s pilot relevance,
            uptime or 50-user performance targets.
          </p>
        </section>
      </div>
    </>
  );
}
