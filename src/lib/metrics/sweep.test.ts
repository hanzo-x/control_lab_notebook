import { describe, expect, it } from 'vitest';
import type { SweepParam } from '@/lib/types';
import { planSweep } from '@/lib/metrics/sweep';

const params: SweepParam[] = [
  { name: 'kp', min: 1, max: 4, steps: 4 },
  { name: 'ki', min: 0.01, max: 1, steps: 3, scale: 'log' },
  { name: 'kd', min: 0, max: 0.5, steps: 2 },
];

describe('planSweep', () => {
  it('tạo đúng 24 tổ hợp và cách đều theo tỉ số trên trục log', () => {
    const { combos, total, truncated } = planSweep(params);
    expect(total).toBe(4 * 3 * 2);
    expect(combos).toHaveLength(total);
    expect(truncated).toBe(false);
    expect(combos[0]).toEqual({ kp: 1, ki: 0.01, kd: 0 });
    expect(combos.at(-1)).toEqual({ kp: 4, ki: 1, kd: 0.5 });
    expect(combos[2].ki / combos[0].ki).toBeCloseTo(10, 12);
    expect(combos[4].ki / combos[2].ki).toBeCloseTo(10, 12);
    expect(new Set(combos.map((combo) => JSON.stringify(combo))).size).toBe(24);
  });

  it('giữ tổng số tổ hợp khi vượt giới hạn và loại trục log không hợp lệ', () => {
    expect(planSweep(params, 23)).toEqual({ combos: [], total: 24, truncated: true });
    expect(planSweep([{ name: 'x', min: 0, max: 2, steps: 3, scale: 'log' }]))
      .toEqual({ combos: [], total: 0, truncated: false });
    expect(planSweep([{ name: 'x', min: 2, max: 5, steps: 1 }]))
      .toEqual({ combos: [{ x: 2 }], total: 1, truncated: false });
    expect(planSweep([])).toEqual({ combos: [{}], total: 1, truncated: false });
  });
});
