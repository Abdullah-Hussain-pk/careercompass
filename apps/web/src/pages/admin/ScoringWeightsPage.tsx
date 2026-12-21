/**
 * FILE: apps/web/src/pages/admin/ScoringWeightsPage.tsx
 * PURPOSE: Admin sliders/inputs to change the interest / skills / degree weights of the match score.
 * USED BY: App.tsx (admin, page "scoring").
 *
 * HOW TO CHANGE (quick edits):
 *  - To change help text -> the <PageHeading> description.
 *  - Validation (must add to 1) is in apps/api/src/services/career.service.ts `setWeights`; default values in packages/shared/scoring-weights.ts.
 */
import { useState } from 'react';
import { Check } from 'lucide-react';
import { type Weights } from '../../../../../packages/shared/index';
import { api } from '../../api/apiClient';
import { Button } from '../../components/Button';
import { PageHeading } from '../../components/PageHeading';

/** Admin form for the three score weights (must total 1). */
export function ScoringWeightsPage({
  weights,
  busy,
  act,
}: {
  weights: Weights;
  busy: boolean;
  act: (f: () => Promise<unknown>, s?: string) => void;
}) {
  const [w, setW] = useState(weights);
  const sum = w.interest + w.skills + w.degree;
  return (
    <>
      <PageHeading title="Make the scoring explicit" eyebrow="RECOMMENDATION SETTINGS">
        Weights must add up to 1. Changes affect current matches; completed assessments retain their
        original weight and top-10 snapshots.
      </PageHeading>
      <div className="scoring-layout">
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            act(() => api('/admin/weights', 'PUT', w), 'Scoring weights updated.');
          }}
        >
          <h2>Hybrid model weights</h2>
          {(['interest', 'skills', 'degree'] as const).map((k, i) => (
            <label className="weight-input" key={k}>
              <div>
                <strong>{['Interest alignment', 'Skill readiness', 'Academic fit'][i]}</strong>
                <span>{Math.round(w[k] * 100)}%</span>
              </div>
              <input
                type="range"
                step="0.05"
                min={0}
                max={1}
                value={w[k]}
                onChange={(e) => setW({ ...w, [k]: Number(e.target.value) })}
              />
              <small>
                {
                  [
                    'Cosine similarity between two RIASEC vectors.',
                    'Mean capped skill coverage across required skills.',
                    '1 for a listed degree; 0.25 for other degrees; 0.5 if omitted.',
                  ][i]
                }
              </small>
            </label>
          ))}
          <div className="compact-row">
            <strong>Total weight</strong>
            <strong className={Math.abs(sum - 1) < 0.000001 ? 'mint-text' : 'error-text'}>
              {sum.toFixed(2)} / 1.00
            </strong>
          </div>
          <Button
            className="primary full"
            type="submit"
            busy={busy}
            disabled={Math.abs(sum - 1) > 0.000001}
          >
            Save weights
            <Check size={16} />
          </Button>
        </form>
        <section className="panel">
          <h2>How the model behaves</h2>
          <p>
            The weighted sum produces a score from 0 to 100. The three factor contributions are
            displayed with every career match.
          </p>
          <h3>Cold starts</h3>
          <p>
            New students complete the assessment before receiving personal matches. Missing optional
            degree information uses a neutral academic value.
          </p>
          <h3>No hard eligibility exclusion</h3>
          <p>
            A degree outside the starter list reduces academic fit but does not eliminate a career.
            This supports exploration and avoids treating editorial data as professional admission
            rules.
          </p>
          <h3>Fairness and evaluation</h3>
          <p>
            Gender is not collected or used. This alone does not establish fairness. Compare all
            three variants with real pilot judgements before tuning weights.
          </p>
        </section>
      </div>
    </>
  );
}
