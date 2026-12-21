/**
 * FILE: apps/web/src/pages/admin/CareerEditorPage.tsx
 * PURPOSE: Form (pop-up) to create or edit a career: title, RIASEC values, skills, degrees, source and status.
 * USED BY: KnowledgeBasePage.tsx.
 *
 * HOW TO CHANGE (quick edits):
 *  - To add a field -> add an input here, then update `blankCareer`, careerSchema in apps/api/src/schemas/career.schemas.ts and the careers table.
 *  - To change defaults for a new career -> edit `blankCareer`.
 */
import { useState } from 'react';
import { Check } from 'lucide-react';
import {
  types,
  skillCatalog,
  interestInfo,
  type Career,
} from '../../../../../packages/shared/index';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';

/** Empty career used when the admin clicks "Add career". */
export const blankCareer = (): Career => ({
  id: '',
  title: '',
  category: 'Technology',
  summary: '',
  interests: { R: 20, I: 80, A: 40, S: 20, E: 30, C: 50 },
  skills: { programming: 3, communication: 3 },
  degrees: [],
  active: true,
  source: 'https://www.onetonline.org/find/',
  reviewStatus: 'Starter profile — expert review required',
});
/** Pop-up form to add or edit a career, then saves it through the API. */
export function CareerEditorPage({
  career,
  expert = false,
  busy,
  onSave,
  onClose,
}: {
  career: Career;
  expert?: boolean;
  busy: boolean;
  onSave: (c: Career, reason?: string) => void;
  onClose: () => void;
}) {
  const [c, setC] = useState<Career>(structuredClone(career)),
    [degrees, setDegrees] = useState(career.degrees.join(', ')),
    [reason, setReason] = useState('');
  return (
    <Modal
      title={
        expert
          ? 'Propose a career profile update'
          : career.id
            ? 'Edit career profile'
            : 'Add a career profile'
      }
      onClose={onClose}
      wide
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(
            {
              ...c,
              degrees: degrees
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            },
            reason,
          );
        }}
      >
        {!expert ? (
          <div className="form-grid">
            <label>
              Career identifier
              <input
                required
                disabled={!!career.id}
                pattern="[a-z0-9-]{3,70}"
                value={c.id}
                onChange={(e) => setC({ ...c, id: e.target.value })}
                placeholder="example-career"
              />
            </label>
            <label>
              Title
              <input
                required
                minLength={3}
                maxLength={100}
                value={c.title}
                onChange={(e) => setC({ ...c, title: e.target.value })}
              />
            </label>
            <label>
              Field
              <select value={c.category} onChange={(e) => setC({ ...c, category: e.target.value })}>
                {[
                  'Technology',
                  'Data and Research',
                  'Design and Media',
                  'Business',
                  'People and Education',
                  'Finance',
                  'Engineering',
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Publication status
              <select
                value={c.active ? 'active' : 'inactive'}
                onChange={(e) => setC({ ...c, active: e.target.value === 'active' })}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
        ) : (
          <p className="mint-text">
            Editing {career.title}. Your changes stay unpublished until an administrator approves
            them.
          </p>
        )}
        <label>
          Career summary
          <textarea
            required
            minLength={15}
            maxLength={1500}
            rows={3}
            value={c.summary}
            onChange={(e) => setC({ ...c, summary: e.target.value })}
          />
        </label>
        <label>
          Degree backgrounds separated by commas
          <input
            maxLength={1500}
            value={degrees}
            onChange={(e) => setDegrees(e.target.value)}
            placeholder="BS Computer Science, BS Software Engineering"
          />
        </label>
        <h3>RIASEC career profile</h3>
        <div className="vector-editor">
          {types.map((t) => (
            <label key={t}>
              {interestInfo[t].name}
              <input
                type="number"
                min={0}
                max={100}
                required
                value={c.interests[t]}
                onChange={(e) =>
                  setC({ ...c, interests: { ...c.interests, [t]: Number(e.target.value) } })
                }
              />
            </label>
          ))}
        </div>
        <h3>Required skills and levels</h3>
        <div className="skill-editor">
          {skillCatalog.map((s) => (
            <label key={s.id}>
              {s.name}
              <select
                value={c.skills[s.id] ?? 0}
                onChange={(e) => {
                  const skills = { ...c.skills };
                  if (Number(e.target.value)) skills[s.id] = Number(e.target.value);
                  else delete skills[s.id];
                  setC({ ...c, skills });
                }}
              >
                <option value={0}>Not required</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    Level {n}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <label>
          Supporting source URL
          <input
            type="url"
            required
            pattern="https://.*"
            maxLength={500}
            value={c.source}
            onChange={(e) => setC({ ...c, source: e.target.value })}
          />
        </label>
        {expert ? (
          <label>
            Explain your proposed changes
            <textarea
              required
              minLength={15}
              maxLength={2000}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
        ) : (
          <label>
            Content review status
            <select
              value={c.reviewStatus}
              onChange={(e) => setC({ ...c, reviewStatus: e.target.value })}
            >
              <option>Starter profile — expert review required</option>
              <option>Reviewed by administrator</option>
            </select>
          </label>
        )}
        <div className="modal-actions">
          <Button onClick={onClose} type="button">
            Cancel
          </Button>
          <Button type="submit" busy={busy} className="primary">
            {expert ? 'Submit for review' : 'Save career'}
            <Check size={16} />
          </Button>
        </div>
      </form>
    </Modal>
  );
}
