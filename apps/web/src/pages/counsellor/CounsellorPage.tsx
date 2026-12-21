/**
 * FILE: apps/web/src/pages/counsellor/CounsellorPage.tsx
 * PURPOSE: Counsellor workspace with three views: overview, availability (add/remove slots) and student sessions (results + private notes).
 * USED BY: App.tsx (counsellor role).
 *
 * HOW TO CHANGE (quick edits):
 *  - To change which views exist -> the `navs.counsellor` list in App.tsx and the `page ===` checks below.
 *  - To change how many top matches a counsellor sees -> `.slice(0, 5)` on context.matches.
 *  - Notes are saved via PUT /api/bookings/:id/note.
 */
import { useState } from 'react';
import {
  CalendarDays,
  Check,
  Plus,
  ShieldCheck,
  Clock,
  LoaderCircle,
  LockKeyhole,
  Trash2,
  Eye,
} from 'lucide-react';
import { skillName, type User, type Match } from '../../../../../packages/shared/index';
import { api } from '../../api/apiClient';
import { dateTime, initials } from '../../lib/formatters';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import { RadarChart } from '../../components/RadarChart';
import { PageHeading } from '../../components/PageHeading';
import { StatCard } from '../../components/StatCard';

/** Counsellor views: overview, availability and student sessions (chosen by the `page` prop). */
export function CounsellorPage({
  page,
  data,
  user,
  busy,
  act,
  notify,
}: {
  page: string;
  data: any;
  user: User;
  busy: boolean;
  act: (f: () => Promise<unknown>, s?: string) => void;
  notify: (s: string) => void;
}) {
  const [starts, setStarts] = useState(''),
    [selected, setSelected] = useState<string>(),
    [context, setContext] = useState<any>(),
    [note, setNote] = useState(''),
    [fetching, setFetching] = useState(false);
  const selectedBooking = data.bookings.find((b: any) => b.id === selected);
  const upcoming = data.bookings.filter(
    (b: any) => b.status === 'booked' && new Date(b.starts_at) > new Date(),
  );
  async function open(b: any) {
    setSelected(b.id);
    setContext(undefined);
    setNote('');
    setFetching(true);
    try {
      const n = await api(`/bookings/${b.id}/note`);
      setNote(n.note);
      if (b.consent && b.status === 'booked') setContext(await api(`/bookings/${b.id}/context`));
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setFetching(false);
    }
  }
  return (
    <>
      <PageHeading
        title={
          page === 'availability'
            ? 'Make room for a conversation'
            : page === 'sessions'
              ? 'Support the next step'
              : `Welcome back, ${user.name.split(' ')[0]}.`
        }
        eyebrow="COUNSELLOR WORKSPACE"
      >
        Manage your availability and support students with the context they choose to share.
      </PageHeading>
      {page === 'overview' ? (
        <div className="stats-grid">
          <StatCard
            label="Upcoming sessions"
            value={upcoming.length}
            description="Booked with you"
            icon={CalendarDays}
          />
          <StatCard
            label="Published slots"
            value={data.slots.length}
            description="Future availability including reservations"
            icon={Clock}
            color="violet"
          />
          <StatCard
            label="Shared assessments"
            value={upcoming.filter((b: any) => b.consent).length}
            description="Consent granted for these sessions"
            icon={ShieldCheck}
            color="peach"
          />
        </div>
      ) : null}
      {page !== 'sessions' ? (
        <section className="panel">
          <div className="section-head">
            <div>
              <h2>Your availability</h2>
              <p>Publish 30-minute slots on the hour or half hour.</p>
            </div>
            <span className="pill">Input and display · PKT</span>
          </div>
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new Date(`${starts}:00+05:00`);
              act(async () => {
                await api('/slots', 'POST', { startsAt: d.toISOString() });
                setStarts('');
              }, 'Availability published.');
            }}
          >
            <label>
              Start time in Pakistan
              <input
                required
                type="datetime-local"
                step="1800"
                value={starts}
                onChange={(e) => setStarts(e.target.value)}
              />
            </label>
            <Button className="primary" type="submit" busy={busy}>
              <Plus size={17} />
              Publish slot
            </Button>
          </form>
          <div className="availability-list">
            {data.slots.length ? (
              data.slots.map((s: any) => (
                <div key={s.id} className="availability-row">
                  <CalendarDays size={17} />
                  <span>{dateTime(s.starts_at)} PKT</span>
                  <span className={`status ${s.reserved ? 'booked' : 'available'}`}>
                    {s.reserved ? 'Reserved' : 'Available'}
                  </span>
                  <button
                    className="icon-button"
                    aria-label={`Remove slot ${dateTime(s.starts_at)}`}
                    disabled={busy || s.reserved}
                    onClick={() => act(() => api(`/slots/${s.id}`, 'DELETE'), 'Slot removed.')}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))
            ) : (
              <p className="muted">No future slots. Publish your first available time.</p>
            )}
          </div>
        </section>
      ) : null}
      {page !== 'availability' ? (
        <section className="panel space-top">
          <div className="section-head">
            <div>
              <h2>Student sessions</h2>
              <p>Assessment sharing is checked on every request.</p>
            </div>
          </div>
          {data.bookings.length ? (
            data.bookings.map((b: any) => (
              <article key={b.id} className="booking-card">
                <span className="avatar large">{initials(b.student_name)}</span>
                <div className="booking-info">
                  <h3>{b.student_name}</h3>
                  <p>{dateTime(b.starts_at)} PKT · 30 minutes</p>
                  <span className={`status ${b.status}`}>{b.status}</span>
                  <span className="sharing-status">
                    <ShieldCheck size={12} />
                    {b.consent && b.status === 'booked' ? 'Results shared' : 'Results private'}
                  </span>
                </div>
                <div className="booking-actions">
                  <Button onClick={() => open(b)}>
                    <Eye size={16} />
                    Session workspace
                  </Button>
                  {b.status === 'booked' ? (
                    <Button
                      className="danger ghost"
                      disabled={busy}
                      onClick={() =>
                        act(
                          () => api(`/bookings/${b.id}`, 'PATCH', { status: 'cancelled' }),
                          'Session cancelled.',
                        )
                      }
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </article>
            ))
          ) : (
            <EmptyState title="Your sessions will appear here">
              Publish availability so students can book a time.
            </EmptyState>
          )}
        </section>
      ) : null}
      {selectedBooking ? (
        <Modal
          title={`Session with ${selectedBooking.student_name}`}
          onClose={() => setSelected(undefined)}
          wide
        >
          {fetching ? (
            <div className="loading-panel">
              <LoaderCircle className="spin" />
            </div>
          ) : (
            <>
              {selectedBooking.consent && selectedBooking.status === 'booked' && context ? (
                <>
                  <div className="context-grid">
                    <RadarChart scores={context.assessment?.scores ?? {}} />
                    <div>
                      <h3>Shared student context</h3>
                      <p>
                        {context.student.degree || 'Degree not supplied'}
                        {context.student.semester ? ` · Semester ${context.student.semester}` : ''}
                      </p>
                      {context.matches.slice(0, 5).map((m: Match) => (
                        <div className="compact-row" key={m.career.id}>
                          <span>{m.career.title}</span>
                          <strong>{m.score}%</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                  {context.assessment ? (
                    <div className="shared-skills">
                      <h3>Shared skill self-ratings</h3>
                      <div className="tags">
                        {Object.entries(context.assessment.skills).map(([k, v]) => (
                          <span key={k}>
                            {skillName(k)} · {String(v)}/5
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p>No assessment completed yet.</p>
                  )}
                </>
              ) : (
                <p className="privacy-message">
                  <LockKeyhole size={20} />
                  Assessment results are private for this booking. The student can grant or withdraw
                  consent from their consultations page.
                </p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  act(
                    () => api(`/bookings/${selectedBooking.id}/note`, 'PUT', { note }),
                    'Private session notes saved.',
                  );
                }}
              >
                <label>
                  Private counsellor notes
                  <textarea
                    rows={5}
                    maxLength={5000}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Keep only relevant session observations."
                  />
                </label>
                <p className="fine-print">
                  Visible only to the assigned counsellor through this workspace. Deleted with the
                  student’s account.
                </p>
                <Button
                  className="primary"
                  type="submit"
                  busy={busy}
                  disabled={selectedBooking.status !== 'booked'}
                >
                  Save notes
                  <Check size={16} />
                </Button>
              </form>
            </>
          )}
        </Modal>
      ) : null}
    </>
  );
}
