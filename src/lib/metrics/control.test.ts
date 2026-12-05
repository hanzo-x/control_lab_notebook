import { describe, expect, it } from 'vitest';
import { analyzeControl } from '@/lib/metrics/control';
import { timeGrid } from '@/lib/sim/generators';

describe('analyzeControl', () => {
  it('đo độ biến thiên và năng lượng của sin trên số nguyên chu kỳ', () => {
    const a = 2.5;
    const cycles = 3;
    const period = 0.8;
    const duration = cycles * period;
    const t = timeGrid(0, duration, 0.001);
    const result = analyzeControl(t, t.map((time) => a * Math.sin(2 * Math.PI * time / period)));
    const variation = 4 * a * cycles;
    const energy = a ** 2 * duration / 2;

    expect(Math.abs(result.totalVariation / variation - 1)).toBeLessThan(1e-3);
    expect(Math.abs(result.chatteringIndex / (variation / duration) - 1)).toBeLessThan(1e-3);
    expect(Math.abs(result.energy / energy - 1)).toBeLessThan(1e-3);
    expect(result.saturationPct).toBeNull();
  });

  it('đếm cả bão hòa dương và âm theo số mẫu trên lưới không đều', () => {
    const result = analyzeControl([5, 5.5, 8, 9], [-1, -0.998, 0.999, 1], { uMax: 1 });
    expect(result.saturationPct).toBe(75);
    expect(result.totalVariation).toBeCloseTo(2, 12);
    expect(result.chatteringIndex).toBeCloseTo(0.5, 12);
    expect(result.energy).toBeCloseTo(
      (1 + 0.998 ** 2) * 0.5 / 2 + (0.998 ** 2 + 0.999 ** 2) * 2.5 / 2 + (0.999 ** 2 + 1) / 2,
      12,
    );
  });

  it('giữ kết quả hữu hạn khi mẫu hỏng, khoảng ngắn hoặc tràn số', () => {
    const invalid = analyzeControl([0, 1, 2], [0, NaN, 1]);
    expect(invalid).toEqual({ totalVariation: 0, chatteringIndex: 0, energy: 0, saturationPct: null });
    const short = analyzeControl([0, 1e-200, 2e-200], [3, 3, 3]);
    expect(short.totalVariation).toBe(0);
    expect(short.energy).toBeCloseTo(18e-200, 212);
    const overflow = analyzeControl([0, 1, 2], [-Number.MAX_VALUE, Number.MAX_VALUE, 0]);
    expect(JSON.parse(JSON.stringify(overflow))).toEqual(overflow);
    expect(() => analyzeControl([0, 1, 2], [0, 1])).toThrow(RangeError);
  });
});
