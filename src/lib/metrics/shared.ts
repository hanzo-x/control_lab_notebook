import type { MetricNote } from '@/lib/types';

export function requireAligned(t: number[], ...signals: number[][]): void {
  if (signals.some((signal) => signal.length !== t.length)) {
    throw new RangeError('Mảng thời gian và tín hiệu phải cùng độ dài.');
  }
}

export function allFinite(values: number[]): boolean {
  for (const value of values) {
    if (!Number.isFinite(value)) return false;
  }
  return true;
}

export function validTime(t: number[], minLength = 2): boolean {
  if (t.length < minLength || !allFinite(t)) return false;
  if (!Number.isFinite(t[t.length - 1] - t[0])) return false;
  for (let i = 1; i < t.length; i++) {
    if (t[i] <= t[i - 1]) return false;
  }
  return true;
}

export function finiteOrNull(value: number): number | null {
  return Number.isFinite(value) ? value : null;
}

export function linearCrossing(t0: number, t1: number, v0: number, v1: number, level: number): number {
  if (level === v0) return t0;
  if (level === v1) return t1;
  const span = v1 - v0;
  const fraction = Number.isFinite(span)
    ? (level - v0) / span
    : (level / 2 - v0 / 2) / (v1 / 2 - v0 / 2);
  return t0 + (t1 - t0) * fraction;
}

export function trapezoidOrNull(t: number[], f: number[], start = 0): number | null {
  let area = 0;
  for (let i = start + 1; i < t.length; i++) {
    const height = f[i] === f[i - 1] ? f[i] : f[i - 1] / 2 + f[i] / 2;
    area += height * (t[i] - t[i - 1]);
  }
  return finiteOrNull(area);
}

export function errorIntegrals(t: number[], absError: number[]) {
  const squared = absError.map((value) => value * value);
  const iae = trapezoidOrNull(t, absError);
  const ise = trapezoidOrNull(t, squared);
  const itae = trapezoidOrNull(t, absError.map((value, i) => t[i] * value));
  return {
    iae: iae ?? 0,
    ise: ise ?? 0,
    itae: itae ?? 0,
    squared,
    squaredIntegral: ise,
    overflow: iae === null || ise === null || itae === null,
  };
}

export function overflowNote(): MetricNote {
  return { code: 'NUMERIC_OVERFLOW', message: 'Một số phép tính vượt phạm vi biểu diễn số.' };
}

export function lastOutside(values: number[], outside: (value: number) => boolean): number {
  for (let i = values.length - 1; i >= 0; i--) {
    if (outside(values[i])) return i;
  }
  return -1;
}

export function tailWindow(t: number[], fraction: number) {
  const end = t[t.length - 1];
  const duration = (end - t[0]) * fraction;
  let start = t.length - 1;
  while (start > 0 && end - t[start - 1] <= duration) start--;
  return { start, duration };
}

export function validWindowFraction(fraction: number): boolean {
  return fraction > 0 && fraction <= 1;
}
