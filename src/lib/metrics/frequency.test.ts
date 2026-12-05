import { describe, expect, it } from 'vitest';
import { bode, gainPhaseMargins, polesZeros } from '@/lib/metrics/frequency';

describe('polesZeros', () => {
  it('tìm cực của hệ bậc hai theo nghiệm liên hợp giải tích', () => {
    const wn = 5;
    const zeta = 0.5;
    const result = polesZeros({ num: [wn ** 2], den: [1, 2 * zeta * wn, wn ** 2] });
    const imag = wn * Math.sqrt(1 - zeta ** 2);

    expect(result.stable).toBe(true);
    expect(result.zeros).toEqual([]);
    expect(result.poles).toHaveLength(2);
    for (const pole of result.poles) expect(pole.re).toBeCloseTo(-zeta * wn, 12);
    expect(result.poles[0].im).toBeCloseTo(-imag, 12);
    expect(result.poles[1].im).toBeCloseTo(imag, 12);
  });

  it('nhận biết một zero, cực ở nửa phải và cực trên trục ảo', () => {
    expect(polesZeros({ num: [1, 3], den: [1, 1, -2] })).toEqual({
      zeros: [{ re: -3, im: 0 }],
      poles: [{ re: -2, im: 0 }, { re: 1, im: 0 }],
      stable: false,
    });
    expect(polesZeros({ num: [1], den: [1, 1, 1, 1] }).stable).toBe(false);
    expect(polesZeros({ num: [1], den: [1, 0] }).stable).toBe(false);
    expect(polesZeros({ num: [4], den: [2] }).stable).toBe(true);
    expect(polesZeros({ num: [1], den: [0] })).toEqual({ poles: [], zeros: [], stable: false });
  });
});

describe('bode', () => {
  it('đo biên độ 1/(2ζ) và pha −90° ở tần số tự nhiên', () => {
    const wn = 4;
    const zeta = 0.4;
    const result = bode({ num: [wn ** 2], den: [1, 2 * zeta * wn, wn ** 2] }, wn / 10, wn * 10, 3);

    expect(result.w[1]).toBeCloseTo(wn, 12);
    expect(result.w[1] / result.w[0]).toBeCloseTo(result.w[2] / result.w[1], 12);
    expect(result.magDb[1]).toBeCloseTo(20 * Math.log10(1 / (2 * zeta)), 12);
    expect(result.phaseDeg[1]).toBeCloseTo(-90, 12);
  });

  it('mở pha của hệ bậc ba liên tục qua −180°', () => {
    const result = bode({ num: [4], den: [1, 3, 3, 1] }, 0.01, 100, 401);
    expect(result.phaseDeg.at(-1)).toBeCloseTo(-3 * Math.atan(100) * 180 / Math.PI, 9);
    for (let i = 1; i < result.w.length; i++) expect(result.phaseDeg[i]).toBeLessThan(result.phaseDeg[i - 1]);
  });

  it('bỏ điểm kỳ dị và tính biên độ rất thấp bằng log hữu hạn', () => {
    const singular = bode({ num: [1], den: [1, 0, 1] }, 0.5, 2, 3);
    expect(singular.w).toEqual([0.5, 2]);
    expect(singular.magDb).toHaveLength(2);
    expect(bode({ num: [1], den: [1, 1] }, 1e200, 1e200, 1).magDb[0]).toBeCloseTo(-4000, 9);
    expect(bode({ num: [0], den: [1, 1] }, 1, 10, 100)).toEqual({ w: [], magDb: [], phaseDeg: [] });
  });
});

describe('gainPhaseMargins', () => {
  it('tính dự trữ pha của vòng hở theo công thức giải tích', () => {
    const wn = 5;
    const zeta = 0.5;
    const data = bode({ num: [wn ** 2], den: [1, 2 * zeta * wn, 0] }, 0.001, 1000, 4001);
    const crossNormalized = Math.sqrt(Math.sqrt(1 + 4 * zeta ** 4) - 2 * zeta ** 2);
    const expected = Math.atan(2 * zeta / crossNormalized) * 180 / Math.PI;
    const result = gainPhaseMargins(data);

    expect(result.wGc).toBeCloseTo(wn * crossNormalized, 3);
    expect(result.phaseMarginDeg).toBeCloseTo(expected, 3);
    expect(result.gainMarginDb).toBeNull();
    expect(result.wPc).toBeNull();
  });

  it('nội suy trên trục log và đo dự trữ biên tại điểm cắt pha', () => {
    const synthetic = gainPhaseMargins({ w: [1, 100, 10000], magDb: [4, -4, -8], phaseDeg: [-80, -160, -200] });
    expect(synthetic.wGc).toBeCloseTo(10, 12);
    expect(synthetic.phaseMarginDeg).toBeCloseTo(60, 12);
    expect(synthetic.wPc).toBeCloseTo(1000, 10);
    expect(synthetic.gainMarginDb).toBeCloseTo(6, 12);

    const data = bode({ num: [4], den: [1, 3, 3, 1] }, 0.01, 100, 4001);
    const result = gainPhaseMargins(data);
    expect(result.wPc).toBeCloseTo(Math.sqrt(3), 4);
    expect(result.gainMarginDb).toBeCloseTo(20 * Math.log10(2), 4);
  });

  it('nhận mốc bằng ngưỡng và trả null khi thiếu dữ liệu', () => {
    expect(gainPhaseMargins({ w: [1, 2], magDb: [0, -2], phaseDeg: [-160, -180] }))
      .toEqual({ wGc: 1, wPc: 2, phaseMarginDeg: 20, gainMarginDb: 2 });
    expect(gainPhaseMargins({ w: [], magDb: [], phaseDeg: [] }))
      .toEqual({ wGc: null, wPc: null, phaseMarginDeg: null, gainMarginDb: null });
  });
});
