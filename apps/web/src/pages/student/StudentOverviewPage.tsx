/**
 * FILE: apps/web/src/pages/student/StudentOverviewPage.tsx
 * PURPOSE: Student home: interest radar, top interests, top matches, upcoming sessions and progress statistics.
 * USED BY: App.tsx (student, page "overview").
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the welcome text -> the <PageHeading> at the top.
 *  - To show more/fewer top matches or interests -> `.slice(0, 3)` calls.
 *  - To add a statistic tile -> add a <StatCard> in the stats row.
 */
import {
  Compass,
  Route,
  CalendarDays,
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  Target,
  Sparkles,
  BriefcaseBusiness,
  ShieldCheck,
} from 'lucide-react';
import {
  types,
  interestInfo,
  type User,
  type Match,
  type Career,
} from '../../../../../packages/shared/index';
import { dateTime } from '../../lib/formatters';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { RadarChart } from '../../components/RadarChart';
import { CareerCard } from '../../components/CareerCard';
import { PageHeading } from '../../components/PageHeading';
import { StatCard } from '../../components/StatCard';

/** Student home screen with radar, top matches and next steps. */
export function StudentOverviewPage({
  user,
  data,
  go,
  open,
}: {
  user: User;
  data: any;
  go: (p: string) => void;
  open: (c: Career) => void;
}) {
  const matches: Match[] = data.matches;
  const a = data.assessment;
  const top = a ? [...types].sort((x, y) => a.scores[y] - a.scores[x]) : [];
  const upcoming = data.bookings
    .filter((b: any) => b.status === 'booked' && new Date(b.starts_at) > new Date())
    .sort((a: any, b: any) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())[0];
  const complete = data.milestones.filter((m: any) => m.complete).length;
  return (
    <>
      <PageHeading
        title={`A little more clarity, ${user.name.split(' ')[0]}.`}
        eyebrow={new Intl.DateTimeFormat('en-PK', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          timeZone: 'Asia/Karachi',
        }).format(new Date())}
      >
        Your interests are the starting point. Let’s see where they can take you.
      </PageHeading>
      <section className="hero-panel">
        <div className="hero-copy">
          <span className="hero-kicker">
            <span className="live-dot" /> YOUR FUTURE IS TAKING SHAPE
          </span>
          <h2>
            {a ? (
              <>
                There’s a direction
                <br />
                with <em>your name on it.</em>
              </>
            ) : (
              <>
                Great futures start
                <br />
                with <em>knowing yourself.</em>
              </>
            )}
          </h2>
          <p>
            {a
              ? 'You’ve taken the first step. Explore your matches and build the skills that bring your next chapter closer.'
              : 'Discover your interests through 48 short activities, then turn your strengths into a practical career plan.'}
          </p>
          <Button className="primary" onClick={() => go(a ? 'matches' : 'assessment')}>
            {a ? 'Explore my matches' : 'Discover my interests'}
            <ArrowUpRight size={18} />
          </Button>
          <span className="hero-caption">
            {a ? 'Your path is yours to choose.' : 'About 12–15 minutes · save and return anytime'}
          </span>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-grid" />
          <div className="compass-orbit outer" />
          <div className="compass-orbit inner" />
          <div className="compass-center">
            <Compass strokeWidth={0.7} />
          </div>
          <span className="north">N</span>
          <span className="art-star">✦</span>
          <div className="floating-label">
            <span className="mini-dot" /> A path that fits you
            <ArrowUpRight size={14} />
          </div>
          <div className="art-coordinate">EXPLORE · DISCOVER · GROW</div>
        </div>
      </section>
      <div className="stats-grid">
        <StatCard
          label="Career matches"
          value={matches.length.toString().padStart(2, '0')}
          description={a ? 'Personalised to your profile' : 'Complete your assessment'}
          icon={BriefcaseBusiness}
        />
        <StatCard
          label="Your leading interest"
          value={top[0] ? interestInfo[top[0]].name : 'Not explored yet'}
          description={
            top[1]
              ? `Followed by ${interestInfo[top[1]].name.toLowerCase()}`
              : 'Start discovering what drives you'
          }
          icon={Sparkles}
          color="violet"
        />
        <StatCard
          label="Learning milestones"
          value={complete.toString().padStart(2, '0')}
          description="Completed on your roadmaps"
          icon={Route}
          color="peach"
        />
      </div>
      <div className="dashboard-columns">
        <section className="panel interest-panel">
          <div className="section-head">
            <div>
              <h2>Your interest fingerprint</h2>
              <p>Six dimensions. One unique perspective.</p>
            </div>
            <span className="pill">RIASEC</span>
          </div>
          {a ? (
            <RadarChart scores={a.scores} />
          ) : (
            <EmptyState title="Start with your interests">
              Your profile will appear here after your assessment.
            </EmptyState>
          )}
          <div className="interest-legend">
            {top.slice(0, 3).map((t) => (
              <span key={t}>
                <i style={{ background: interestInfo[t].color }} />
                {interestInfo[t].name}
              </span>
            ))}
          </div>
          <button className="panel-link" onClick={() => go('assessment')}>
            {a ? 'Revisit your assessment' : 'Take your first assessment'}
            <ArrowRight size={16} />
          </button>
        </section>
        <section className="panel next-panel">
          <div className="section-head">
            <div>
              <h2>Your next moves</h2>
              <p>Small steps. Real progress.</p>
            </div>
            <Target size={20} />
          </div>
          <button className="next-move" onClick={() => go(a ? 'matches' : 'assessment')}>
            <span className="step-icon mint">01</span>
            <div>
              <h3>{a ? 'Find a career that clicks' : 'Get to know your interests'}</h3>
              <p>
                {a
                  ? 'See the reasons behind your top matches.'
                  : '48 activities to discover your RIASEC profile.'}
              </p>
            </div>
            <ArrowUpRight size={18} />
          </button>
          <button className="next-move" onClick={() => go('roadmap')}>
            <span className="step-icon violet">02</span>
            <div>
              <h3>Turn a skill gap into a goal</h3>
              <p>Choose a path and follow a learning roadmap.</p>
            </div>
            <ArrowUpRight size={18} />
          </button>
          <button className="next-move" onClick={() => go('consultations')}>
            <span className="step-icon peach">03</span>
            <div>
              <h3>Get a human perspective</h3>
              <p>Talk it through with a career counsellor.</p>
            </div>
            <ArrowUpRight size={18} />
          </button>
          <div className="upcoming-inline">
            <span className="mini-calendar">
              <CalendarDays size={22} />
            </span>
            <div>
              <strong>{upcoming ? 'Your next consultation' : 'A conversation can help'}</strong>
              <p>
                {upcoming
                  ? `${dateTime(upcoming.starts_at)} PKT`
                  : 'Find a time to discuss your next step.'}
              </p>
            </div>
            <button className="text-button" onClick={() => go('consultations')}>
              {upcoming ? 'View' : 'Book'}
              <ChevronRight size={15} />
            </button>
          </div>
        </section>
      </div>
      <div className="section-head outside">
        <div>
          <h2>Possibilities worth exploring</h2>
          <p>Your strongest matches, with the reasoning made visible.</p>
        </div>
        <button className="text-button" onClick={() => go('matches')}>
          View all matches
          <ArrowRight size={16} />
        </button>
      </div>
      {matches.length ? (
        <div className="career-grid">
          {matches.slice(0, 3).map((m, i) => (
            <CareerCard
              key={m.career.id}
              career={m.career}
              match={m}
              index={i}
              onOpen={() => open(m.career)}
            />
          ))}
        </div>
      ) : (
        <div className="panel">
          <EmptyState
            title="Your possibilities start here"
            action={
              <Button className="primary" onClick={() => go('assessment')}>
                Take the assessment
                <ArrowRight size={16} />
              </Button>
            }
          >
            Complete your interest and skill profile to see your matches.
          </EmptyState>
        </div>
      )}
      <p className="education-note">
        <ShieldCheck size={15} /> Match scores support exploration. Starter career profiles and this
        original questionnaire require review and pilot validation.
      </p>
    </>
  );
}
