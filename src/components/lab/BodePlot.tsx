import { useId } from 'react';

import { plotYExtent, type PlotData } from '@/components/scope/plotModel';
import type { Annotation, Range } from '@/components/scope/types';
import { formatVi } from '@/components/scope/format';

import { MiniPlot } from '@/components/lab/MiniPlot';
import { PlotTable } from '@/components/lab/PlotTable';
import { LAB_TEXT } from '@/components/lab/strings';

export interface BodeSeries {
  omegaRadPerSec: readonly number[];
  magnitudeDb: readonly number[];
  phaseDeg: readonly number[];
}

export interface BodeMargins {
  gainCrossoverRadPerSec?: number | null;
  phaseCrossoverRadPerSec?: number | null;
  gainMarginDb?: number | null;
  phaseMarginDeg?: number | null;
}

const text = LAB_TEXT.plots;

function addVertical(marks: Annotation[], panelId: string, at: number | null | undefined, label: string) {
  if (at != null && Number.isFinite(at) && at > 0) marks.push({ panelId, kind: 'vline', at, label });
}

function marginLabel(label: string, value: number | null | undefined, unit: string): string {
  return label + ' = ' + (value != null && Number.isFinite(value) ? formatVi(value, 2) + ' ' + unit : '—');
}

export function BodePlot({ data, margins }: { data: BodeSeries; margins?: BodeMargins }) {
  const id = useId();
  const samples = new Map<number, [number, number, number]>();
  for (const [i, omega] of data.omegaRadPerSec.entries()) {
    const magnitude = data.magnitudeDb[i];
    const phase = data.phaseDeg[i];
    if (omega > 0 && [omega, magnitude, phase].every(Number.isFinite)) {
      samples.set(omega, [omega, magnitude, phase]);
    }
  }
  const rows = [...samples.values()].sort((a, b) => a[0] - b[0]);
  const first = rows[0]?.[0] ?? 0.1;
  const last = rows[rows.length - 1]?.[0] ?? 10;
  const xRange: Range = first === last
    ? [Math.max(first / 2, Number.MIN_VALUE), Math.min(last * 2, Number.MAX_VALUE)]
    : [first, last];
  const gain = marginLabel(text.gainMargin, margins?.gainMarginDb, 'dB');
  const phase = marginLabel(text.phaseMargin, margins?.phaseMarginDeg, '°');
  const magnitudeMarks: Annotation[] = [{ panelId: 'magnitude', kind: 'hline', at: 0 }];
  const phaseMarks: Annotation[] = [{ panelId: 'phase', kind: 'hline', at: -180 }];
  addVertical(magnitudeMarks, 'magnitude', margins?.gainCrossoverRadPerSec, text.gainCrossover);
  addVertical(magnitudeMarks, 'magnitude', margins?.phaseCrossoverRadPerSec, gain);
  addVertical(phaseMarks, 'phase', margins?.phaseCrossoverRadPerSec, text.phaseCrossover);
  addVertical(phaseMarks, 'phase', margins?.gainCrossoverRadPerSec, phase);

  const panels: PlotData[] = [
    { id: 'magnitude', xLabel: text.omega, yLabel: text.magnitude, marks: magnitudeMarks, xScale: 'log', showGrid: true,
      lines: [{ id: 'db', label: text.magnitude, points: rows.map(([w, g]) => [w, g]),
        stroke: { color: '#125787', width: 2, dash: 'solid' } }] },
    { id: 'phase', xLabel: text.omega, yLabel: text.phase, marks: phaseMarks, xScale: 'log', showGrid: true,
      lines: [{ id: 'deg', label: text.phase, points: rows.map(([w, , p]) => [w, p]),
        stroke: { color: '#125787', width: 2, dash: 'solid' } }] },
  ];

  return (
    <section aria-labelledby={id} className="space-y-2">
      <h2 id={id} className="font-semibold">{text.bode}</h2>
      {margins && <p className="text-sm">{gain} · {phase}</p>}
      {panels.map((plot) => <MiniPlot key={plot.id} plot={plot} xRange={xRange} yRange={plotYExtent(plot)} />)}
      <PlotTable title={text.bode} headings={[text.omega, text.magnitude, text.phase]} rows={rows} />
    </section>
  );
}
