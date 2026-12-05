import { describe, expect, it } from 'vitest';
import { analyzeSpectrum } from '@/lib/metrics/spectrum';
import { addNoise, timeGrid } from '@/lib/sim/generators';

describe('analyzeSpectrum', () => {
  it('tìm tần số 5 Hz tại tốc độ 1 kHz trong một ô FFT', () => {
    const t = timeGrid(0, 4.095, 0.001);
    const signal = t.map((time) => 20 + Math.sin(2 * Math.PI * 5 * time));
    const result = analyzeSpectrum(t, signal);

    expect(result.sampleRateHz).toBeCloseTo(1000, 8);
    expect(result.dominantFreqHz).not.toBeNull();
    expect(Math.abs((result.dominantFreqHz ?? Infinity) - 5)).toBeLessThanOrEqual(1000 / 4096);
    expect(result.highFreqEnergyRatio).toBeLessThan(1e-6);
  });

  it('nội suy lưới không đều và tập trung năng lượng trên ngưỡng đã đặt', () => {
    const t = [20];
    for (let i = 1; i <= 1998; i++) t.push(t[i - 1] + (i % 2 === 0 ? 0.0011 : 0.0009));
    const signal = t.map((time) => Math.sin(2 * Math.PI * 17 * time));
    const result = analyzeSpectrum(t, signal, { highFreqHz: 10 });

    expect(result.sampleRateHz).toBeCloseTo(1000, 6);
    expect(Math.abs((result.dominantFreqHz ?? Infinity) - 17)).toBeLessThanOrEqual(1000 / 2048);
    expect(result.highFreqEnergyRatio).toBeGreaterThan(0.98);
  });

  it('chia năng lượng nhiễu trắng theo độ rộng phần dải trên ngưỡng', () => {
    const t = timeGrid(0, 32.767, 0.001);
    const noise = addNoise(t.map(() => 0), 1, 32);
    const cutoffHz = 150;
    const result = analyzeSpectrum(t, noise, { highFreqHz: cutoffHz });
    const nyquistHz = 500;
    const expected = (nyquistHz - cutoffHz) / nyquistHz;

    expect(result.highFreqEnergyRatio).not.toBeNull();
    expect(Math.abs((result.highFreqEnergyRatio ?? Infinity) - expected)).toBeLessThan(0.04);
  });

  it('trả các chỉ số trống với mẫu thiếu, DC thuần hoặc dữ liệu không hợp lệ', () => {
    const t = timeGrid(0, 0.015, 0.001);
    const signal = t.map(() => 4);
    const short = analyzeSpectrum(t.slice(0, 15), signal.slice(0, 15));
    expect(short).toEqual({ sampleRateHz: 0, dominantFreqHz: null, highFreqEnergyRatio: null });

    const dc = analyzeSpectrum(t, signal);
    expect(dc.sampleRateHz).toBeCloseTo(1000, 10);
    expect([dc.dominantFreqHz, dc.highFreqEnergyRatio]).toEqual([null, null]);
    expect(analyzeSpectrum(t, [NaN, ...signal.slice(1)])).toEqual(short);
    expect(() => analyzeSpectrum(t, signal.slice(1))).toThrow(RangeError);
  });

  it('giữ tốc độ lấy mẫu khi lưới nội suy quá lớn để tính phổ', () => {
    const t = [...timeGrid(0, 0.014, 0.001), 1e9];
    const result = analyzeSpectrum(t, t.map(Math.sin));
    expect(result.sampleRateHz).toBeCloseTo(1000, 10);
    expect(result.dominantFreqHz).toBeNull();
    expect(result.highFreqEnergyRatio).toBeNull();
  });
});
