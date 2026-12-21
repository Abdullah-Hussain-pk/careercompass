/**
 * FILE: apps/web/src/pages/student/CareerMatchesPage.tsx
 * PURPOSE: Career exploration list with "My matches / All careers" tabs, category filter and search.
 * USED BY: App.tsx (page "matches").
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the category filter list -> where `category` options are built below.
 *  - To change search behaviour -> `filtered` (searches title, summary, skills).
 *  - To change the title -> <PageHeading title="A world of possible directions">.
 */
import { useState } from 'react';
import { ArrowRight, Search, ShieldCheck } from 'lucide-react';
import { skillName, type Match, type Career } from '../../../../../packages/shared/index';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { CareerCard } from '../../components/CareerCard';
import { PageHeading } from '../../components/PageHeading';

/** Searchable, filterable list of career cards. */
export function CareerMatchesPage({
  careers,
  matches,
  query,
  setQuery,
  open,
  hasAssessment,
  go,
}: {
  careers: Career[];
  matches: Match[];
  query: string;
  setQuery: (s: string) => void;
  open: (c: Career) => void;
  hasAssessment: boolean;
  go: (s: string) => void;
}) {
  const [tab, setTab] = useState<'matches' | 'all'>(hasAssessment ? 'matches' : 'all'),
    [category, setCategory] = useState('All fields');
  const source = tab === 'matches' ? matches.map((m) => m.career) : careers;
  // CHANGE HERE: what the search box looks at (title, summary and skill names).
  const filtered = source.filter(
    (c) =>
      (category === 'All fields' || c.category === category) &&
      `${c.title} ${c.summary} ${Object.keys(c.skills).map(skillName).join(' ')}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeading title="A world of possible directions" eyebrow="CAREER EXPLORATION">
        Look beyond a job title. Understand what fits and what you could learn next.
      </PageHeading>
      <div className="filter-bar">
        <div className="tabs">
          <button className={tab === 'matches' ? 'active' : ''} onClick={() => setTab('matches')}>
            Your top 10<span>{matches.length}</span>
          </button>
          <button className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>
            Explore all careers<span>{careers.length}</span>
          </button>
        </div>
        <div className="filter-controls">
          <label className="search-box">
            <Search size={17} />
            <input
              aria-label="Filter career list"
              placeholder="Search a title or skill"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Career field"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {['All fields', ...new Set(careers.map((c) => c.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      {tab === 'matches' && !hasAssessment ? (
        <div className="panel">
          <EmptyState
            title="Get your personal matches"
            action={
              <Button className="primary" onClick={() => go('assessment')}>
                Take assessment
                <ArrowRight size={16} />
              </Button>
            }
          >
            Your interest and skill ratings help us explain each recommendation.
          </EmptyState>
        </div>
      ) : filtered.length ? (
        <>
          <div className="results-label">
            <span>
              {filtered.length} {tab === 'matches' ? 'personalised matches' : 'careers to explore'}
            </span>
            <span>
              {tab === 'matches'
                ? 'Ranked by current hybrid score'
                : 'Browse the starter knowledge base'}
            </span>
          </div>
          <div className="career-grid">
            {filtered.map((c, i) => (
              <CareerCard
                key={c.id}
                career={c}
                match={matches.find((m) => m.career.id === c.id)}
                index={i}
                onOpen={() => open(c)}
              />
            ))}
          </div>
        </>
      ) : (
        <EmptyState title="No careers found">Try a different title, skill or field.</EmptyState>
      )}
      <p className="education-note">
        <ShieldCheck size={15} /> Scores are weighted similarity estimates, not probabilities of
        career success. Degree mappings and skill levels are starter editorial data.
      </p>
    </>
  );
}
