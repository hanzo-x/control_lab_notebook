import { diffRuns, toleranceSegments } from '@/lib/metrics';
import type { AnalysisMode, Series, SignalKey } from '@/lib/types';
import type { ScopeDifferenceData } from '@/components/scope/types';

export interface DifferenceResult {
  data: ScopeDifferenceData | null;
  tolerance: number;
  signal: SignalKey;
  reason: 'no-signal' | 'no-overlap' | null;
}

export function differenceSignal(mode: AnalysisMode): SignalKey {
  return mode === 'STEP' ? 'y' : 'e';
}

export function computeDifference(mode: AnalysisMode, a: Series, b: Series, tolerance: number): DifferenceResult {
  const signal = differenceSignal(mode);
  const av = a[signal];
  const bv = b[signal];
  if (!av || !bv) return { data: null, tolerance, signal, reason: 'no-signal' };
  const { t, d } = diffRuns({ t: a.t, v: av }, { t: b.t, v: bv });
  if (t.length < 2) return { data: null, tolerance, signal, reason: 'no-overlap' };
  const segments = toleranceSegments(t, d, tolerance).map((s): [number, number] => [s.t0, s.t1]);
  return { data: { t, values: d, toleranceSegments: segments }, tolerance, signal, reason: null };
}

export function defaultTolerance(mode: AnalysisMode, reference: { finalValue?: number; initialError?: number } | null): number {
  const base = mode === 'STEP' ? Math.abs(reference?.finalValue ?? 0) : Math.abs(reference?.initialError ?? 0);
  return Math.max(0.02 * base, mode === 'STEP' ? 0.02 : 0.001);
}
