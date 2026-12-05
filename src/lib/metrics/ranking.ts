import type { RankedItem, RankWeight } from '@/lib/types';

interface RunValues {
  id: string;
  values: Record<string, number | null>;
}

function finiteMetric(run: RunValues, key: string): number | null {
  const value = Object.hasOwn(run.values, key) ? run.values[key] : null;
  return value !== null && Number.isFinite(value) ? value : null;
}

function scoreMetric(value: number | null, min: number, max: number, lowerWins: boolean): number {
  if (value === null) return 1;
  if (min === max) return 0;
  const span = max - min;
  const ratio = Number.isFinite(span)
    ? (value - min) / span
    : (value / 2 - min / 2) / (max / 2 - min / 2);
  return lowerWins ? ratio : 1 - ratio;
}

export function rankRuns(items: RunValues[], weights: RankWeight[]): RankedItem[] {
  const active = weights.filter(({ weight }) => Number.isFinite(weight) && weight > 0);
  let maxWeight = 0;
  for (const { weight } of active) maxWeight = Math.max(maxWeight, weight);

  const totals = items.map(() => 0);
  let totalWeight = 0;
  for (const { key, weight, lowerIsBetter = true } of active) {
    const normalizedWeight = weight / maxWeight;
    const values = items.map((run) => finiteMetric(run, key));
    let min = Infinity;
    let max = -Infinity;
    for (const value of values) {
      if (value === null) continue;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
    for (let i = 0; i < values.length; i++) {
      totals[i] += normalizedWeight * scoreMetric(values[i], min, max, lowerIsBetter);
    }
    totalWeight += normalizedWeight;
  }

  const ranked = items.map(({ id }, i) => ({ id, score: totalWeight > 0 ? totals[i] / totalWeight : 0 }));
  ranked.sort((a, b) => {
    if (a.score !== b.score) return a.score - b.score;
    if (a.id === b.id) return 0;
    return a.id < b.id ? -1 : 1;
  });
  return ranked.map((item, i) => ({ ...item, rank: i + 1 }));
}

export function paretoFront(points: Array<{ id: string; x: number; y: number }>): string[] {
  const sorted = points
    .map((point, index) => ({ ...point, index }))
    .filter(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))
    .sort((a, b) => a.x - b.x || a.y - b.y);

  const kept = new Set<number>();
  let bestX = Infinity;
  let bestY = Infinity;
  for (const { x, y, index } of sorted) {
    if (y < bestY) {
      bestX = x;
      bestY = y;
    }
    if (x === bestX && y === bestY) kept.add(index);
  }
  return points.filter((_, i) => kept.has(i)).map(({ id }) => id);
}
