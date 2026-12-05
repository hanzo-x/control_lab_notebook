import { describe, expect, it } from 'vitest';
import { simulateStep } from '@/lib/metrics/frequency';
import { secondOrderStep, timeGrid } from '@/lib/sim/generators';

describe('simulateStep', () => {
  it.each([0.5, 1, 1.25])('khớp nghiệm bậc hai giải tích với ζ=%s', (zeta) => {
    const wn = 5;
    const t = timeGrid(0, 5, 0.001);
    const result = simulateStep({ num: [wn ** 2], den: [1, 2 * zeta * wn, wn ** 2] }, t);
    const expected = secondOrderStep(zeta, wn, t);
    expect(result).toHaveLength(t.length);
    expect(Math.max(...result.map((value, i) => Math.abs(value - expected[i])))).toBeLessThan(1e-3);
  });

  it('tự chia bước trên lưới không đều có mốc thời gian khác 0', () => {
    const t = [50, 50.001, 50.02, 50.5, 53];
    const wn = 100;
    const zeta = 0.3;
    const output = simulateStep({ num: [wn ** 2], den: [1, 2 * zeta * wn, wn ** 2] }, t);
    const expected = secondOrderStep(zeta, wn, t.map((time) => time - t[0]));
    expect(output).toHaveLength(t.length);
    for (let i = 0; i < t.length; i++) expect(Math.abs(output[i] - expected[i])).toBeLessThan(1e-3);
  });

  it('xử lý truyền thẳng, hệ không có trạng thái và có cực tại 0', () => {
    const t = [10, 10.1, 10.5, 11];
    const withDirect = simulateStep({ num: [2, 1], den: [1, 1] }, t);
    expect(withDirect[0]).toBe(2);
    for (let i = 0; i < t.length; i++) expect(withDirect[i]).toBeCloseTo(1 + Math.exp(-(t[i] - t[0])), 5);
    expect(simulateStep({ num: [6], den: [3] }, t)).toEqual([2, 2, 2, 2]);

    const integrator = simulateStep({ num: [1], den: [1, 0] }, t);
    for (let i = 0; i < t.length; i++) expect(integrator[i]).toBeCloseTo(t[i] - t[0], 12);
  });

  it('thấy đáp ứng tăng của cực dương và xử lý hàm truyền sai', () => {
    const t = [0, 0.25, 0.85, 1];
    const growing = simulateStep({ num: [1], den: [1, -1] }, t);
    for (let i = 0; i < t.length; i++) expect(growing[i]).toBeCloseTo(Math.exp(t[i]) - 1, 5);
    expect(simulateStep({ num: [1, 1, 1], den: [1, 1] }, t)).toEqual([]);
    expect(simulateStep({ num: [1], den: [0] }, t)).toEqual([]);
    expect(simulateStep({ num: [1], den: [1, 1] }, [0, 1, 1])).toEqual([]);
    expect(simulateStep({ num: [1], den: [1, 1e8] }, [0, 2])).toEqual([]);
  });
});
