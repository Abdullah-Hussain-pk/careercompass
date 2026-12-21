/**
 * FILE: apps/web/src/pages/SettingsPage.tsx
 * PURPOSE: Profile editing and (for students) delete-my-account, with privacy notes.
 * USED BY: App.tsx (page "settings", all roles).
 *
 * HOW TO CHANGE (quick edits):
 *  - To add a profile field -> add an input here and update `profile` in apps/api/src/services/career.service.ts.
 *  - To change the delete confirmation word (DELETE) -> `confirmation` here and in apps/api/src/auth/auth.service.ts `remove`.
 */
import { useState, type FormEvent } from 'react';
import { Check, ShieldCheck, Trash2 } from 'lucide-react';
import { type User } from '../../../../packages/shared/index';
import { api } from '../api/apiClient';
import { roleLabel, initials } from '../lib/formatters';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { PageHeading } from '../components/PageHeading';

/** Edit profile and (students only) delete the account. */
export function SettingsPage({
  user,
  onUser,
  busy,
  act,
  onDelete,
  notify,
}: {
  user: User;
  onUser: (u: User) => void;
  busy: boolean;
  act: (f: () => Promise<unknown>, s?: string) => void;
  onDelete: () => void;
  notify: (s: string) => void;
}) {
  const [p, setP] = useState(user),
    [deleting, setDeleting] = useState(false),
    [password, setPassword] = useState(''),
    [confirmation, setConfirmation] = useState(''),
    [removing, setRemoving] = useState(false);
  async function remove(e: FormEvent) {
    e.preventDefault();
    setRemoving(true);
    try {
      await api('/me', 'DELETE', { password, confirmation });
      onDelete();
      notify('Your student account and related application data were deleted.');
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setRemoving(false);
    }
  }
  return (
    <>
      <PageHeading title="Your profile and your privacy" eyebrow="SETTINGS">
        Keep your profile up to date. Academic details are optional and affect the academic fit
        component.
      </PageHeading>
      <div className="settings-layout">
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            act(async () => {
              const u = await api<User>('/me', 'PUT', {
                name: p.name,
                degree: p.degree || null,
                semester: p.semester,
                cgpa: p.cgpa,
                bio: p.bio,
                specialty: p.specialty,
              });
              onUser(u);
            }, 'Profile updated.');
          }}
        >
          <div className="profile-summary">
            <span className="avatar extra-large">{initials(p.name)}</span>
            <div>
              <h2>{user.name}</h2>
              <p>{user.email}</p>
              <span className="pill">{roleLabel[user.role]}</span>
            </div>
          </div>
          <div className="form-grid">
            <label>
              Full name
              <input
                required
                minLength={2}
                maxLength={80}
                value={p.name}
                onChange={(e) => setP({ ...p, name: e.target.value })}
              />
            </label>
            <label>
              Degree programme
              <input
                value={p.degree ?? ''}
                maxLength={100}
                list="degrees"
                placeholder="Optional"
                onChange={(e) => setP({ ...p, degree: e.target.value || null })}
              />
              <datalist id="degrees">
                {[
                  'BS Software Engineering',
                  'BS Computer Science',
                  'BBA',
                  'BS Psychology',
                  'BS Design',
                  'BS Mathematics',
                  'BS Education',
                  'BS Economics',
                  'BS Electrical Engineering',
                ].map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </datalist>
            </label>
            <label>
              Semester
              <input
                type="number"
                min={1}
                max={16}
                value={p.semester ?? ''}
                placeholder="Optional"
                onChange={(e) =>
                  setP({ ...p, semester: e.target.value ? Number(e.target.value) : null })
                }
              />
            </label>
            <label>
              CGPA out of 4
              <input
                type="number"
                min={0}
                max={4}
                step="0.01"
                value={p.cgpa ?? ''}
                placeholder="Optional"
                onChange={(e) =>
                  setP({ ...p, cgpa: e.target.value ? Number(e.target.value) : null })
                }
              />
            </label>
          </div>
          {user.role !== 'student' ? (
            <>
              <label>
                Specialty
                <input
                  maxLength={100}
                  value={p.specialty}
                  onChange={(e) => setP({ ...p, specialty: e.target.value })}
                />
              </label>
              <label>
                Public biography
                <textarea
                  maxLength={1000}
                  rows={3}
                  value={p.bio}
                  onChange={(e) => setP({ ...p, bio: e.target.value })}
                />
              </label>
            </>
          ) : null}
          <Button className="primary" type="submit" busy={busy}>
            Save profile
            <Check size={16} />
          </Button>
        </form>
        <section className="panel privacy-panel">
          <ShieldCheck size={30} />
          <h2>Privacy by choice</h2>
          <p>
            CareerCompass does not collect gender, national ID or phone numbers. Degree, semester
            and CGPA are optional. Only degree is used in scoring.
          </p>
          <h3>Consent for consultations</h3>
          <p>
            Each booking has its own sharing choice. Counsellors see results only when that booking
            is active and consent is granted. You can withdraw consent any time.
          </p>
          <h3>Account security</h3>
          <p>
            Your email and role cannot be changed from profile fields. Sessions use HTTP-only
            cookies. Student registration never grants staff permissions.
          </p>
          {user.role === 'student' ? (
            <div className="delete-account">
              <h3>Delete your student account</h3>
              <p>
                Deletes your profile, assessments, bookings, notes, feedback, drafts and roadmap
                progress. This is permanent.
              </p>
              <Button className="danger" onClick={() => setDeleting(true)}>
                <Trash2 size={16} />
                Delete account
              </Button>
            </div>
          ) : null}
        </section>
      </div>
      {deleting ? (
        <Modal title="Delete your student account" onClose={() => setDeleting(false)}>
          <p>
            Your personal and assessment records will be permanently removed. Re-enter your password
            and type DELETE to confirm.
          </p>
          <form onSubmit={remove}>
            <label>
              Current password
              <input
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </label>
            <label>
              Type DELETE
              <input
                required
                pattern="DELETE"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
              />
            </label>
            <div className="modal-actions">
              <Button type="button" onClick={() => setDeleting(false)}>
                Keep my account
              </Button>
              <Button
                type="submit"
                className="danger"
                busy={removing}
                disabled={confirmation !== 'DELETE'}
              >
                Permanently delete
                <Trash2 size={16} />
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
