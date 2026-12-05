import type { MetricNote, StepMetrics, StepOptions } from '@/lib/types';
import {
  allFinite,
  errorIntegrals,
  finiteOrNull,
  lastOutside,
  linearCrossing,
  overflowNote,
  requireAligned,
  tailWindow,
  validTime,
  validWindowFraction,
} from '@/lib/metrics/shared';

function firstCrossing(t: number[], z: number[], level: number): number | null {
  if (z[0] >= level) return 0;
  for (let i = 1; i < t.length; i++) {
    if (z[i] >= level) {
      return linearCrossing(t[i - 1] - t[0], t[i] - t[0], z[i - 1], z[i], level);
    }
  }
  return null;
}

function stepOptions(opts: StepOptions) {
  const band = opts.bandFrac ?? 0.02;
  const low = opts.riseLow ?? 0.1;
  const high = opts.riseHigh ?? 0.9;
  const fraction = opts.steadyWindowFrac ?? 0.1;
  const bandValid = Number.isFinite(band) && band >= 0;
  const riseValid = low >= 0 && low < high && high <= 1;
  const windowValid = validWindowFraction(fraction);
  return {
    valid: bandValid && riseValid && windowValid,
    band: bandValid ? band : 0.02,
    low: riseValid ? low : 0.1,
    high: riseValid ? high : 0.9,
    fraction: windowValid ? fraction : 0.1,
  };
}

export function analyzeStep(t: number[], y: number[], ref: number | number[], opts: StepOptions = {}): StepMetrics {
  requireAligned(t, y);
  if (typeof ref !== 'number') requireAligned(t, ref);

  const initialValue = y[0];
  const finalValue = opts.finalValue ?? (typeof ref === 'number' ? ref : ref[ref.length - 1]);
  const notes: MetricNote[] = [];
  const metrics: StepMetrics = {
    initialValue: finiteOrNull(initialValue) ?? 0,
    finalValue: finiteOrNull(finalValue) ?? 0,
    riseTime: null,
    peakTime: null,
    peakValue: null,
    overshootPct: null,
    settlingTime: null,
    steadyStateError: null,
    iae: 0,
    ise: 0,
    itae: 0,
    notes,
  };

  const refValid = typeof ref === 'number' ? Number.isFinite(ref) : allFinite(ref);
  if (!validTime(t, 3) || !allFinite(y) || !refValid || !Number.isFinite(finalValue)) {
    notes.push({ code: 'INVALID_DATA', message: 'Cần ít nhất 3 mẫu hữu hạn với thời gian tăng ngặt.' });
    return metrics;
  }

  const absError = y.map((value, i) => Math.abs((typeof ref === 'number' ? ref : ref[i]) - value));
  const { iae, ise, itae, overflow } = errorIntegrals(t, absError);
  Object.assign(metrics, { iae, ise, itae });

  const delta = finalValue - initialValue;
  if (Math.abs(delta) < 1e-12) {
    if (overflow) notes.push(overflowNote());
    notes.push({ code: 'ZERO_STEP', message: 'Biên độ bước quá nhỏ để tính các chỉ số đáp ứng bước.' });
    return metrics;
  }

  const z = y.map((value) => (value - initialValue) / delta);
  if (!Number.isFinite(delta) || !allFinite(z)) {
    notes.push(overflowNote());
    return metrics;
  }

  const { band, low, high, fraction, valid } = stepOptions(opts);
  if (!valid) {
    notes.push({ code: 'INVALID_OPTIONS', message: 'Tùy chọn ngoài phạm vi được thay bằng giá trị mặc định.' });
  }
  const lowTime = firstCrossing(t, z, low);
  const highTime = firstCrossing(t, z, high);
  if (lowTime === null || highTime === null) {
    notes.push({ code: 'NO_RISE', message: 'Tín hiệu chưa đi qua đủ hai ngưỡng thời gian tăng.' });
  } else {
    metrics.riseTime = highTime - lowTime;
  }

  let peak = 0;
  for (let i = 1; i < z.length; i++) {
    if (z[i] > z[peak]) peak = i;
  }
  metrics.peakValue = y[peak];
  metrics.peakTime = t[peak] - t[0];
  metrics.overshootPct = finiteOrNull(Math.max(0, z[peak] - 1) * 100);

  const upper = 1 + band;
  const lower = 1 - band;
  const last = lastOutside(z, (value) => value < lower || value > upper);
  if (last === -1) {
    metrics.settlingTime = 0;
  } else if (last === t.length - 1) {
    notes.push({ code: 'NOT_SETTLED', message: 'Mẫu cuối vẫn nằm ngoài dải xác lập.' });
  } else {
    const boundary = z[last] < lower ? lower : upper;
    metrics.settlingTime = linearCrossing(t[last] - t[0], t[last + 1] - t[0], z[last], z[last + 1], boundary);
  }

  const { start } = tailWindow(t, fraction);
  const count = y.length - start;
  if (count < 3) {
    notes.push({ code: 'TOO_SHORT', message: 'Cửa sổ xác lập có ít hơn 3 mẫu.' });
  } else {
    let mean = 0;
    for (let i = start; i < y.length; i++) mean += y[i] / count;
    metrics.steadyStateError = finiteOrNull(Math.abs(finalValue - mean));
  }

  if (overflow || metrics.overshootPct === null || (count >= 3 && metrics.steadyStateError === null)) {
    notes.push(overflowNote());
  }
  return metrics;
}
