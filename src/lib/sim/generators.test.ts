import { describe, expect, it } from 'vitest';
import { addNoise, expError, firstOrderStep, secondOrderStep, sineRef, timeGrid } from '@/lib/sim/generators';

describe('timeGrid', () => {
  it('tạo lưới đều, xử lý sai số làm tròn tại điểm cuối', () => {
    expect(timeGrid(0, 0.3, 0.1)).toEqual([0, 0.1, 0.2, 0.3]);
    expect(timeGrid(2, 3, 0.4)).toEqual([2, 2.4, 2.8]);
    expect(timeGrid(2, 2, 1)).toEqual([2]);
    expect(timeGrid(3, 2, 1)).toEqual([]);
    expect(timeGrid(0, 1, 0)).toEqual([]);
    expect(timeGrid(0, 1, Number.MIN_VALUE)).toEqual([]);
  });
});

describe('firstOrderStep', () => {
  it('đạt 1−1/e biên độ sau một hằng số thời gian', () => {
    const output = firstOrderStep(2, [0, 2, 20], -3);
    expect(output[0]).toBe(0);
    expect(output[1]).toBeCloseTo(-3 * (1 - 1 / Math.E), 12);
    expect(output[2]).toBeCloseTo(-3 * (1 - Math.exp(-10)), 12);
    expect(firstOrderStep(0, [0, 1])).toEqual([]);
  });
});

describe('secondOrderStep', () => {
  it('đạt đỉnh tắt dần bằng công thức lượng giác', () => {
    const zeta = 0.5;
    const wn = 4;
    const beta = Math.sqrt(1 - zeta ** 2);
    const peakTime = Math.PI / (wn * beta);
    const output = secondOrderStep(zeta, wn, [0, peakTime], 2);
    expect(output[0]).toBe(0);
    expect(output[1]).toBeCloseTo(2 * (1 + Math.exp(-Math.PI * zeta / beta)), 12);
  });

  it('dùng đúng nghiệm giới hạn tại tắt tới hạn và hai cực thực khi quá tắt', () => {
    const t = [0, 0.25, 1, 4];
    const critical = secondOrderStep(1, 2, t);
    const overdamped = secondOrderStep(1.25, 2, t);
    const nearCritical = secondOrderStep(1 + 1e-10, 2, t);

    for (let i = 0; i < t.length; i++) {
      expect(critical[i]).toBeCloseTo(1 - (1 + 2 * t[i]) * Math.exp(-2 * t[i]), 12);
      expect(overdamped[i]).toBeCloseTo(1 - (4 * Math.exp(-t[i]) - Math.exp(-4 * t[i])) / 3, 12);
      expect(nearCritical[i]).toBeCloseTo(critical[i], 8);
    }
    expect(secondOrderStep(0.5, 0, t)).toEqual([]);
  });
});

describe('expError', () => {
  it('giữ dấu và giảm còn một nửa sau thời gian ln(2)/λ', () => {
    const result = expError(-4, 2, [0, Math.log(2) / 2, Math.log(2)]);
    expect(result).toEqual([-4, -2, -1]);
    expect(expError(1, 2, [0, Infinity])).toEqual([]);
  });
});

describe('sineRef', () => {
  it('đi qua góc nhỏ nhất, đường giữa và góc lớn nhất của quỹ đạo khớp', () => {
    const output = sineRef(1.87, 0.3, 2, [0, 0.5, 1, 1.5, 2]);
    [1.57, 1.87, 2.17, 1.87, 1.57].forEach((value, i) => expect(output[i]).toBeCloseTo(value, 12));
    expect(sineRef(1.87, 0.3, 0, [0])).toEqual([]);
  });
});

describe('addNoise', () => {
  it('lặp lại cùng seed và có trung bình, độ lệch chuẩn như phân bố Gauss', () => {
    const n = 20_000;
    const input = Array.from({ length: n }, () => 0);
    const output = addNoise(input, 2, 42);
    const mean = output.reduce((sum, value) => sum + value, 0) / n;
    const variance = output.reduce((sum, value) => sum + (value - mean) ** 2, 0) / n;

    expect(output).toEqual(addNoise(input, 2, 42));
    expect(output[0]).not.toBe(addNoise(input, 2, 43)[0]);
    expect(Math.abs(mean)).toBeLessThan(0.06);
    expect(Math.abs(variance - 4)).toBeLessThan(0.16);
    expect(input.every((value) => value === 0)).toBe(true);
    expect(addNoise([1, 2], 0, 42)).toEqual([1, 2]);
    expect(addNoise([1, 2], -1, 42)).toEqual([]);
  });
});
