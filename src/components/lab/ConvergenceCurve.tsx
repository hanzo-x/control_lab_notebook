'use client';

import { useId, useState } from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { paddedExtent, type PlotPoint } from '@/components/scope/data';
import { plotYExtent, type PlotData } from '@/components/scope/plotModel';
import type { Range } from '@/components/scope/types';

import { MiniPlot } from '@/components/lab/MiniPlot';
import { PlotTable } from '@/components/lab/PlotTable';
import { LAB_TEXT } from '@/components/lab/strings';

interface ObjectiveSample { iteration: number; value: number }

export function ConvergenceCurve({ history, initialLog = false }: {
  history: readonly ObjectiveSample[];
  initialLog?: boolean;
}) {
  const id = useId();
  const [log, setLog] = useState(initialLog);
  const text = LAB_TEXT.plots;
  const sorted = history.filter((sample) => Number.isFinite(sample.iteration))
    .sort((a, b) => a.iteration - b.iteration);
  const points: PlotPoint[] = sorted.map(({ iteration, value }) => [
    iteration, Number.isFinite(value) && (!log || value > 0) ? value : null,
  ]);
  const valid = points.flatMap(([, value]) => value === null ? [] : [value]);
  const plot: PlotData = {
    id: 'objective', xLabel: text.iteration, yLabel: text.objective, marks: [],
    yScale: log ? 'log' : undefined,
    lines: valid.length ? [{
      id: 'objective-values', label: text.objective, points,
      stroke: { color: '#0C5C70', width: 2, dash: 'solid' },
    }] : [],
  };
  const first = points[0]?.[0] ?? 0;
  const last = points[points.length - 1]?.[0] ?? 1;
  const normal = plotYExtent(plot);
  const yRange: Range = log && valid.length
    ? [Math.max(Math.min(...valid) * 0.85, Number.MIN_VALUE), Math.min(Math.max(...valid) * 1.2, Number.MAX_VALUE)]
    : normal;

  return (
    <section aria-labelledby={id} className="space-y-2">
      <h2 className="font-semibold" id={id}>{text.history}</h2>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={log} onCheckedChange={(value) => setLog(value === true)} />
        {text.log}
      </label>
      {log && <p className="text-sm">{text.logHint}</p>}
      <MiniPlot plot={plot} xRange={paddedExtent(first, last)} yRange={yRange} />
      <PlotTable title={text.history} headings={[text.iteration, text.objective]} rows={points} />
    </section>
  );
}
