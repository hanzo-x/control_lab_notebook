import { describe, expect, it } from 'vitest';

import {
  bandwidth3dB, estimateSecondOrder, fitErrorPct, modelResponse, overshootFromZeta, stepGain, stepInstant,
  summarizeModel, unitRiseTime, zetaFromOvershoot, type SecondOrderModel,
} from '@/lib/domain/model';
import { simulateStep } from '@/lib/metrics';

const MP_HALF = 16.30335;
const RISE_HALF = 1.63757;
const RISE_CRITICAL = 3.35791;

describe('ζ và vọt lố', () => {
  it('ζ = 0,5 ứng với vọt lố 16,30 % và ngược lại', () => {
    expect(zetaFromOvershoot(MP_HALF)).toBeCloseTo(0.5, 5);
    expect(overshootFromZeta(0.5)).toBeCloseTo(MP_HALF, 3);
  });
  it('không có vọt lố khi ζ ≥ 1; vọt lố 0 % hoặc ≥ 100 % không cho ra ζ', () => {
    expect(overshootFromZeta(1)).toBe(0);
    expect(overshootFromZeta(1.5)).toBe(0);
    expect(zetaFromOvershoot(0)).toBeNull();
    expect(zetaFromOvershoot(100)).toBeNull();
    expect(zetaFromOvershoot(Number.NaN)).toBeNull();
  });
});

describe('thời gian tăng chuẩn', () => {
  it('khớp giá trị tính độc lập', () => {
    expect(unitRiseTime(0.5)).toBeCloseTo(RISE_HALF, 4);
    expect(unitRiseTime(1)).toBeCloseTo(RISE_CRITICAL, 4);
  });
});

describe('estimateSecondOrder', () => {
  it('khôi phục ζ = 0,5, ωn = 4, K = 2 từ vọt lố và thời gian tăng', () => {
    const model = estimateSecondOrder({ overshootPct: MP_HALF, riseTime: RISE_HALF / 4 }, 2)!;
    expect(model.basis).toBe('overshoot');
    expect(model.zeta).toBeCloseTo(0.5, 4);
    expect(model.omegaN).toBeCloseTo(4, 3);
    expect(model.omegaD).toBeCloseTo(4 * Math.sqrt(0.75), 3);
    expect(model.tf.num[0]).toBeCloseTo(32, 2);
    expect(model.tf.den[1]).toBeCloseTo(4, 2);
    expect(model.tf.den[2]).toBeCloseTo(16, 2);
  });

  it('gần như không vọt lố thì coi là tắt dần tới hạn (ζ = 1)', () => {
    const model = estimateSecondOrder({ overshootPct: 0.1, riseTime: RISE_CRITICAL / 3 }, 1)!;
    expect(model.basis).toBe('critical');
    expect(model.zeta).toBe(1);
    expect(model.omegaN).toBeCloseTo(3, 3);
    const noOvershoot = estimateSecondOrder({ overshootPct: null, riseTime: RISE_CRITICAL / 3 }, 1)!;
    expect(noOvershoot.zeta).toBe(1);
  });

  it('trả về null khi thiếu dữ liệu hoặc dữ liệu vô lý', () => {
    expect(estimateSecondOrder({ overshootPct: 10, riseTime: null }, 1)).toBeNull();
    expect(estimateSecondOrder({ overshootPct: 10, riseTime: 0 }, 1)).toBeNull();
    expect(estimateSecondOrder({ overshootPct: 120, riseTime: 1 }, 1)).toBeNull();
    expect(estimateSecondOrder({ overshootPct: 10, riseTime: 1 }, 0)).toBeNull();
  });
});

describe('khuếch đại và thời điểm đặt bước', () => {
  const series = { t: [0, 1, 2, 3], ref: [0, 0, 1, 1] };
  it('K = (cuối − đầu) / biên độ bước', () => {
    expect(stepGain({ series, initialValue: 0, finalValue: 0.9 })).toBeCloseTo(0.9, 12);
    expect(stepGain({ series: { t: [0, 1], ref: [2, 2] }, initialValue: 0, finalValue: 1 })).toBeCloseTo(0.5, 12);
    expect(stepGain({ series: { t: [0, 1], ref: [1, 1] }, initialValue: 0.2, finalValue: 1 })).toBeCloseTo(1, 12);
    expect(stepGain({ series: { t: [0, 1], ref: [0, 0] }, initialValue: 0, finalValue: 1 })).toBeNull();
    expect(stepGain({ series: { t: [0, 1], ref: [0, 1] }, initialValue: 0, finalValue: 0 })).toBeNull();
    expect(stepGain({ series: { t: [0, 1] }, initialValue: 0, finalValue: 1 })).toBeNull();
  });
  it('thời điểm đặt bước là lúc ref qua nửa biên độ (nội suy)', () => {
    expect(stepInstant(series)).toBeCloseTo(1.5, 12);
    expect(stepInstant({ t: [0, 1, 2], ref: [1, 1, 0] })).toBeCloseTo(1.5, 12);
    expect(stepInstant({ t: [0.5, 0.6, 0.7], ref: [1, 1, 1] })).toBe(0.5);
  });
});

