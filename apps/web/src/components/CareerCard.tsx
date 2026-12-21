/**
 * FILE: apps/web/src/components/CareerCard.tsx
 * PURPOSE: One clickable career tile: icon, category, title, summary, two skill tags and match %.
 * USED BY: CareerMatchesPage, StudentOverviewPage.
 *
 * HOW TO CHANGE (quick edits):
 *  - To show more skill tags -> change `.slice(0, 2)`.
 *  - To change the "% match" label -> the match-pill span.
 *  - Look is in CSS class `.career-card`.
 */
import { ArrowUpRight } from 'lucide-react';
import { skillName, type Match, type Career } from '../../../../packages/shared/index';
import { careerIcon } from '../lib/careerIcons';

/** One career tile. Shows the match % when a `match` is given. Clicking calls `onOpen`. */
export function CareerCard({
  career,
  match,
  onOpen,
  index,
}: {
  career: Career;
  match?: Match;
  onOpen: () => void;
  index?: number;
}) {
  const Icon = careerIcon(career);
  return (
    <button className="career-card" onClick={onOpen}>
      <div className="career-top">
        <span className={`career-icon color-${(index ?? 0) % 4}`}>
          <Icon size={23} />
        </span>
        {match ? (
          <span className="match-pill">{match.score}% match</span>
        ) : (
          <span className="subtle">Explore</span>
        )}
      </div>
      <span className="eyebrow">{career.category}</span>
      <h3>{career.title}</h3>
      <p>{career.summary}</p>
      <div className="tags">
        {Object.keys(career.skills)
          .slice(0, 2)
          .map((s) => (
            <span key={s}>{skillName(s)}</span>
          ))}
      </div>
      <div className="card-footer">
        <span>{match ? `${match.gaps.length} skills to develop` : 'View career profile'}</span>
        <ArrowUpRight size={18} />
      </div>
    </button>
  );
}
