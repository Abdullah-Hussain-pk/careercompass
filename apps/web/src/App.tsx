/**
 * FILE: apps/web/src/App.tsx
 * PURPOSE: The application shell: loads the user and data, draws the sidebar, top bar and notifications, and shows the right page for the user's role.
 * USED BY: main.tsx.
 *
 * HOW TO CHANGE (quick edits):
 *  - To add or rename a menu item -> edit `navs` (one list per role: student, counsellor, admin, expert) and add the page where the `safePage ===` checks are.
 *  - To add a whole new page -> create pages/<role>/NewPage.tsx, add it to `navs`, and render it in the page switch below.
 *  - To change the sidebar text, footer or "LOCAL DEMO" badge -> edit the JSX in this file.
 *  - To change how often the dashboard refreshes -> the 30000 (milliseconds) in the setInterval.
 *  - To change the notification auto-hide time -> the 6500 in the first useEffect.
 */
import { useState, useEffect } from 'react';
import {
  Compass,
  LayoutDashboard,
  ClipboardList,
  Route,
  CalendarDays,
  Settings,
  LogOut,
  ArrowUpRight,
  Search,
  Bell,
  ChevronRight,
  X,
  BookOpen,
  BriefcaseBusiness,
  Users,
  SlidersHorizontal,
  FileCheck,
  Send,
  Menu,
  LoaderCircle,
  Lightbulb,
  MessageSquareText,
} from 'lucide-react';
import {
  rankCareers,
  type User,
  type Match,
  type Career,
  type Role,
} from '../../../packages/shared/index';
import { LoginPage } from './pages/LoginPage';
import { StudentOverviewPage } from './pages/student/StudentOverviewPage';
import { AssessmentPage } from './pages/student/AssessmentPage';
import { CareerMatchesPage } from './pages/student/CareerMatchesPage';
import { CareerDetailPage } from './pages/student/CareerDetailPage';
import { SkillRoadmapPage } from './pages/student/SkillRoadmapPage';
import { ConsultationsPage } from './pages/student/ConsultationsPage';
import { AssistantPage } from './pages/student/AssistantPage';
import { CounsellorPage } from './pages/counsellor/CounsellorPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { KnowledgeBasePage } from './pages/admin/KnowledgeBasePage';
import { ProposalsPage } from './pages/admin/ProposalsPage';
import { UsersPage } from './pages/admin/UsersPage';
import { ScoringWeightsPage } from './pages/admin/ScoringWeightsPage';
import { ExpertPage } from './pages/expert/ExpertPage';
import { SettingsPage } from './pages/SettingsPage';
import { Button } from './components/Button';
import { api } from './api/apiClient';
import { dateTime, roleLabel, initials } from './lib/formatters';
/** Root component: handles login state, loading, navigation and shows the current page. */
export function App() {
  const [meta, setMeta] = useState<any>(),
    [user, setUser] = useState<User | null>(null),
    [data, setData] = useState<any>(),
    [careers, setCareers] = useState<Career[]>([]),
    [loading, setLoading] = useState(true),
    [fatal, setFatal] = useState(''),
    [toast, setToast] = useState(''),
    [busy, setBusy] = useState(false),
    [page, setPage] = useState(location.hash.slice(1) || 'overview'),
    [query, setQuery] = useState(''),
    [detail, setDetail] = useState<Career | null>(null),
    [roadmapId, setRoadmapId] = useState(''),
    [notifications, setNotifications] = useState(false),
    [mobile, setMobile] = useState(false);
  const notify = (s: string) => setToast(s);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(''), 6500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(() => {
    const fn = () => setPage(location.hash.slice(1) || 'overview');
    window.addEventListener('hashchange', fn);
    return () => window.removeEventListener('hashchange', fn);
  }, []);
  const go = (p: string) => {
    setPage(p);
    location.hash = p;
    setMobile(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  async function load() {
    const [d, c] = await Promise.all([api('/dashboard'), api<Career[]>('/careers')]);
    setData(d);
    setCareers(c);
  }
  useEffect(() => {
    (async () => {
      try {
        setMeta(await api('/meta'));
        try {
          setUser(await api<User>('/me'));
        } catch {
          setUser(null);
        }
      } catch (e) {
        setFatal((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  useEffect(() => {
    if (!user) {
      setData(undefined);
      return;
    }
    load().catch((e) => notify(e.message));
    const t = setInterval(
      () =>
        api('/dashboard')
          .then(setData)
          .catch(() => {}),
      30000,
    );
    return () => clearInterval(t);
  }, [user?.id]);
  async function act(fn: () => Promise<unknown>, message?: string) {
    setBusy(true);
    try {
      await fn();
      await load();
      if (message) notify(message);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    try {
      await api('/auth/logout', 'POST');
      setUser(null);
      go('overview');
    } catch (e) {
      notify((e as Error).message);
    }
  }
  const matches: Match[] = data?.matches ?? [];
  const assessment = data?.assessment;
  const allMatches = assessment
    ? rankCareers(assessment.scores, assessment.skills, user?.degree ?? null, careers, data.weights)
    : [];
  // CHANGE HERE: sidebar menu for each role (id = page key, label = text, icon = lucide icon).
  const navs: Record<Role, { id: string; label: string; icon: any }[]> = {
    student: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'assessment', label: 'My assessment', icon: ClipboardList },
      { id: 'matches', label: 'Career matches', icon: BriefcaseBusiness },
      { id: 'roadmap', label: 'Learning roadmap', icon: Route },
      { id: 'consultations', label: 'Consultations', icon: CalendarDays },
      { id: 'assistant', label: 'Career assistant', icon: MessageSquareText },
    ],
    counsellor: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'availability', label: 'My availability', icon: CalendarDays },
      { id: 'sessions', label: 'Student sessions', icon: Users },
    ],
    admin: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'knowledge', label: 'Career knowledge base', icon: BookOpen },
      { id: 'reviews', label: 'Review queue', icon: FileCheck },
      { id: 'users', label: 'User management', icon: Users },
      { id: 'scoring', label: 'Scoring settings', icon: SlidersHorizontal },
    ],
    expert: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'submit', label: 'Submit an update', icon: Send },
      { id: 'contributions', label: 'My contributions', icon: FileCheck },
    ],
  };
  const safePage =
    user && [...navs[user.role].map((n) => n.id), 'settings'].includes(page) ? page : 'overview';
  const showRoadmap = (id: string) => {
    setRoadmapId(id);
    setDetail(null);
    go('roadmap');
  };
  const toastUI = toast ? (
    <div className="toast" role="status">
      <span>{toast}</span>
      <button aria-label="Dismiss notification" onClick={() => setToast('')}>
        <X size={17} />
      </button>
    </div>
  ) : null;
  if (loading)
    return (
      <div className="loading-screen">
        <Compass size={40} />
        <span>Finding your direction…</span>
      </div>
    );
  if (fatal)
    return (
      <div className="loading-screen">
        <h2>Could not reach CareerCompass</h2>
        <p>{fatal}</p>
        <Button onClick={() => location.reload()}>Try again</Button>
      </div>
    );
  if (!user)
    return (
      <>
        <LoginPage
          mode={meta?.mode}
          onLogin={(u) => {
            setUser(u);
            go('overview');
          }}
          notify={notify}
        />
        {toastUI}
      </>
    );
  const activeNav = navs[user.role].find((n) => n.id === safePage);
  return (
    <div className={`app-shell role-${user.role}`}>
      <aside className={`sidebar ${mobile ? 'open' : ''}`}>
        <a className="brand" href="#overview">
          <span className="brand-symbol">
            <Compass size={23} />
          </span>
          CareerCompass<span className="brand-dot">.</span>
        </a>
        <div className="workspace-label">{roleLabel[user.role]} workspace</div>
        <nav aria-label="Main navigation">
          {navs[user.role].map((n) => (
            <button
              key={n.id}
              className={safePage === n.id ? 'active' : ''}
              onClick={() => go(n.id)}
            >
              <n.icon size={19} />
              {n.label}
              {n.id === 'matches' && matches.length ? (
                <span className="nav-count">{matches.length}</span>
              ) : null}
              {n.id === 'reviews' &&
              data?.proposals?.filter((p: any) => p.status === 'pending').length ? (
                <span className="nav-count">
                  {data.proposals.filter((p: any) => p.status === 'pending').length}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
        {user.role === 'student' ? (
          <div className="sidebar-note">
            <div className="small-icon">
              <Lightbulb size={19} />
            </div>
            <h4>
              Clarity comes from
              <br />
              taking the next step.
            </h4>
            <p>
              Your path can change.
              <br />
              Keep exploring.
            </p>
            <button onClick={() => go('consultations')}>
              Talk to a counsellor
              <ArrowUpRight size={15} />
            </button>
          </div>
        ) : null}
        <div className="sidebar-bottom">
          <button
            className={safePage === 'settings' ? 'selected' : ''}
            onClick={() => go('settings')}
          >
            <Settings size={19} />
            Settings
          </button>
          <button onClick={logout}>
            <LogOut size={19} />
            Sign out
          </button>
          <div className="sidebar-profile">
            <span className="avatar">{initials(user.name)}</span>
            <div>
              <strong>{user.name}</strong>
              <span>{roleLabel[user.role]}</span>
            </div>
            <span className="online-dot" />
          </div>
        </div>
      </aside>
      {mobile ? (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      ) : null}
      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobile(!mobile)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>
            <span>My workspace</span>
            <ChevronRight size={14} />
            <strong>{activeNav?.label ?? 'Settings'}</strong>
          </div>
          <div className="topbar-actions">
            {user.role === 'student' ? (
              <label className="search-box">
                <Search size={17} />
                <input
                  aria-label="Search careers"
                  placeholder="Search careers…"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (safePage !== 'matches') go('matches');
                  }}
                />
                <kbd>/</kbd>
              </label>
            ) : null}
            <span className="demo-badge">{meta.mode === 'demo' ? 'LOCAL DEMO' : 'CONNECTED'}</span>
            <button
              className="icon-button notification-trigger"
              aria-label="Notifications"
              onClick={() => setNotifications(!notifications)}
            >
              <Bell size={20} />
              {data?.notifications?.some((n: any) => !n.read) ? <i /> : null}
            </button>
            <span className="avatar small">{initials(user.name)}</span>
          </div>
          {notifications ? (
            <section className="notification-popover">
              <div className="section-head">
                <h3>Notifications</h3>
                <button
                  className="text-button"
                  onClick={() => act(() => api('/notifications/read', 'PUT'))}
                >
                  Mark all read
                </button>
              </div>
              {data?.notifications?.length ? (
                data.notifications.map((n: any) => (
                  <div key={n.id} className={`notice ${n.read ? '' : 'unread'}`}>
                    <p>{n.message}</p>
                    <small>{dateTime(n.created_at)}</small>
                  </div>
                ))
              ) : (
                <p className="muted">You’re all caught up.</p>
              )}
            </section>
          ) : null}
        </header>
        <div className="content">
          {!data ? (
            <div className="panel loading-panel">
              <LoaderCircle className="spin" />
              <p>Loading your workspace…</p>
              <Button onClick={() => load().catch((e) => notify(e.message))}>Retry</Button>
            </div>
          ) : (
            <>
              {safePage === 'overview' && user.role === 'student' ? (
                <StudentOverviewPage user={user} data={data} go={go} open={setDetail} />
              ) : null}
              {safePage === 'assessment' ? (
                <AssessmentPage
                  draft={data.draft}
                  busy={busy}
                  onSave={(p) => api('/assessment-draft', 'PUT', p)}
                  onSubmit={(p) =>
                    act(async () => {
                      await api('/assessments', 'POST', p);
                      go('matches');
                    }, 'Assessment complete. Your career matches are ready.')
                  }
                  notify={notify}
                />
              ) : null}
              {safePage === 'matches' ? (
                <CareerMatchesPage
                  careers={careers}
                  matches={matches}
                  query={query}
                  setQuery={setQuery}
                  open={setDetail}
                  hasAssessment={!!assessment}
                  go={go}
                />
              ) : null}
              {safePage === 'roadmap' ? (
                <SkillRoadmapPage
                  id={roadmapId || matches[0]?.career.id}
                  matches={allMatches}
                  setId={setRoadmapId}
                  data={data}
                  busy={busy}
                  act={act}
                  go={go}
                />
              ) : null}
              {safePage === 'consultations' ? (
                <ConsultationsPage data={data} busy={busy} act={act} />
              ) : null}
              {safePage === 'assistant' && user.role === 'student' ? (
                <AssistantPage matches={matches} hasAssessment={!!assessment} go={go} />
              ) : null}
              {user.role === 'counsellor' &&
              ['overview', 'availability', 'sessions'].includes(safePage) ? (
                <CounsellorPage
                  page={safePage}
                  data={data}
                  user={user}
                  busy={busy}
                  act={act}
                  notify={notify}
                />
              ) : null}
              {user.role === 'admin' && safePage === 'overview' ? (
                <AdminOverviewPage data={data} careers={careers} go={go} />
              ) : null}
              {user.role === 'admin' && safePage === 'knowledge' ? (
                <KnowledgeBasePage careers={careers} busy={busy} act={act} />
              ) : null}
              {user.role === 'admin' && safePage === 'reviews' ? (
                <ProposalsPage data={data.proposals} admin busy={busy} act={act} />
              ) : null}
              {user.role === 'admin' && safePage === 'users' ? (
                <UsersPage users={data.users} self={user.id} busy={busy} act={act} />
              ) : null}
              {user.role === 'admin' && safePage === 'scoring' ? (
                <ScoringWeightsPage weights={data.weights} busy={busy} act={act} />
              ) : null}
              {user.role === 'expert' ? (
                <ExpertPage
                  page={safePage}
                  careers={careers}
                  proposals={data.proposals}
                  busy={busy}
                  act={act}
                  go={go}
                />
              ) : null}
              {safePage === 'settings' ? (
                <SettingsPage
                  user={user}
                  onUser={setUser}
                  busy={busy}
                  act={act}
                  onDelete={() => {
                    setUser(null);
                    go('overview');
                  }}
                  notify={notify}
                />
              ) : null}
            </>
          )}
          <footer className="page-footer">
            <span>
              <Compass size={13} /> CareerCompass
            </span>
            <span>Explore thoughtfully. Decide for yourself.</span>
            <span>
              {meta.mode === 'demo'
                ? 'Educational demo · sample data'
                : 'Career exploration platform'}
            </span>
          </footer>
        </div>
      </main>
      {detail ? (
        <CareerDetailPage
          career={detail}
          match={allMatches.find((m) => m.career.id === detail.id)}
          onClose={() => setDetail(null)}
          roadmap={showRoadmap}
          feedback={data?.feedback?.find((f: any) => f.career_id === detail.id)}
          busy={busy}
          act={act}
        />
      ) : null}
      {toastUI}
    </div>
  );
}
