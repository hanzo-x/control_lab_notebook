import type { ControlMetrics, ControlOptions } from '@/lib/types';
import { allFinite, finiteOrNull, requireAligned, trapezoidOrNull, validTime } from '@/lib/metrics/shared';

export function analyzeControl(t: number[], u: number[], opts: ControlOptions = {}): ControlMetrics {
  requireAligned(t, u);
  if (!validTime(t, 3) || !allFinite(u)) {
    return { totalVariation: 0, chatteringIndex: 0, energy: 0, saturationPct: null };
  }

  let variation = 0;
  for (let i = 1; i < u.length; i++) variation += Math.abs(u[i] - u[i - 1]);
  const energy = trapezoidOrNull(t, u.map((value) => value * value));
  const { uMax } = opts;
  let saturationPct: number | null = null;
  if (uMax !== undefined && Number.isFinite(uMax) && uMax >= 0) {
    const threshold = 0.999 * uMax;
    let count = 0;
    for (const value of u) {
      if (Math.abs(value) >= threshold) count++;
    }
    saturationPct = (count / u.length) * 100;
  }

  return {
    totalVariation: finiteOrNull(variation) ?? 0,
    chatteringIndex: finiteOrNull(variation / (t[t.length - 1] - t[0])) ?? 0,
    energy: energy ?? 0,
    saturationPct,
  };
}
