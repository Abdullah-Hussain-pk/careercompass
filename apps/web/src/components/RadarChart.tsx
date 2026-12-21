/**
 * FILE: apps/web/src/components/RadarChart.tsx
 * PURPOSE: Draws the six-point RIASEC interest radar chart as SVG from the student's scores.
 * USED BY: StudentOverviewPage, CareerDetailPage.
 *
 * HOW TO CHANGE (quick edits):
 *  - To make the chart bigger -> change `cx`, `cy`, `r` and the viewBox.
 *  - Colours come from `interestInfo` in packages/shared/riasec-types.ts.
 */
import { types, interestInfo } from '../../../../packages/shared/index';

/** SVG radar chart of the six RIASEC scores (0-100). */
export function RadarChart({ scores }: { scores: Record<string, number> }) {
  const cx = 150,
    cy = 135,
    r = 88;
  const point = (i: number, n: number) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    return [cx + Math.cos(a) * r * n, cy + Math.sin(a) * r * n];
  };
  return (
    <figure className="radar">
      <svg
        viewBox="0 0 300 280"
        role="img"
        aria-label={`Interest profile: ${types.map((t) => `${interestInfo[t].name} ${scores[t]}`).join(', ')}`}
      >
        <defs>
          <linearGradient id="radarFill" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#b5f5c4" stopOpacity=".38" />
            <stop offset="1" stopColor="#a99aff" stopOpacity=".16" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((n) => (
          <polygon
            key={n}
            points={types.map((_, i) => point(i, n).join(',')).join(' ')}
            fill="none"
            stroke="#363c43"
          />
        ))}
        {types.map((_, i) => (
          <line key={i} x1={cx} y1={cy} x2={point(i, 1)[0]} y2={point(i, 1)[1]} stroke="#363c43" />
        ))}
        <polygon
          points={types.map((t, i) => point(i, (scores[t] ?? 0) / 100).join(',')).join(' ')}
          fill="url(#radarFill)"
          stroke="#b5f5c4"
          strokeWidth="2"
        />
        {types.map((t, i) => {
          const [x, y] = point(i, 1.3);
          const [px, py] = point(i, (scores[t] ?? 0) / 100);
          return (
            <g key={t}>
              <circle cx={px} cy={py} r="3" fill="#b5f5c4" />
              <text x={x} y={y} textAnchor="middle" fill="#adb4bf" fontSize="10">
                {interestInfo[t].name}
              </text>
              <text
                x={x}
                y={y + 15}
                textAnchor="middle"
                fill="#f5f7fb"
                fontSize="12"
                fontWeight="600"
              >
                {scores[t] ?? 0}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption>RIASEC interest scores · 0 to 100</figcaption>
    </figure>
  );
}
