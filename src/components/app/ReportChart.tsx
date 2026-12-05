'use client';

import { MiniPlot } from '@/components/lab/MiniPlot';
import { PlotTable } from '@/components/lab/PlotTable';
import { plotYExtent, type PlotData } from '@/components/scope/plotModel';
import type { Series } from '@/lib/types';

export function ReportChart({ series, yLabel }: { series: Series; yLabel: string }) {
  const { t, ref, y } = series;
  const range: [number, number] = [t[0] ?? 0, t[t.length - 1] ?? 1];
  const lines: PlotData['lines'] = [];
  if (ref) lines.push({ id: 'ref', label: 'Mong muốn', points: t.map((x, i) => [x, ref[i]]), stroke: { color: '#6B7280', width: 2, dash: [6, 4] } });
  if (y) lines.push({ id: 'y', label: 'Đo thật', points: t.map((x, i) => [x, y[i]]), stroke: { color: '#125787', width: 2, dash: 'solid' } });
  const response: PlotData = { id: 'report-response', xLabel: 'Thời gian (s)', yLabel, marks: [], showGrid: true, lines };
  const error: PlotData | null = ref && y
    ? { id: 'report-error', xLabel: 'Thời gian (s)', yLabel: 'Sai số (mong muốn − đo)', marks: [], showGrid: true,
      lines: [{ id: 'e', label: 'Sai số', points: t.map((x, i) => [x, ref[i] - y[i]]), stroke: { color: '#B45309', width: 2, dash: 'solid' } }] }
    : null;

  return (
    <div className="space-y-4">
      <MiniPlot plot={response} xRange={range} yRange={plotYExtent(response)} height={280} />
      {error && <MiniPlot plot={error} xRange={range} yRange={plotYExtent(error)} height={200} />}
      <div className="print:hidden">
        <PlotTable
          title="Tín hiệu theo thời gian" headings={['Thời gian (s)', 'Mong muốn', 'Đo thật']}
          rows={t.map((x, i) => [x, ref?.[i] ?? null, y?.[i] ?? null])}
        />
      </div>
    </div>
  );
}
