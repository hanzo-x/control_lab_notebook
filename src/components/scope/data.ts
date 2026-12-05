import type { SignalKey } from '@/lib/types';

import { isRange } from '@/components/scope/viewState';
import type { ChartPreset, Range, ScopeDifferenceData, ViewerRun } from '@/components/scope/types';

export type PlotPoint = [number, number | null];

export function validTimes(times: readonly number[]): boolean {
  if (!times.length || !Number.isFinite(times[times.length - 1] - times[0])) return false;
  return times.every((time, index) => Number.isFinite(time) && (index === 0 || time > times[index - 1]));
}

export function viewerRuns(runs: readonly ViewerRun[]): ViewerRun[] {
  const selected: ViewerRun[] = [];
  const ids = new Set<string>();
  for (const run of runs) {
    if (ids.has(run.id) || !validTimes(run.series.t)) continue;
    selected.push(run);
    ids.add(run.id);
    if (selected.length === 6) break;
  }
  return selected;
}

export function signalPoints(run: ViewerRun, signal: SignalKey): PlotPoint[] {
  const values = run.series[signal];
  if (!values || values.length !== run.series.t.length) return [];
  return run.series.t.map((time, i) => [time, Number.isFinite(values[i]) ? values[i] : null]);
}

export function differencePoints(diff: ScopeDifferenceData | undefined): PlotPoint[] {
  if (!diff || !validTimes(diff.t) || diff.t.length !== diff.values.length) return [];
  return diff.t.map((time, index) => {
    const value = diff.values[index];
    return [time, value !== null && Number.isFinite(value) ? value : null];
  });
}

export function firstIndex(length: number, xAt: (index: number) => number, target: number): number {
  let low = 0;
  let high = length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (xAt(mid) < target) low = mid + 1;
    else high = mid;
  }
  return low;
}

export function interpolateAt(points: readonly PlotPoint[], time: number): number | null {
  if (!Number.isFinite(time)) return null;
  const index = firstIndex(points.length, (i) => points[i][0], time);
  const after = points[index];
  if (!after) return null;
  if (after[0] === time) return after[1];
  const before = points[index - 1];
  if (!before || before[1] === null || after[1] === null) return null;
  const fraction = (time - before[0]) / (after[0] - before[0]);
  const value = before[1] * (1 - fraction) + after[1] * fraction;
  return Number.isFinite(value) ? value : null;
}

export function timeExtent(runs: readonly ViewerRun[], preset: ChartPreset): Range {
  if (!runs.length) return [0, 1];
  const start = Math.min(...runs.map((run) => run.series.t[0]));
  const end = Math.max(...runs.map((run) => run.series.t[run.series.t.length - 1]));
  const extent: Range = [preset === 'report' && start >= 0 ? 0 : start, end];
  if (isRange(extent)) return extent;
  if (start !== end) return [0, 1];
  return paddedExtent(start, end);
}

export function paddedExtent(start: number, end: number): Range {
  const span = end - start;
  if (!Number.isFinite(span) || span < 0) return [0, 1];
  const margin = span > 0 ? span * 0.06 : Math.max(0.1, Math.abs(start) * 0.06);
  const lower = Number.isFinite(start - margin) ? start - margin : start;
  const upper = Number.isFinite(end + margin) ? end + margin : end;
  if (isRange([lower, upper])) return [lower, upper];
  return isRange([start, end]) ? [start, end] : [0, 1];
}

export function overTolerancePoints(
  points: readonly PlotPoint[],
  segments: ScopeDifferenceData['toleranceSegments'],
): PlotPoint[] {
  if (points.length < 2) return [];
  const start = points[0][0];
  const end = points[points.length - 1][0];
  const ranges = segments
    .map(([from, to]): Range => [Math.max(from, start), Math.min(to, end)])
    .filter(isRange)
    .sort((a, b) => a[0] - b[0]);
  const disjoint: Range[] = [];
  for (const [from, to] of ranges) {
    const previous = disjoint[disjoint.length - 1];
    if (previous && from <= previous[1]) previous[1] = Math.max(to, previous[1]);
    else disjoint.push([from, to]);
  }

  const highlighted: PlotPoint[] = [];
  for (const [from, to] of disjoint) {
    if (highlighted.length) highlighted.push([from, null]);
    highlighted.push([from, interpolateAt(points, from)]);
    const first = firstIndex(points.length, (index) => points[index][0], from);
    for (let i = first; i < points.length && points[i][0] < to; i++) {
      if (points[i][0] > from) highlighted.push(points[i]);
    }
    highlighted.push([to, interpolateAt(points, to)]);
  }
  return highlighted;
}
