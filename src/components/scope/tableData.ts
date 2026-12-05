import type { SignalKey } from '@/lib/types';

import { firstIndex, type PlotPoint } from '@/components/scope/data';
import type { PlotData } from '@/components/scope/plotModel';
import type { Range, ViewerRun } from '@/components/scope/types';

type ColumnKey = SignalKey | 'diff';

interface TableRow {
  id: string;
  t: number;
  label: string;
  values: Partial<Record<ColumnKey, number>>;
}

const SIGNALS: SignalKey[] = ['ref', 'y', 'u', 'e'];

export const COLUMN_NAMES: Record<ColumnKey, string> = {
  ref: 'Tham chiếu', y: 'Đo được', u: 'Điều khiển', e: 'Sai số', diff: 'Hiệu A − B',
};

export function visibleSignals(plots: readonly PlotData[]): SignalKey[] {
  const present = new Set(plots.flatMap((plot) => plot.lines.map((line) => line.signal)));
  return SIGNALS.filter((signal) => present.has(signal));
}

export function scopeRows(
  runs: readonly ViewerRun[],
  plots: readonly PlotData[],
  xRange: Range,
): { rows: TableRow[]; columns: ColumnKey[] } {
  const signals = visibleSignals(plots);
  const rows: TableRow[] = [];
  const columns: ColumnKey[] = [...signals];
  for (const run of runs) {
    const { series } = run;
    const first = firstIndex(series.t.length, (i) => series.t[i], xRange[0]);
    for (let i = first; i < series.t.length && series.t[i] <= xRange[1]; i++) {
      const values: TableRow['values'] = {};
      for (const signal of signals) {
        const signalValues = series[signal];
        if (!signalValues || signalValues.length !== series.t.length) continue;
        const value = signalValues[i];
        if (value !== undefined && Number.isFinite(value)) values[signal] = value;
      }
      if (Object.keys(values).length) rows.push({ id: run.id + ':' + i, t: series.t[i], label: run.label, values });
    }
  }

  const difference = plots.flatMap((plot) => plot.lines).find((line) => line.id === 'difference' && !line.runId);
  if (difference) {
    columns.push('diff');
    const first = firstIndex(difference.points.length, (i) => difference.points[i][0], xRange[0]);
    for (let i = first; i < difference.points.length; i++) {
      const [time, value]: PlotPoint = difference.points[i];
      if (time > xRange[1]) break;
      if (value !== null) rows.push({ id: 'diff:' + i, t: time, label: difference.label, values: { diff: value } });
    }
  }
  rows.sort((a, b) => a.t - b.t);
  return { rows, columns };
}

export function representativeRows<T>(rows: readonly T[], limit = 200): readonly T[] {
  if (rows.length <= limit) return rows;
  if (limit <= 1) return rows.slice(0, Math.max(0, limit));
  return Array.from({ length: limit }, (_, i) => rows[Math.round(i * (rows.length - 1) / (limit - 1))]);
}

function csvLabel(text: string): string {
  const safeText = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(text) ? "'" + text : text;
  return '"' + safeText.replaceAll('"', '""') + '"';
}

export function rowsToCsv({ rows, columns }: ReturnType<typeof scopeRows>): string {
  const header = ['time_s', 'run', ...columns].join(',');
  const records = rows.map(({ t, label, values }) => [t, csvLabel(label), ...columns.map((key) => values[key] ?? '')].join(','));
  return '\uFEFF' + [header, ...records].join('\r\n') + '\r\n';
}
