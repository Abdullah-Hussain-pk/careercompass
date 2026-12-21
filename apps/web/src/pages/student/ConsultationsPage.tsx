/**
 * FILE: apps/web/src/pages/student/ConsultationsPage.tsx
 * PURPOSE: Student counselling page: upcoming sessions and the 3-step booking pop-up (choose counsellor, slot, consent).
 * USED BY: App.tsx (page "consultations").
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the booking steps or consent wording -> inside the <Modal title="Book a consultation">.
 *  - Booking rules (slot length, overlaps) are enforced in apps/api/src/services/career.service.ts `book`.
 */
import { useState, useEffect } from 'react';
import {
  CalendarDays,
  ArrowRight,
  ChevronLeft,
  Check,
  Plus,
  ShieldCheck,
  Users,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../../api/apiClient';
import { dateTime, initials } from '../../lib/formatters';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import { PageHeading } from '../../components/PageHeading';
import { StatCard } from '../../components/StatCard';

/** Student sessions list and the booking pop-up. */
export function ConsultationsPage({
  data,
  busy,
  act,
}: {
  data: any;
  busy: boolean;
  act: (f: () => Promise<unknown>, s?: string) => void;
}) {
  const [people, setPeople] = useState<any[]>([]),
    [slots, setSlots] = useState<any[]>([]),
    [error, setError] = useState(''),
    [person, setPerson] = useState<any>(),
    [slot, setSlot] = useState<any>(),
    [consent, setConsent] = useState(false),
    [step, setStep] = useState(0),
    [booking, setBooking] = useState(false);
  useEffect(() => {
    Promise.all([api('/counsellors'), api('/slots')])
      .then(([p, s]) => {
        setPeople(p);
        setSlots(s);
      })
      .catch((e) => setError(e.message));
  }, [data]);
  const upcoming = data.bookings.filter(
    (b: any) => b.status === 'booked' && new Date(b.starts_at) > new Date(),
  );
  return (
    <>
      <PageHeading
        title="Sometimes a conversation is the next step"
        eyebrow="CONSULTATIONS"
        action={
          <Button
            className="primary"
            onClick={() => {
              setBooking(true);
              setStep(0);
              setPerson(undefined);
              setSlot(undefined);
              setConsent(false);
            }}
          >
            <Plus size={17} />
            Book a session
          </Button>
        }
      >
        30 minutes with a counsellor. You choose whether to share your assessment.
      </PageHeading>
      <div className="stats-grid">
        <StatCard
          label="Upcoming sessions"
          value={upcoming.length}
          description="All times shown in Pakistan time"
          icon={CalendarDays}
        />
        <StatCard
          label="Available counsellors"
          value={people.length}
          description="Explore a different perspective"
          icon={Users}
          color="violet"
        />
        <StatCard
          label="Your privacy"
          value="Your choice"
          description="Consent is specific to each booking"
          icon={ShieldCheck}
          color="peach"
        />
      </div>
      <section className="panel">
        <div className="section-head">
          <div>
            <h2>Your consultations</h2>
            <p>Manage bookings and control who can see your results.</p>
          </div>
          <span className="pill">Asia/Karachi · PKT</span>
        </div>
        {data.bookings.length ? (
          <div className="booking-list">
            {data.bookings.map((b: any) => (
              <article
                className={`booking-card ${b.status === 'cancelled' ? 'cancelled' : ''}`}
                key={b.id}
              >
                <span className="avatar large">{initials(b.counsellor_name)}</span>
                <div className="booking-info">
                  <h3>{b.counsellor_name}</h3>
                  <p>
                    <CalendarDays size={14} />
                    {dateTime(b.starts_at)} PKT
                    <Clock size={14} />
                    30 min
                  </p>
                  <span className={`status ${b.status}`}>{b.status}</span>
                </div>
                <div className="booking-actions">
                  {b.status === 'booked' ? (
                    <>
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          disabled={busy}
                          checked={b.consent}
                          onChange={() =>
                            act(
                              () => api(`/bookings/${b.id}`, 'PATCH', { consent: !b.consent }),
                              'Sharing preference updated.',
                            )
                          }
                        />
                        {b.consent ? 'Assessment shared' : 'Assessment private'}
                      </label>
                      <Button
                        disabled={busy}
                        className="danger ghost"
                        onClick={() =>
                          act(
                            () => api(`/bookings/${b.id}`, 'PATCH', { status: 'cancelled' }),
                            'Session cancelled.',
                          )
                        }
                      >
                        Cancel session
                      </Button>
                    </>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No sessions booked yet"
            action={
              <Button onClick={() => setBooking(true)}>
                Find a counsellor
                <ArrowRight size={16} />
              </Button>
            }
          >
            Bring your questions, your interests and an open mind.
          </EmptyState>
        )}
        <p className="fine-print">
          CareerCompass records the booking. Meeting arrangements happen outside the platform; video
          calls and payments are outside this semester’s scope.
        </p>
      </section>
      {error ? (
        <p role="alert" className="error-text">
          {error}
        </p>
      ) : null}
      {booking ? (
        <Modal title="Book a consultation" onClose={() => setBooking(false)}>
          <div className="booking-steps">
            {['Counsellor', 'Time', 'Sharing', 'Confirm'].map((s, i) => (
              <span className={step === i ? 'active' : step > i ? 'done' : ''} key={s}>
                <i>{step > i ? <Check size={13} /> : i + 1}</i>
                {s}
              </span>
            ))}
          </div>
          {step === 0 ? (
            <>
              <h3>Who would you like to talk to?</h3>
              <div className="counsellor-choices">
                {people.length ? (
                  people.map((p) => (
                    <button
                      className={`counsellor-choice ${person?.id === p.id ? 'selected' : ''}`}
                      key={p.id}
                      onClick={() => {
                        setPerson(p);
                        setSlot(undefined);
                      }}
                    >
                      <span className="avatar large">{initials(p.name)}</span>
                      <div>
                        <h3>{p.name}</h3>
                        <span className="mint-text">{p.specialty || 'Career exploration'}</span>
                        <p>{p.bio || 'Explore your goals and discuss your next steps.'}</p>
                        <small>
                          {slots.filter((s) => s.counsellor_id === p.id).length} open slots
                        </small>
                      </div>
                      {person?.id === p.id ? <CheckCircle2 size={21} /> : null}
                    </button>
                  ))
                ) : (
                  <EmptyState title="No counsellors available">
                    An administrator can assign counsellor accounts. Counsellors can then publish
                    slots.
                  </EmptyState>
                )}
              </div>
            </>
          ) : null}
          {step === 1 ? (
            <>
              <h3>Choose an available time</h3>
              <p className="muted">All sessions last 30 minutes. Times are shown in PKT.</p>
              <div className="slot-grid">
                {slots
                  .filter((s) => s.counsellor_id === person?.id)
                  .map((s) => (
                    <button
                      key={s.id}
                      className={slot?.id === s.id ? 'selected' : ''}
                      onClick={() => setSlot(s)}
                    >
                      <CalendarDays size={17} />
                      {dateTime(s.starts_at)}
                    </button>
                  ))}
              </div>
              {!slots.some((s) => s.counsellor_id === person?.id) ? (
                <p>No slots available. Try another counsellor.</p>
              ) : null}
            </>
          ) : null}
          {step === 2 ? (
            <div className="sharing-choice">
              <ShieldCheck size={38} />
              <h3>Your results stay under your control</h3>
              <p>
                Sharing lets this counsellor view your interest scores, skills, optional degree and
                semester, and career matches for this booking. Raw questionnaire answers and CGPA
                are not shared.
              </p>
              <label className="checkbox-label large-check">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                Share my assessment for this booking
              </label>
              <p className="fine-print">
                This is optional. You can book without sharing and withdraw consent from your
                consultations page.
              </p>
            </div>
          ) : null}
          {step === 3 ? (
            <div className="booking-review">
              <CheckCircle2 size={35} />
              <h3>Your next conversation</h3>
              <div className="compact-row">
                <span>Counsellor</span>
                <strong>{person?.name}</strong>
              </div>
              <div className="compact-row">
                <span>When</span>
                <strong>{slot ? dateTime(slot.starts_at) : ''} PKT</strong>
              </div>
              <div className="compact-row">
                <span>Duration</span>
                <strong>30 minutes</strong>
              </div>
              <div className="compact-row">
                <span>Assessment sharing</span>
                <strong>{consent ? 'Shared for this booking' : 'Private'}</strong>
              </div>
            </div>
          ) : null}
          <div className="modal-actions">
            <Button disabled={step === 0 || busy} onClick={() => setStep(step - 1)}>
              <ChevronLeft size={16} />
              Back
            </Button>
            <Button
              busy={busy}
              className="primary"
              disabled={(step === 0 && !person) || (step === 1 && !slot)}
              onClick={() => {
                if (step < 3) setStep(step + 1);
                else
                  act(async () => {
                    await api('/bookings', 'POST', { slotId: slot.id, consent });
                    setBooking(false);
                  }, 'Your consultation is booked. Both parties have been notified.');
              }}
            >
              {step === 3 ? 'Confirm booking' : 'Continue'}
              <ArrowRight size={16} />
            </Button>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
