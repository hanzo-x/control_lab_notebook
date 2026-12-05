import { describe, expect, it } from 'vitest';

import { computeDifference, defaultTolerance, differenceSignal } from '@/lib/domain/difference';
import type { Series } from '@/lib/types';

const grid = (n: number, dt = 0.1, t0 = 0) => Array.from({ length: n }, (_, i) => t0 + i * dt);

describe('computeDifference', () => {
  it('tính hiệu A − B và đoạn vượt dung sai', () => {
    const t = grid(11);
    const a: Series = { t, y: t.map(() => 1) };
    const b: Series = { t, y: t.map((x) => (x < 0.5 ? 1 : 0.8)) };
    const r = computeDifference('STEP', a, b, 0.05);
    expect(r.reason).toBeNull();
    expect(r.signal).toBe('y');
    expect(r.data!.values[0]).toBeCloseTo(0, 12);
    expect(r.data!.values.at(-1)).toBeCloseTo(0.2, 12);
    expect(r.data!.toleranceSegments.length).toBe(1);
    expect(r.data!.toleranceSegments[0][1]).toBeCloseTo(1, 9);
  });

  it('hai Run lệch lưới thời gian được nội suy trên khoảng chung', () => {
    const a: Series = { t: grid(11, 0.1), e: grid(11, 0.1).map(() => 0.3) };
    const b: Series = { t: grid(7, 0.2, 0.3), e: grid(7, 0.2, 0.3).map(() => 0.1) };
    const r = computeDifference('TRACKING', a, b, 0.05);
    expect(r.data!.t[0]).toBeCloseTo(0.3, 12);
    expect(r.data!.t.at(-1)).toBeCloseTo(1, 12);
    expect(r.data!.values.every((v) => Math.abs((v ?? 0) - 0.2) < 1e-9)).toBe(true);
  });

  it('không có khoảng thời gian chung hoặc thiếu tín hiệu thì báo lý do', () => {
    const a: Series = { t: grid(5), y: [1, 1, 1, 1, 1] };
    const far: Series = { t: grid(5, 0.1, 10), y: [1, 1, 1, 1, 1] };
    expect(computeDifference('STEP', a, far, 0.1).reason).toBe('no-overlap');
    expect(computeDifference('STEP', a, { t: grid(5) }, 0.1).reason).toBe('no-signal');
    expect(computeDifference('TRACKING', a, a, 0.1).reason).toBe('no-signal');
  });
});

describe('defaultTolerance / differenceSignal', () => {
  it('dung sai 2% giá trị tham chiếu, có sàn', () => {
    expect(defaultTolerance('STEP', { finalValue: 10 })).toBeCloseTo(0.2, 12);
    expect(defaultTolerance('STEP', null)).toBe(0.02);
    expect(defaultTolerance('TRACKING', { initialError: 0.5 })).toBeCloseTo(0.01, 12);
    expect(defaultTolerance('TRACKING', { initialError: 0 })).toBe(0.001);
  });
  it('STEP so y, TRACKING so e', () => {
    expect(differenceSignal('STEP')).toBe('y');
    expect(differenceSignal('TRACKING')).toBe('e');
  });
});
