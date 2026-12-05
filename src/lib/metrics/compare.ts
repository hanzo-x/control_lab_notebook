import type { MetricRow } from '@/lib/types';
import { finiteOrNull } from '@/lib/metrics/shared';

function readMetric(metrics: Record<string, number | null>, key: string): number | null {
  const value = Object.hasOwn(metrics, key) ? metrics[key] : null;
  return value === null ? null : finiteOrNull(value);
}

export function compareMetrics(
  a: Record<string, number | null>,
  b: Record<string, number | null>,
  lowerIsBetter: Record<string, boolean>,
): MetricRow[] {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return Array.from(keys, (key) => {
    const left = readMetric(a, key);
    const right = readMetric(b, key);
    if (left === null || right === null) {
      return { key, a: left, b: right, delta: null, pctChange: null, better: null };
    }

    const delta = finiteOrNull(right - left);
    const scale = Math.max(Math.abs(left), Math.abs(right));
    const tied = left === right || (delta !== null && Math.abs(delta) / scale < 1e-6);
    const lowerWins = Object.hasOwn(lowerIsBetter, key) ? lowerIsBetter[key] : true;
    const better = tied ? 'tie' : (left < right) === lowerWins ? 'a' : 'b';
    const divisor = Math.abs(left);
    const pctChange = left === 0
      ? null
      : finiteOrNull(100 * (delta === null ? right / divisor - left / divisor : delta / divisor));
    return { key, a: left, b: right, delta, pctChange, better };
  });
}
