import type { QualityReport, Series } from '@/lib/types';
import { addIssue } from '@/lib/csv/issues';
import { median } from '@/lib/stats/median';

export function checkSampling(report: QualityReport, steps: number[], lines: number[], factor: number, typical: number): void {
  if (!steps.length) return;
  const gaps: number[] = [];
  for (let i = 0; i < steps.length && gaps.length < 20; i++) {
    if (steps[i] / typical > factor) gaps.push(lines[i + 1]);
  }
  if (gaps.length) addIssue(report, 'TIME_GAP', 'warning', gaps);
  const scale = steps.reduce((m, x) => Math.max(m, x), 0);
  const mean = steps.reduce((sum, x) => sum + x / scale, 0) / steps.length;
  const variance = steps.reduce((sum, x) => sum + (x / scale - mean) ** 2, 0) / steps.length;
  if (Math.sqrt(variance) / mean > 0.2) addIssue(report, 'SAMPLING_JITTER', 'warning');
}

export function checkSignals(report: QualityReport, series: Series, lines: number[], yColumn: string,
  uColumn: string, unit: string | undefined, rawPeak: number): void {
  const y = series.y;
  if (y?.length) {
    if (unit?.trim().toLowerCase() === 'rad' && rawPeak > 6.5 && rawPeak <= 400) {
      addIssue(report, 'DEG_RAD_SUSPECTED', 'warning', undefined, yColumn);
    }
    const spikes: number[] = [];
    for (let i = 3; i + 3 < y.length && spikes.length < 20; i++) {
      const peak = y[i] > y[i - 1] && y[i] > y[i + 1];
      const trough = y[i] < y[i - 1] && y[i] < y[i + 1];
      if (!peak && !trough) continue;
      const window = y.slice(i - 3, i + 4);
      const center = median(window);
      const mad = median(window.map(x => Math.abs(x - center)));
      if (Math.abs(y[i] - center) > 5 * mad) spikes.push(lines[i]);
    }
    if (spikes.length) addIssue(report, 'SPIKE_DETECTED', 'warning', spikes, yColumn);
  }
  const u = series.u;
  if (!u?.length) return;
  let lo = u[0], hi = u[0], lowCount = 0, highCount = 0;
  for (const v of u) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (const v of u) {
    if (v === lo) lowCount++;
    else if (v === hi) highCount++;
  }
  const atLimit = lowCount + highCount;
  if (atLimit / u.length > 0.05) {
    const rows: number[] = [];
    for (let i = 0; i < u.length && rows.length < 20; i++) {
      if (u[i] === lo || u[i] === hi) rows.push(lines[i]);
    }
    addIssue(report, 'SATURATION_DETECTED', 'warning', rows, uColumn);
  }
}
