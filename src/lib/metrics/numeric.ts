import { allFinite, linearCrossing, requireAligned, trapezoidOrNull, validTime } from '@/lib/metrics/shared';

export function integrateTrapezoid(t: number[], f: number[]): number {
  requireAligned(t, f);
  if (!validTime(t) || !allFinite(f)) return 0;
  return trapezoidOrNull(t, f) ?? 0;
}

export function interpolateLinear(t: number[], v: number[], tNew: number[]): number[] {
  requireAligned(t, v);
  if (!validTime(t, 1) || !allFinite(v)) return tNew.map(() => NaN);

  return tNew.map((time) => {
    if (!Number.isFinite(time) || time < t[0] || time > t[t.length - 1]) return NaN;

    let left = 0;
    let right = t.length - 1;
    while (right - left > 1) {
      const mid = Math.floor((left + right) / 2);
      if (t[mid] <= time) left = mid;
      else right = mid;
    }
    if (time === t[left]) return v[left];
    if (time === t[right]) return v[right];
    const fraction = (time - t[left]) / (t[right] - t[left]);
    return v[left] * (1 - fraction) + v[right] * fraction;
  });
}

export function diffRuns(
  a: { t: number[]; v: number[] },
  b: { t: number[]; v: number[] },
): { t: number[]; d: number[] } {
  requireAligned(a.t, a.v);
  requireAligned(b.t, b.v);
  if (!validTime(a.t, 1) || !validTime(b.t, 1) || !allFinite(a.v) || !allFinite(b.v)) {
    return { t: [], d: [] };
  }

  const lower = Math.max(a.t[0], b.t[0]);
  const upper = Math.min(a.t[a.t.length - 1], b.t[b.t.length - 1]);
  const t: number[] = [];
  const values: number[] = [];
  for (let i = 0; i < a.t.length; i++) {
    if (a.t[i] > upper) break;
    if (a.t[i] >= lower) {
      t.push(a.t[i]);
      values.push(a.v[i]);
    }
  }

  const interpolated = interpolateLinear(b.t, b.v, t);
  const d = values.map((value, i) => value - interpolated[i]);
  return allFinite(d) ? { t, d } : { t: [], d: [] };
}

function outsideSide(value: number, tol: number): number {
  if (value > tol) return 1;
  if (value < -tol) return -1;
  return 0;
}

export function toleranceSegments(t: number[], d: number[], tol: number): Array<{ t0: number; t1: number }> {
  requireAligned(t, d);
  if (!validTime(t, 1) || !allFinite(d) || !Number.isFinite(tol) || tol < 0) return [];

  const segments: Array<{ t0: number; t1: number }> = [];
  let side = outsideSide(d[0], tol);
  let start = t[0];
  for (let i = 1; i < t.length; i++) {
    const nextSide = outsideSide(d[i], tol);
    if (side === nextSide) continue;
    if (side !== 0) {
      const end = linearCrossing(t[i - 1], t[i], d[i - 1], d[i], side * tol);
      segments.push({ t0: start, t1: end });
    }
    if (nextSide !== 0) {
      start = linearCrossing(t[i - 1], t[i], d[i - 1], d[i], nextSide * tol);
    }
    side = nextSide;
  }
  if (side !== 0) segments.push({ t0: start, t1: t[t.length - 1] });
  return segments;
}