describe('đáp ứng của mô hình', () => {
  const model = estimateSecondOrder({ overshootPct: MP_HALF, riseTime: RISE_HALF / 4 }, 1)!;
  const t = Array.from({ length: 301 }, (_, i) => i * 0.01);

  it('trùng với bộ tích phân số RK4 của thư viện (công thức kín so với mô phỏng)', () => {
    const closed = modelResponse(model, t, 0, 0, 1);
    const numeric = simulateStep(model.tf, t);
    expect(numeric).toHaveLength(t.length);
    for (let i = 0; i < t.length; i++) expect(closed[i]).toBeCloseTo(numeric[i], 3);
  });

  it('đứng yên ở giá trị đầu trước thời điểm đặt bước và có biên độ (cuối − đầu)', () => {
    const shifted = modelResponse(model, [0, 0.5, 1, 6], 1, 2, 5);
    expect(shifted[0]).toBe(2);
    expect(shifted[1]).toBe(2);
    expect(shifted[2]).toBe(2);
    expect(shifted[3]).toBeCloseTo(5, 3);
  });

  it('sai lệch khớp: 0 khi trùng, 10 % khi lệch 0,1 trên biên độ 1', () => {
    expect(fitErrorPct([1, 2, 3], [1, 2, 3], 1)).toBe(0);
    expect(fitErrorPct([1, 1, 1], [1.1, 1.1, 1.1], 1)).toBeCloseTo(10, 9);
    expect(fitErrorPct([], [], 1)).toBeNull();
    expect(fitErrorPct([1], [1], 0)).toBeNull();
  });
});

describe('tóm tắt mô hình', () => {
  it('ζ = 0,5, ωn = 4: cực −2 ± j3,464; ổn định; ts(2 %) = 2 s; vọt lố 16,30 %', () => {
    const model = estimateSecondOrder({ overshootPct: MP_HALF, riseTime: RISE_HALF / 4 }, 1)!;
    const summary = summarizeModel(model);
    expect(summary.stable).toBe(true);
    expect(summary.zeros).toHaveLength(0);
    expect(summary.poles).toHaveLength(2);
    for (const pole of summary.poles) {
      expect(pole.re).toBeCloseTo(-2, 2);
      expect(Math.abs(pole.im)).toBeCloseTo(2 * Math.sqrt(3), 2);
    }
    expect(summary.settlingTime2pct).toBeCloseTo(2, 2);
    expect(summary.overshootPct).toBeCloseTo(MP_HALF, 3);
    expect(summary.bode.w.length).toBeGreaterThan(100);
    expect(summary.bode.magDb[0]).toBeCloseTo(0, 1);
  });

  it('ζ = 1/√2 (Butterworth): băng thông −3 dB bằng đúng ωn', () => {
    const zeta = Math.SQRT1_2;
    const omegaN = 10;
    const model: SecondOrderModel = {
      gain: 1, zeta, omegaN, omegaD: omegaN * Math.sqrt(1 - zeta ** 2), basis: 'overshoot',
      tf: { num: [omegaN ** 2], den: [1, 2 * zeta * omegaN, omegaN ** 2] },
    };
    const summary = summarizeModel(model);
    expect(summary.bandwidthRadPerSec).not.toBeNull();
    expect(summary.bandwidthRadPerSec!).toBeCloseTo(10, 0);
  });

  it('bandwidth3dB trả về null khi biên độ không tụt 3 dB', () => {
    expect(bandwidth3dB({ w: [1, 10], magDb: [0, -1], phaseDeg: [0, -10] })).toBeNull();
    expect(bandwidth3dB({ w: [1], magDb: [0], phaseDeg: [0] })).toBeNull();
  });
});

describe('fitVerdict', () => {
  it('chia ba mức theo ngưỡng 5 % và 15 %, ngưỡng thuộc về mức cao hơn', async () => {
    const { fitVerdict } = await import('@/lib/domain/model');
    expect(fitVerdict(0)).toBe('khớp tốt');
    expect(fitVerdict(4.99)).toBe('khớp tốt');
    expect(fitVerdict(5)).toBe('khớp tạm được');
    expect(fitVerdict(14.99)).toBe('khớp tạm được');
    expect(fitVerdict(15)).toMatch(/^khớp kém/);
    expect(fitVerdict(null)).toBe('chưa đánh giá được');
  });
});

