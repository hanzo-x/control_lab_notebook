import type { Range, ViewState } from '@/components/scope/types';

export function isRange(value: Range | null | undefined): value is Range {
  return !!value && Number.isFinite(value[0]) && Number.isFinite(value[1]) &&
    Number.isFinite(value[1] - value[0]) && value[1] > value[0];
}

export function sameRange(a: Range, b: Range): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

export function clampValue(value: number, [low, high]: Range): number {
  return Math.min(high, Math.max(low, value));
}

export function clampRange(value: Range | null | undefined, extent: Range): Range {
  if (!isRange(value) || !isRange(extent)) return extent;
  const width = Math.min(value[1] - value[0], extent[1] - extent[0]);
  const start = clampValue(value[0], [extent[0], Math.max(extent[0], extent[1] - width)]);
  const result: Range = [start, Math.min(extent[1], start + width)];
  return isRange(result) ? result : extent;
}

export function zoomX(
  state: ViewState,
  extent: Range,
  scale: number,
  anchor?: number,
): ViewState {
  if (!isRange(extent) || !Number.isFinite(scale) || scale <= 0 || scale === 1) return state;
  const current = clampRange(state.xRange, extent);
  const span = current[1] - current[0];
  const fullSpan = extent[1] - extent[0];
  const pivot = clampValue(anchor !== undefined && Number.isFinite(anchor)
    ? anchor : current[0] + span / 2, current);
  const width = Math.min(fullSpan, Math.max(fullSpan / 1000, span * scale));
  const left = pivot - width * ((pivot - current[0]) / span);
  const next = clampRange([left, left + width], extent);
  return sameRange(current, next) ? state : { ...state, xRange: next };
}

export function panX(state: ViewState, extent: Range, delta: number): ViewState {
  if (!isRange(extent) || !Number.isFinite(delta) || delta === 0) return state;
  const [start, end] = clampRange(state.xRange, extent);
  const next = clampValue(start + delta, [extent[0], Math.max(extent[0], extent[1] - (end - start))]);
  const result = clampRange([next, next + (end - start)], extent);
  return sameRange([start, end], result) ? state : { ...state, xRange: result };
}

export function resetView(): ViewState {
  return { xRange: null, yRanges: {}, cursors: null };
}

export function setCursors(state: ViewState, extent: Range, cursors: Range | null): ViewState {
  if (!cursors) return { ...state, cursors: null };
  if (!isRange(extent) || !cursors.every(Number.isFinite)) return state;
  return { ...state, cursors: [clampValue(cursors[0], extent), clampValue(cursors[1], extent)] };
}
