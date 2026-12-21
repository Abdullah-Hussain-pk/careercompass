/**
 * FILE: packages/shared/evaluation-metrics.ts
 * PURPOSE: Ranking-quality metrics (precision@k and nDCG@k) used to evaluate the recommender against pilot ratings.
 * USED BY: scripts/evaluate-recommendations.ts and tests/scoring.test.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the list length being judged -> change the default `k = 5` in both functions.
 *  - To change what counts as "relevant" -> edit the `>= 4` rating threshold in `precisionAtK`.
 */
export function precisionAtK(ids: string[], ratings: Record<string, number>, k = 5) {
  return ids.slice(0, k).filter((id) => (ratings[id] ?? 0) >= 4).length / k;
}
export function ndcgAtK(ids: string[], ratings: Record<string, number>, k = 5) {
  const dcg = (v: number[]) =>
    v.slice(0, k).reduce((s, r, i) => s + (2 ** r - 1) / Math.log2(i + 2), 0);
  const ideal = dcg(Object.values(ratings).sort((a, b) => b - a));
  return ideal ? dcg(ids.map((id) => ratings[id] ?? 0)) / ideal : 0;
}
