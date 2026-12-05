import { annotationsFromStepMetrics, annotationsFromTrackingMetrics } from '@/components/scope/annotations';
import type { Annotation, PanelSpec } from '@/components/scope/types';
import type { AnalysisMode, Series, StepMetrics, TrackingMetrics } from '@/lib/types';

export function buildPanels(mode: AnalysisMode, series: Series, yUnit?: string): PanelSpec[] {
  const unit = yUnit ?? (mode === 'TRACKING' ? 'rad' : undefined);
  const suffix = unit ? ` (${unit})` : '';
  const panels: PanelSpec[] = [];
  if (series.ref || series.y) {
    panels.push({ id: 'response', signals: [...(series.ref ? ['ref' as const] : []), ...(series.y ? ['y' as const] : [])], yLabel: `Đáp ứng${suffix}` });
  }
  if (mode === 'TRACKING' && series.e) panels.push({ id: 'error', signals: ['e'], yLabel: `Sai số bám${suffix}` });
  if (series.u) panels.push({ id: 'control', signals: ['u'], yLabel: 'Tín hiệu điều khiển' });
  return panels;
}

export function buildAnnotations(mode: AnalysisMode, step: StepMetrics | null, tracking: TrackingMetrics | null, series: Series): Annotation[] {
  const t0 = series.t[0] ?? 0;
  if (mode === 'STEP' && step) return annotationsFromStepMetrics(step, t0, 0.02, 'response');
  if (mode === 'TRACKING' && tracking) return annotationsFromTrackingMetrics(tracking, t0, 0.02 * Math.abs(tracking.initialError), 'error');
  return [];
}
