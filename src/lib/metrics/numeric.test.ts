import { describe, expect, it } from 'vitest';
import { diffRuns, integrateTrapezoid, interpolateLinear, toleranceSegments } from '@/lib/metrics/numeric';
import { timeGrid } from '@/lib/sim/generators';

describe('integrateTrapezoid', () => {
  it('tích phân chính xác hàm tuyến tính trên lưới không đều', () => {
    const t = [3, 3.25, 5, 7];
    expect(integrateTrapezoid(t, t.map((time) => 2 * time + 1))).toBe((7 ** 2 + 7) - (3 ** 2 + 3));
    expect(integrateTrapezoid([1], [42])).toBe(0);
    expect(integrateTrapezoid([0, 1], [NaN, 1])).toBe(0);
    expect(() => integrateTrapezoid([0, 1], [1])).toThrow(RangeError);
  });
});

describe('interpolateLinear', () => {
  it('nội suy lưới không đều và báo NaN ngoài miền', () => {
    const result = interpolateLinear([2, 2.5, 4], [2, 3, 0], [4, 3, 2.25, 2, 1.5, 4.1]);
    expect(result).toEqual([0, 2, 2.5, 2, NaN, NaN]);
    expect(interpolateLinear([2], [9], [2, 2.5])).toEqual([9, NaN]);
  });
});

describe('diffRuns', () => {
  it('cho hiệu bằng 0 trên phần giao của hai lưới cùng đo một hàm tuyến tính', () => {
    const line = (t: number) => 3 * t - 2;
    const ta = [0, 0.25, 1, 1.5, 2];
    const tb = [0.3, 0.6, 1.3, 1.8];
    const result = diffRuns({ t: ta, v: ta.map(line) }, { t: tb, v: tb.map(line) });

    expect(result.t).toEqual([1, 1.5]);
    for (const value of result.d) expect(value).toBeCloseTo(0, 12);
  });

  it('giữ đúng thứ tự phép trừ và nhận biết hai Run không giao', () => {
    const a = { t: [0, 1, 2], v: [2, 4, 6] };
    expect(diffRuns(a, { t: [1, 2], v: [1, 3] })).toEqual({ t: [1, 2], d: [3, 3] });
    expect(diffRuns(a, { t: [3, 4], v: [0, 0] })).toEqual({ t: [], d: [] });
    expect(diffRuns(a, { t: [1], v: [NaN] })).toEqual({ t: [], d: [] });
  });
});

describe('toleranceSegments', () => {
  it('tìm hai đoạn vượt ngưỡng 0.5 của một chu kỳ sin', () => {
    const t = timeGrid(0, 2 * Math.PI, 0.001);
    const result = toleranceSegments(t, t.map(Math.sin), 0.5);
    const expected = [
      { t0: Math.PI / 6, t1: 5 * Math.PI / 6 },
      { t0: 7 * Math.PI / 6, t1: 11 * Math.PI / 6 },
    ];
    expect(result).toHaveLength(2);
    for (let i = 0; i < expected.length; i++) {
      expect(result[i].t0).toBeCloseTo(expected[i].t0, 5);
      expect(result[i].t1).toBeCloseTo(expected[i].t1, 5);
    }
  });

  it('tách hai phía khi sai số đi qua cả hai biên hoặc chạm đúng biên', () => {
    expect(toleranceSegments([0, 2], [1, -1], 0.5)).toEqual([{ t0: 0, t1: 0.5 }, { t0: 1.5, t1: 2 }]);
    expect(toleranceSegments([0, 1, 3], [2, 1, 2], 1)).toEqual([{ t0: 0, t1: 1 }, { t0: 1, t1: 3 }]);
    expect(toleranceSegments([0, 1, 2], [0, 1, -1], 1)).toEqual([]);
  });
});