describe('analyzeStepRun', () => {
  const zeta = 0.5;
  const wn = 4;
  const gain = 2;
  const t0 = 0.995;
  const wd = wn * Math.sqrt(1 - zeta ** 2);
  const unit = (time: number) => {
    const tau = time - t0;
    return tau <= 0 ? 0 : 1 - Math.exp(-zeta * wn * tau) * (Math.cos(wd * tau) + (zeta / Math.sqrt(1 - zeta ** 2)) * Math.sin(wd * tau));
  };
  const t = Array.from({ length: 701 }, (_, i) => i * 0.01);
  const series = { t, ref: t.map((x) => (x >= 1 ? 1 : 0)), y: t.map((x) => gain * unit(x)) };
  const step = {
    initialValue: 0, finalValue: gain, riseTime: 1.63757 / wn, peakTime: null, peakValue: null, overshootPct: 16.30335,
    settlingTime: null, steadyStateError: null, iae: 0, ise: 0, itae: 0, notes: [],
  };

  it('tìm lại đúng thông số của hệ đã biết và khớp dữ liệu gần như tuyệt đối', async () => {
    const { analyzeStepRun } = await import('@/lib/domain/model');
    const result = analyzeStepRun(series, step);
    expect(result).not.toBeNull();
    expect(result!.gain).toBeCloseTo(2, 9);
    expect(result!.zeta).toBeCloseTo(0.5, 4);
    expect(result!.omegaN).toBeCloseTo(4, 3);
    expect(result!.omegaD).toBeCloseTo(3.4641, 3);
    expect(result!.basis).toBe('overshoot');
    expect(result!.fitErrorPct!).toBeLessThan(0.01);
    expect(result!.modelOvershootPct).toBeCloseTo(16.30335, 2);
    expect(result!.measuredOvershootPct).toBe(16.30335);
    expect(result!.modelSettling2pct).toBeCloseTo(2, 3);
    expect(result!.stable).toBe(true);
    expect(result!.bandwidth!).toBeGreaterThan(5.088 * 0.98);
    expect(result!.bandwidth!).toBeLessThan(5.088 * 1.02);
    for (const pole of result!.poles) {
      expect(pole.re).toBeCloseTo(-2, 3);
      expect(Math.abs(pole.im)).toBeCloseTo(3.4641, 3);
    }
    expect(result!.zeros).toEqual([]);
  });

  it('tín hiệu mong muốn không đổi (bước đặt từ t = 0, như tệp mẫu) vẫn ước lượng được', async () => {
    const { analyzeStepRun } = await import('@/lib/domain/model');
    const unitFromZero = (time: number) =>
      time <= 0 ? 0 : 1 - Math.exp(-zeta * wn * time) * (Math.cos(wd * time) + (zeta / Math.sqrt(1 - zeta ** 2)) * Math.sin(wd * time));
    const fromZero = { t, ref: t.map(() => 1), y: t.map((x) => gain * unitFromZero(x)) };
    const result = analyzeStepRun(fromZero, step);
    expect(result).not.toBeNull();
    expect(result!.gain).toBeCloseTo(2, 9);
    expect(result!.zeta).toBeCloseTo(0.5, 4);
    expect(result!.fitErrorPct!).toBeLessThan(0.01);
  });

  it('giảm số điểm vẽ xuống không quá giới hạn mà vẫn giữ mẫu đầu và mẫu cuối', async () => {
    const { analyzeStepRun } = await import('@/lib/domain/model');
    const result = analyzeStepRun(series, step, 100)!;
    const { t: tt, measured, model } = result.response;
    expect(tt.length).toBeLessThanOrEqual(101);
    expect(measured).toHaveLength(tt.length);
    expect(model).toHaveLength(tt.length);
    expect(tt[0]).toBe(0);
    expect(tt[tt.length - 1]).toBeCloseTo(7, 9);
  });

  it('không vọt lố thì coi là tắt dần tới hạn, ζ = 1', async () => {
    const { analyzeStepRun } = await import('@/lib/domain/model');
    const result = analyzeStepRun(series, { ...step, overshootPct: 0.1, riseTime: 3.35791 / wn });
    expect(result!.basis).toBe('critical');
    expect(result!.zeta).toBe(1);
    expect(result!.omegaN).toBeCloseTo(4, 3);
    expect(result!.omegaD).toBe(0);
  });

  it('trả về null khi thiếu dữ kiện thay vì đoán', async () => {
    const { analyzeStepRun } = await import('@/lib/domain/model');
    expect(analyzeStepRun({ t, ref: series.ref }, step)).toBeNull();
    expect(analyzeStepRun({ ...series, ref: t.map(() => 0) }, step)).toBeNull();
    expect(analyzeStepRun({ t: [0, 1], y: [0, 1], ref: [0, 1] }, step)).toBeNull();
    expect(analyzeStepRun(series, { ...step, riseTime: null })).toBeNull();
  });
});
