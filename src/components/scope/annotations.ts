import type { StepMetrics, TrackingMetrics } from '@/lib/types';

import { formatVi } from '@/components/scope/format';
import type { Annotation } from '@/components/scope/types';

function markerTime(t0: number, elapsed: number | null): number | null {
  return elapsed !== null && elapsed >= 0 && Number.isFinite(t0 + elapsed)
    ? t0 + elapsed : null;
}

export function annotationsFromStepMetrics(
  m: StepMetrics,
  t0: number,
  bandFrac: number,
  panelId: string,
): Annotation[] {
  const result: Annotation[] = [];
  const margin = Math.abs(m.finalValue) * bandFrac;
  const from = m.finalValue - margin;
  const to = m.finalValue + margin;
  if (bandFrac > 0 && Number.isFinite(from) && Number.isFinite(to) && from < to) {
    result.push({ panelId, kind: 'hband', from, to, label: 'Dải ±' + formatVi(bandFrac * 100, 1) + '%' });
  }

  const peak = markerTime(t0, m.peakTime);
  if (peak !== null && m.peakValue !== null && Number.isFinite(m.peakValue)) {
    const label = m.overshootPct !== null && Number.isFinite(m.overshootPct)
      ? 'Vọt lố ' + formatVi(m.overshootPct, 1) + '%' : 'Đỉnh';
    result.push({ panelId, kind: 'point', t: peak, y: m.peakValue, label });
  }

  const settled = markerTime(t0, m.settlingTime);
  if (settled !== null && m.settlingTime !== null) {
    result.push({
      panelId, kind: 'vline', at: settled,
      label: 'Xác lập t = ' + formatVi(m.settlingTime, 2) + ' s',
    });
  }
  return result;
}

export function annotationsFromTrackingMetrics(
  m: TrackingMetrics,
  t0: number,
  thresholdAbs: number,
  panelId: string,
): Annotation[] {
  const result: Annotation[] = [];
  if (Number.isFinite(thresholdAbs) && thresholdAbs > 0) {
    result.push({
      panelId, kind: 'hband', from: -thresholdAbs, to: thresholdAbs,
      label: 'Ngưỡng ±' + formatVi(thresholdAbs, 3) + ' rad',
    });
  }
  const converged = markerTime(t0, m.convergenceTime);
  if (converged !== null && m.convergenceTime !== null) {
    result.push({
      panelId, kind: 'vline', at: converged,
      label: 'Hội tụ t = ' + formatVi(m.convergenceTime, 2) + ' s',
    });
  }
  return result;
}
