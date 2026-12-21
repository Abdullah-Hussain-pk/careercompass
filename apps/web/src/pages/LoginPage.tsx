/**
 * FILE: apps/web/src/pages/LoginPage.tsx
 * PURPOSE: Sign-in / registration screen with one-click demo logins.
 * USED BY: App.tsx (shown when nobody is logged in).
 *
 * HOW TO CHANGE (quick edits):
 *  - To change demo login buttons or password -> search `CompassDemo` in the submit function.
 *  - To change form fields -> edit the <input> elements (register mode has name + confirm password).
 *  - Password rules are enforced by the API: apps/api/src/auth/auth.service.ts `credentials`.
 */
import { useState, type FormEvent } from 'react';
import { Compass, Route, ArrowUpRight, ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';
import { type User, type Role } from '../../../../packages/shared/index';
import { api } from '../api/apiClient';
import { roleLabel } from '../lib/formatters';
import { Button } from '../components/Button';

/** Sign-in and register screen; also has one-click demo logins. */
export function LoginPage({
  mode,
  onLogin,
  notify,
}: {
  mode: string;
  onLogin: (u: User) => void;
  notify: (s: string) => void;
}) {
  const [register, setRegister] = useState(false),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [confirm, setConfirm] = useState(''),
    [name, setName] = useState(''),
    [busy, setBusy] = useState(false);
  async function submit(e?: FormEvent, demoRole?: string) {
    e?.preventDefault();
    if (register && !demoRole && confirm !== password) {
      notify('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const result = await api(
        `/auth/${register && !demoRole ? 'register' : 'login'}`,
        'POST',
        demoRole
          ? // CHANGE HERE: demo one-click login accounts and password.
            { email: `${demoRole}@careercompass.demo`, password: 'CompassDemo!2026' }
          : register
            ? { email, password, name }
            : { email, password },
      );
      if (result.user) onLogin(result.user);
      else notify(result.message);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <div className="auth-story">
        <a href="#" className="brand">
          <span className="brand-symbol">
            <Compass />
          </span>
          CareerCompass<span className="brand-dot">.</span>
        </a>
        <div className="auth-story-content">
          <span className="eyebrow mint">A little clarity changes everything</span>
          <h1>
            Your future.
            <br />A direction
            <br />
            <span>that feels like you.</span>
          </h1>
          <p>Discover what drives you. Understand your options. Turn your next step into a plan.</p>
          <div className="auth-orbit">
            <div className="orbit-ring" />
            <div className="orbit-ring second" />
            <Compass size={115} strokeWidth={0.8} />
            <span className="orbit-tag one">
              <Sparkles size={15} /> Understand your strengths
            </span>
            <span className="orbit-tag two">
              <Route size={15} /> Build your own path
            </span>
          </div>
        </div>
        <div className="auth-bottom">
          <ShieldCheck size={17} /> Your profile. Your choices. Your control.
        </div>
      </div>
      <div className="auth-form-side">
        <div className="auth-form">
          <span className="tiny-label">YOUR NEXT CHAPTER STARTS HERE</span>
          <h2>{register ? 'Find your direction' : 'Welcome back'}</h2>
          <p>
            {register
              ? 'Create your free student account.'
              : 'Sign in and keep moving toward what matters to you.'}
          </p>
          <form onSubmit={(e) => submit(e)}>
            {register ? (
              <label>
                Full name
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </label>
            ) : null}
            <label>
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu.pk"
                autoComplete="email"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete={register ? 'new-password' : 'current-password'}
              />
            </label>
            {register ? (
              <label>
                Confirm password
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                />
              </label>
            ) : null}
            <Button type="submit" busy={busy} className="primary full">
              {register ? 'Create student account' : 'Sign in'}
              <ArrowRight size={17} />
            </Button>
          </form>
          <p className="auth-toggle">
            {register ? 'Already have an account?' : 'New to CareerCompass?'}{' '}
            <button onClick={() => setRegister(!register)}>
              {register ? 'Sign in' : 'Create an account'}
            </button>
          </p>
          {mode === 'demo' || mode === 'supabase' ? (
            <div className="demo-login">
              <span className="tiny-label">QUICK SIGN-IN · DEMO ACCOUNTS</span>
              <p>Sample accounts and educational data. Choose a workspace.</p>
              <div>
                {(['student', 'counsellor', 'admin', 'expert'] as Role[]).map((r) => (
                  <Button key={r} busy={busy} onClick={() => submit(undefined, r)}>
                    {roleLabel[r]}
                    <ArrowUpRight size={14} />
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <p className="fine-print">
              Staff accounts are assigned by an administrator. If email confirmation is enabled,
              confirm your email before signing in.
            </p>
          )}
        </div>
        <span className="auth-footnote">Made for curious minds and meaningful next steps.</span>
      </div>
    </div>
  );
}
