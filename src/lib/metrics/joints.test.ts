import { describe, expect, it } from 'vitest';
import { analyzeJoints } from '@/lib/metrics/joints';
import { expError, timeGrid } from '@/lib/sim/generators';

describe('analyzeJoints', () => {
  it('tìm khớp có λ nhỏ nhất và RMSE chung theo công thức của sáu khớp', () => {
    const duration = 6;
    const t = timeGrid(0, duration, 0.001);
    const rates = [2, 3, 1, 5, 6, 4];
    const e0 = -0.5;
    const joints = rates.map((lambda, i) => ({
      name: `Khớp ${i + 1}`,
      series: { t, ref: expError(e0, lambda, t), y: t.map(() => 0) },
    }));
    const result = analyzeJoints(joints, { thresholdAbs: 0.01 });
    const meanSquares = rates.map((lambda) => e0 ** 2 * (1 - Math.exp(-2 * lambda * duration)) / (2 * lambda * duration));
    const overall = Math.sqrt(meanSquares.reduce((sum, value) => sum + value, 0) / rates.length);

    expect(result.worstJointByRmse).toBe('Khớp 3');
    expect(result.perJoint.map(({ name }) => name)).toEqual(joints.map(({ name }) => name));
    for (let i = 0; i < rates.length; i++) {
      expect(Math.abs(result.perJoint[i].metrics.rmse / Math.sqrt(meanSquares[i]) - 1)).toBeLessThan(1e-3);
    }
    expect(Math.abs((result.rmseOverall ?? Infinity) / overall - 1)).toBeLessThan(1e-3);
  });

  it('loại khớp thiếu tín hiệu hoặc có dữ liệu hỏng', () => {
    const t = [0, 1, 2];
    expect(analyzeJoints([
      { name: 'Thiếu ref', series: { t, y: [0, 0, 0] } },
      { name: 'Dữ liệu hỏng', series: { t, ref: [0, 1, 1], y: [0, NaN, 0] } },
    ])).toEqual({ perJoint: [], worstJointByRmse: null, rmseOverall: null });
  });
});
