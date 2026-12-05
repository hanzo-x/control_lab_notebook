import type { MetricNote, TrackingMetrics, TrackingOptions } from '@/lib/types';
import {
  allFinite,
  errorIntegrals,
  finiteOrNull,
  lastOutside,
  linearCrossing,
  overflowNote,
  requireAligned,
  tailWindow,
  trapezoidOrNull,
  validTime,
  validWindowFraction,
} from '@/lib/metrics/shared';

function rms(integral: number | null, duration: number): number | null {
  if (integral === null || duration <= 0) return null;
  return finiteOrNull(Math.sqrt(integral) / Math.sqrt(duration));
}

function trackingOptions(opts: TrackingOptions, initialError: number) {
  const defaultThreshold = 0.02 * Math.abs(initialError);
  const threshold = opts.thresholdAbs ?? defaultThreshold;
  const fraction = opts.steadyWindowFrac ?? 0.2;
  const thresholdValid = Number.isFinite(threshold);
  const fractionValid = validWindowFraction(fraction);
  return {
    valid: thresholdValid && fractionValid,
    threshold: thresholdValid ? threshold : defaultThreshold,
    fraction: fractionValid ? fraction : 0.2,
  };
}

export function analyzeTracking(
  t: number[], ref: number[], y: number[], opts: TrackingOptions = {},
): TrackingMetrics {
  requireAligned(t, ref, y);
  const notes: MetricNote[] = [];
  const metrics: TrackingMetrics = {
    initialError: 0,
    maxAbsError: 0,
    maxAbsErrorAfterConvergence: null,
    rmse: 0,
    iae: 0,
    ise: 0,
    itae: 0,
    convergenceTime: null,
    steadyStateRmse: null,
    notes,
  };

  if (!validTime(t, 3) || !allFinite(ref) || !allFinite(y)) {
    notes.push({ code: 'INVALID_DATA', message: 'Cần ít nhất 3 mẫu hữu hạn với thời gian tăng ngặt.' });
    return metrics;
  }

  const errors = ref.map((value, i) => value - y[i]);
  if (!allFinite(errors)) {
    notes.push(overflowNote());
    return metrics;
  }

  metrics.initialError = errors[0];
  const absError = errors.map(Math.abs);
  for (const value of absError) metrics.maxAbsError = Math.max(metrics.maxAbsError, value);

  const { iae, ise, itae, squared, squaredIntegral, overflow } = errorIntegrals(t, absError);
  const rmse = rms(squaredIntegral, t[t.length - 1] - t[0]);
  Object.assign(metrics, { iae, ise, itae, rmse: rmse ?? 0 });

  const { threshold, fraction, valid } = trackingOptions(opts, metrics.initialError);
  if (!valid) {
    notes.push({ code: 'INVALID_OPTIONS', message: 'Tùy chọn ngoài phạm vi được thay bằng giá trị mặc định.' });
  }
  if (threshold <= 0) {
    notes.push({ code: 'ZERO_INITIAL_ERROR', message: 'Cần đặt ngưỡng hội tụ dương để tính thời gian hội tụ.' });
  } else {
    const last = lastOutside(absError, (value) => value > threshold);
    if (last === t.length - 1) {
      notes.push({ code: 'NOT_CONVERGED', message: 'Mẫu cuối vẫn vượt ngưỡng hội tụ.' });
    } else {
      metrics.convergenceTime = last < 0
        ? 0
        : linearCrossing(t[last] - t[0], t[last + 1] - t[0], absError[last], absError[last + 1], threshold);
      let maximum = 0;
      for (let i = last + 1; i < absError.length; i++) maximum = Math.max(maximum, absError[i]);
      metrics.maxAbsErrorAfterConvergence = maximum;
    }
  }

  const { start, duration } = tailWindow(t, fraction);
  const count = t.length - start;
  if (count < 3) {
    notes.push({ code: 'TOO_SHORT', message: 'Cửa sổ xác lập có ít hơn 3 mẫu.' });
  } else {
    let integral = trapezoidOrNull(t, squared, start);
    const end = t[t.length - 1];
    const gap = Math.max(0, duration - (end - t[start]));
    if (integral !== null && start > 0 && gap > 0) {
      const weight = Math.min(1, gap / (t[start] - t[start - 1]));
      const boundary = squared[start] * (1 - weight) + squared[start - 1] * weight;
      integral = finiteOrNull(integral + gap * (boundary / 2 + squared[start] / 2));
    }
    metrics.steadyStateRmse = rms(integral, duration);
  }

  if (overflow || rmse === null || (count >= 3 && metrics.steadyStateRmse === null)) {
    notes.push(overflowNote());
  }
  return metrics;
}
