import type { SpectrumMetrics } from '@/lib/types';
import { fftReal } from '@/lib/metrics/fft';
import { interpolateLinear } from '@/lib/metrics/numeric';
import { allFinite, requireAligned, validTime } from '@/lib/metrics/shared';
import { timeGrid } from '@/lib/sim/generators';

const MIN_SAMPLES = 16;
const MAX_FFT_LENGTH = 2 ** 20;

function medianInterval(t: number[]): number {
  const intervals = t.slice(1).map((time, i) => time - t[i]).sort((a, b) => a - b);
  const middle = Math.floor(intervals.length / 2);
  if (intervals.length % 2 === 1) return intervals[middle];
  const low = intervals[middle - 1];
  return low + (intervals[middle] - low) / 2;
}

function windowed(values: number[]): number[] {
  let scale = 0;
  for (const value of values) scale = Math.max(scale, Math.abs(value));
  const normalized = values.map((value) => value / scale);
  const mean = normalized.reduce((sum, value) => sum + value, 0) / normalized.length;
  return normalized.map((value, i) => {
    const hann = (1 - Math.cos(2 * Math.PI * i / (normalized.length - 1))) / 2;
    return (value - mean) * hann;
  });
}

export function analyzeSpectrum(t: number[], u: number[], opts?: { highFreqHz?: number }): SpectrumMetrics {
  requireAligned(t, u);
  const blank: SpectrumMetrics = { sampleRateHz: 0, dominantFreqHz: null, highFreqEnergyRatio: null };
  if (!validTime(t, MIN_SAMPLES) || !allFinite(u)) return blank;

  const interval = medianInterval(t);
  const sampleRateHz = 1 / interval;
  if (!Number.isFinite(sampleRateHz)) return blank;

  const relative = t.map((time) => time - t[0]);
  const duration = relative[relative.length - 1];
  const noPeak = { ...blank, sampleRateHz };
  if (duration / interval >= MAX_FFT_LENGTH) return noPeak;

  const grid = timeGrid(0, duration, interval);
  if (grid.length < 2 || grid.length > MAX_FFT_LENGTH) return noPeak;

  const uniform = interpolateLinear(relative, u, grid);
  if (!allFinite(uniform) || uniform.every((value) => value === uniform[0])) return noPeak;

  const window = windowed(uniform);
  const fftLength = 2 ** Math.ceil(Math.log2(grid.length));
  const padded = Array.from({ length: fftLength }, (_, i) => window[i] ?? 0);
  const { re, im } = fftReal(padded);

  const requested = opts?.highFreqHz;
  const cutoff = requested !== undefined && Number.isFinite(requested) && requested >= 0
    ? requested : sampleRateHz / 8;
  let peakBin = 0;
  let peakPower = 0;
  let high = 0;
  let total = 0;
  for (let bin = 1; bin <= fftLength / 2; bin++) {
    const power = re[bin] ** 2 + im[bin] ** 2;
    if (power > peakPower) {
      peakPower = power;
      peakBin = bin;
    }
    const oneSidedPower = bin === fftLength / 2 ? power : 2 * power;
    total += oneSidedPower;
    if (bin / fftLength * sampleRateHz > cutoff) high += oneSidedPower;
  }
  if (total === 0) return noPeak;
  return {
    sampleRateHz,
    dominantFreqHz: peakBin / fftLength * sampleRateHz,
    highFreqEnergyRatio: high / total,
  };
}
