import { describe, expect, it } from 'vitest';
import { pickIndicesMinMax } from '@/lib/metrics/decimate';

describe('pickIndicesMinMax', () => {
  it('giữ các đỉnh đơn lẻ và đáy ở nhiều tín hiệu trên 100000 mẫu', () => {
    const t = Array.from({ length: 100_000 }, (_, i) => i * 0.001);
    const a = t.map(() => 0);
    const b = t.map(() => 0);
    a[40_537] = 51;
    a[40_539] = -70;
    b[40_535] = 24;
    b[99_983] = -13;

    const kept = pickIndicesMinMax(t, [a, b], 101);
    expect(kept).toHaveLength(new Set(kept).size);
    expect(kept).toEqual(kept.slice().sort((left, right) => left - right));
    expect(kept.length).toBeLessThanOrEqual(101);
    expect(kept[0]).toBe(0);
    expect(kept.at(-1)).toBe(t.length - 1);
    for (const required of [40_537, 40_539, 40_535, 99_983]) expect(kept).toContain(required);
  });

  it('giữ toàn bộ mẫu nhỏ, các điểm đều khi thiếu tín hiệu và cực trị khi ngân sách thấp', () => {
    const t = [0, 1, 2, 3, 4];
    expect(pickIndicesMinMax(t, [[0, 0, 4, 0, 0]], 5)).toEqual([0, 1, 2, 3, 4]);
    expect(pickIndicesMinMax(t, [], 3)).toEqual([0, 2, 4]);
    expect(pickIndicesMinMax(t, [[0, 0, 4, 0, 0]], 3)).toEqual([0, 2, 4]);
    expect(pickIndicesMinMax([], [[]], 0)).toEqual([]);
    expect(() => pickIndicesMinMax(t, [[0, -5, 4, 0, 0]], 3)).toThrow(RangeError);
    expect(() => pickIndicesMinMax(t, [[0, 0]], 4)).toThrow(RangeError);
  });
});
