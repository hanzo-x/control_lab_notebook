import { describe, expect, it } from 'vitest';
import { compareMetrics } from '@/lib/metrics/compare';

describe('compareMetrics', () => {
  it('tính B−A, phần trăm theo |A| và xét hướng tốt hơn của từng chỉ số', () => {
    const result = compareMetrics(
      { rmse: 4, gain: -4, fixed: 1, fromZero: 0, onlyA: 3 },
      { rmse: 3, gain: -3, fixed: 1 + 1e-7, fromZero: 1, onlyB: 7 },
      { rmse: true, gain: false },
    );

    expect(result[0]).toEqual({ key: 'rmse', a: 4, b: 3, delta: -1, pctChange: -25, better: 'b' });
    expect(result[1]).toEqual({ key: 'gain', a: -4, b: -3, delta: 1, pctChange: 25, better: 'b' });
    expect(result[2].better).toBe('tie');
    expect(result[3]).toEqual({ key: 'fromZero', a: 0, b: 1, delta: 1, pctChange: null, better: 'a' });
    expect(result[4]).toEqual({ key: 'onlyA', a: 3, b: null, delta: null, pctChange: null, better: null });
    expect(result[5]).toEqual({ key: 'onlyB', a: null, b: 7, delta: null, pctChange: null, better: null });
  });

  it('biểu diễn chênh lệch quá lớn bằng null và vẫn tính được hướng', () => {
    const [wide, missing] = compareMetrics({ x: 1e308, y: NaN }, { x: -1e308, y: 0 }, {});
    expect(wide).toEqual({ key: 'x', a: 1e308, b: -1e308, delta: null, pctChange: -200, better: 'b' });
    expect(missing.better).toBeNull();
  });
});
