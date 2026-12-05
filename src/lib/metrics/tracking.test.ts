import { describe, expect, it } from 'vitest';
import { analyzeTracking } from '@/lib/metrics/tracking';
import { expError, timeGrid } from '@/lib/sim/generators';

function checkRelative(actual: number | null, expected: number): void {
  expect(actual).not.toBeNull();
  expect(Math.abs((actual ?? Infinity) / expected - 1)).toBeLessThan(1e-3);
}

describe('analyzeTracking', () => {
  it('đo hội tụ và các tích phân của sai số mũ bằng công thức giải tích', () => {
    const dt = 0.001;
    const duration = 6;
    const lambda = 5;
    const e0 = -0.5;
    const t = timeGrid(0, duration, dt);
    const ref = expError(e0, lambda, t);
    const result = analyzeTracking(t, ref, t.map(() => 0));

    const expectedIse = e0 ** 2 * (1 - Math.exp(-2 * lambda * duration)) / (2 * lambda);
    checkRelative(result.iae, Math.abs(e0) * (1 - Math.exp(-lambda * duration)) / lambda);
    checkRelative(result.ise, expectedIse);
    checkRelative(result.rmse, Math.sqrt(expectedIse / duration));
    checkRelative(result.itae, Math.abs(e0) * (1 - (1 + lambda * duration) * Math.exp(-lambda * duration)) / lambda ** 2);
    const expectedTime = Math.log(50) / lambda;
    expect(result.convergenceTime).not.toBeNull();
    expect(Math.abs((result.convergenceTime ?? Infinity) - expectedTime)).toBeLessThanOrEqual(2 * dt);
    expect(result.initialError).toBe(e0);
    expect(result.maxAbsError).toBe(Math.abs(e0));
    const firstSettledSample = Math.ceil(expectedTime / dt) * dt;
    checkRelative(result.maxAbsErrorAfterConvergence, Math.abs(e0) * Math.exp(-lambda * firstSettledSample));
    const tailDuration = 0.2 * duration;
    const tailIse = e0 ** 2 * (Math.exp(-2 * lambda * (duration - tailDuration)) - Math.exp(-2 * lambda * duration)) / (2 * lambda);
    checkRelative(result.steadyStateRmse, Math.sqrt(tailIse / tailDuration));
  });

  it('cho RMSE bằng độ lớn sai số hằng trên lưới không đều', () => {
    const result = analyzeTracking([0, 0.2, 0.8, 3], [0, 0, 0, 0], [2, 2, 2, 2]);
    expect(result.initialError).toBe(-2);
    expect(result.rmse).toBeCloseTo(2, 12);
    expect(result.maxAbsError).toBe(2);
    expect(result.iae).toBeCloseTo(6, 12);
    expect(result.ise).toBeCloseTo(12, 12);
    expect(result.itae).toBeCloseTo(9, 12);
    expect(result.convergenceTime).toBeNull();
    expect(result.maxAbsErrorAfterConvergence).toBeNull();
    expect(result.notes.map((note) => note.code)).toEqual(['NOT_CONVERGED', 'TOO_SHORT']);
  });

  it('lấy lần cuối vào dải và nội suy cửa sổ xác lập ở giữa hai mẫu', () => {
    const crossing = analyzeTracking([15, 16, 17, 19, 20], [-2, -0.5, 2, 0.5, 0.75], [0, 0, 0, 0, 0], {
      thresholdAbs: 1,
    });
    expect(crossing.convergenceTime).toBeCloseTo(2 + 4 / 3, 12);
    expect(crossing.maxAbsErrorAfterConvergence).toBe(0.75);

    const tail = analyzeTracking([0, 1, 2, 3, 4], [0, 1, 2, 3, 4], [0, 0, 0, 0, 0], {
      steadyWindowFrac: 0.625,
    });
    expect(tail.steadyStateRmse).toBeCloseTo(Math.sqrt(8.25), 12);
  });

  it('phân biệt ngưỡng mặc định bằng 0 với ngưỡng dương đặt rõ', () => {
    const t = [0, 1, 2];
    const y = [0, 0.125, 0.25];
    const ref = [0, 0, 0];
    const unspecified = analyzeTracking(t, ref, y);
    expect(unspecified.convergenceTime).toBeNull();
    expect(unspecified.notes.map((note) => note.code)).toContain('ZERO_INITIAL_ERROR');

    const converged = analyzeTracking(t, ref, y, { thresholdAbs: 0.25 });
    expect(converged.convergenceTime).toBe(0);
    expect(converged.maxAbsErrorAfterConvergence).toBe(0.25);
  });

  it('trả kết quả an toàn cho dữ liệu hỏng, ba mẫu và thời gian rất ngắn', () => {
    const invalid = analyzeTracking([0, 1, 2], [0, 1, 1], [0, Infinity, 0]);
    expect(invalid.notes[0].code).toBe('INVALID_DATA');
    expect([invalid.convergenceTime, invalid.steadyStateRmse, invalid.rmse]).toEqual([null, null, 0]);

    const short = analyzeTracking([0, 1e-200, 2e-200], [1, 1, 1], [0, 0, 0], { steadyWindowFrac: 1 });
    expect(short.rmse).toBeCloseTo(1, 12);
    expect(short.steadyStateRmse).toBeCloseTo(1, 12);
    const overflow = analyzeTracking([0, 1, 2], [1e200, 1e200, 1e200], [0, 0, 0]);
    expect(overflow.notes.map((note) => note.code)).toContain('NUMERIC_OVERFLOW');
    for (const result of [invalid, short, overflow]) {
      expect(JSON.parse(JSON.stringify(result))).toEqual(result);
    }
  });

  it('báo lỗi khi các mảng lệch số lượng mẫu', () => {
    expect(() => analyzeTracking([0, 1, 2], [1, 1, 1], [0, 0])).toThrow(RangeError);
  });
});
