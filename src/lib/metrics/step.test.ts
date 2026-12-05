import { describe, expect, it } from 'vitest';
import { analyzeStep } from '@/lib/metrics/step';
import { firstOrderStep, secondOrderStep, timeGrid } from '@/lib/sim/generators';

const dt = 0.001;

function checkTime(actual: number | null, expected: number): void {
  expect(actual).not.toBeNull();
  expect(Math.abs((actual ?? Infinity) - expected)).toBeLessThanOrEqual(2 * dt);
}

describe('analyzeStep', () => {
  it('đo đáp ứng bậc 1 theo công thức', () => {
    const tau = 0.37;
    const t = timeGrid(0, 7, dt);
    const result = analyzeStep(t, firstOrderStep(tau, t), 1);

    checkTime(result.riseTime, tau * Math.log(9));
    checkTime(result.settlingTime, tau * Math.log(50));
    expect(result.overshootPct).toBe(0);
    expect(result.steadyStateError).not.toBeNull();
    expect(result.steadyStateError).toBeLessThan(1e-6);
  });

  it.each([0.5, 0.8])('đo đỉnh, vọt lố và xác lập của đáp ứng bậc 2 ζ=%s', (zeta) => {
    const wn = 4;
    const t = timeGrid(0, 8, dt);
    const y = secondOrderStep(zeta, wn, t);
    const result = analyzeStep(t, y, 1);
    const beta = Math.sqrt(1 - zeta ** 2);
    const expectedOvershoot = 100 * Math.exp(-Math.PI * zeta / beta);

    expect(result.overshootPct).not.toBeNull();
    expect(Math.abs((result.overshootPct ?? Infinity) / expectedOvershoot - 1)).toBeLessThan(1e-3);
    checkTime(result.peakTime, Math.PI / (wn * beta));
    expect(result.peakValue).toBeCloseTo(1 + expectedOvershoot / 100, 5);

    let last = t.length - 1;
    while (last >= 0 && Math.abs(y[last] - 1) <= 0.02) last--;
    checkTime(result.settlingTime, t[last + 1]);
  });

  it('giữ các đại lượng chuẩn hóa khi đổi tỉ lệ, dời t hoặc dùng bước đi xuống', () => {
    const t = timeGrid(0, 6, dt);
    const y = secondOrderStep(0.5, 4, t);
    const baseline = analyzeStep(t, y, 1);
    const variations = [
      analyzeStep(t, y.map((value) => 13 * value), 13),
      analyzeStep(t.map((time) => time + 42), y, 1),
      analyzeStep(t, y.map((value) => 1 - value), 0),
    ];

    for (const result of variations) {
      expect(result.riseTime).toBeCloseTo(baseline.riseTime ?? Infinity, 10);
      expect(result.settlingTime).toBeCloseTo(baseline.settlingTime ?? Infinity, 10);
      expect(result.peakTime).toBeCloseTo(baseline.peakTime ?? Infinity, 10);
      expect(result.overshootPct).toBeCloseTo(baseline.overshootPct ?? Infinity, 10);
    }
    expect(variations[2].peakValue).toBeCloseTo(1 - (baseline.peakValue ?? Infinity), 10);
  });

  it('dùng mốc tương đối, lưới không đều và sai số theo mảng ref gốc', () => {
    const result = analyzeStep([8, 8.5, 10, 12, 13], [0, 1, 4, 3, 3], [0, 1, 2, 2, 2], {
      finalValue: 3,
      riseLow: 0.2,
      riseHigh: 0.8,
      bandFrac: 0.1,
      steadyWindowFrac: 0.6,
    });

    expect(result.finalValue).toBe(3);
    expect(result.riseTime).toBeCloseTo(0.9, 12);
    expect(result.peakTime).toBe(2);
    expect(result.peakValue).toBe(4);
    expect(result.settlingTime).toBeCloseTo(3.4, 12);
    expect(result.steadyStateError).toBeCloseTo(1 / 3, 12);
    expect([result.iae, result.ise, result.itae]).toEqual([5.5, 9, 59.5]);
  });

  it('vẫn tích phân khi biên độ bước bằng 0', () => {
    const result = analyzeStep([0, 1, 2], [5, 5, 5], [6, 4, 5]);

    expect(result.notes.map((note) => note.code)).toContain('ZERO_STEP');
    expect([result.riseTime, result.peakTime, result.peakValue, result.overshootPct]).toEqual([null, null, null, null]);
    expect([result.settlingTime, result.steadyStateError]).toEqual([null, null]);
    expect([result.iae, result.ise, result.itae]).toEqual([1.5, 1.5, 1]);
  });

  it('ghi lý do khi đáp ứng chưa tăng, chưa xác lập hoặc thiếu mẫu cuối', () => {
    const result = analyzeStep([0, 1, 2], [0, 0, 0], 1);
    const codes = result.notes.map((note) => note.code);

    expect([result.riseTime, result.settlingTime, result.steadyStateError]).toEqual([null, null, null]);
    expect(codes).toEqual(['NO_RISE', 'NOT_SETTLED', 'TOO_SHORT']);
    expect(analyzeStep([0, 1, 2], [0, 0.5, 1], 1, { bandFrac: 1 }).settlingTime).toBe(0);
  });

  it('trả dữ liệu tuần tự hóa được khi mẫu hỏng, cực ngắn hoặc phép tính tràn số', () => {
    const invalid = analyzeStep([0, 1, 2], [NaN, 0, 1], 1);
    expect(invalid.notes.map((note) => note.code)).toContain('INVALID_DATA');
    expect([invalid.peakValue, invalid.iae, invalid.ise, invalid.itae]).toEqual([null, 0, 0, 0]);
    expect(analyzeStep([0, 1, 1], [0, 0.5, 1], 1).notes[0].code).toBe('INVALID_DATA');

    const short = analyzeStep([0, 1e-200, 2e-200], [0, 0.5, 1], 1);
    expect(short.riseTime).toBeGreaterThan(0);
    const overflow = analyzeStep([0, 1, 2], [0, -Number.MAX_VALUE, 1], Number.MAX_VALUE);
    expect(overflow.notes.map((note) => note.code)).toContain('NUMERIC_OVERFLOW');
    for (const result of [invalid, short, overflow]) {
      expect(JSON.parse(JSON.stringify(result))).toEqual(result);
    }
  });

  it('báo lỗi khi mã gọi truyền sai số lượng phần tử', () => {
    expect(() => analyzeStep([0, 1, 2], [0, 1], 1)).toThrow(RangeError);
    expect(() => analyzeStep([0, 1, 2], [0, 0.5, 1], [1])).toThrow(RangeError);
  });
});
