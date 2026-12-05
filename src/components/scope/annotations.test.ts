import { describe, expect, it } from 'vitest';

import type { StepMetrics, TrackingMetrics } from '@/lib/types';

import { annotationsFromStepMetrics, annotationsFromTrackingMetrics } from '@/components/scope/annotations';
import { formatVi } from '@/components/scope/format';

const step: StepMetrics = {
  initialValue: 1, finalValue: 2, riseTime: 0.4, peakTime: 0.5, peakValue: 2.163,
  overshootPct: 16.3, settlingTime: 1.12, steadyStateError: 0, iae: 1, ise: 1, itae: 1, notes: [],
};
const tracking: TrackingMetrics = {
  initialError: 1, maxAbsError: 1, maxAbsErrorAfterConvergence: 0.02, rmse: 0.2,
  iae: 1, ise: 1, itae: 1, convergenceTime: 0.78, steadyStateRmse: 0.02, notes: [],
};

describe('annotations and numeric labels', () => {
  it('uses the final value for the STEP band and offsets times by the first sample', () => {
    expect(annotationsFromStepMetrics(step, 10, 0.02, 'p')).toEqual([
      { panelId: 'p', kind: 'hband', from: 1.96, to: 2.04, label: 'Dải ±2,0%' },
      { panelId: 'p', kind: 'point', t: 10.5, y: 2.163, label: 'Vọt lố 16,3%' },
      { panelId: 'p', kind: 'vline', at: expect.closeTo(11.12, 8), label: 'Xác lập t = 1,12 s' },
    ]);
  });

  it('centers the TRACKING band at zero and shows elapsed convergence time in Vietnamese', () => {
    expect(annotationsFromTrackingMetrics(tracking, 2, 0.05, 'e')).toEqual([
      { panelId: 'e', kind: 'hband', from: -0.05, to: 0.05, label: 'Ngưỡng ±0,050 rad' },
      { panelId: 'e', kind: 'vline', at: expect.closeTo(2.78, 8), label: 'Hội tụ t = 0,78 s' },
    ]);
  });

  it('omits unknown event times and tolerates invalid bands', () => {
    expect(annotationsFromStepMetrics({ ...step, peakTime: null, settlingTime: null }, 10, -1, 'p')).toEqual([]);
    expect(annotationsFromTrackingMetrics({ ...tracking, convergenceTime: null }, 0, NaN, 'e')).toEqual([]);
  });

  it('keeps trailing decimals and makes non-finite values readable', () => {
    expect(formatVi(0.3, 2)).toBe('0,30');
    expect(formatVi(Infinity, 2)).toBe('—');
  });
});
