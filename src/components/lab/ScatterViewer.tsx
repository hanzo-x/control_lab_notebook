'use client';

import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { paddedExtent } from '@/components/scope/data';
import { formatVi } from '@/components/scope/format';
import { plotYExtent, type PlotData } from '@/components/scope/plotModel';

import { MiniPlot } from '@/components/lab/MiniPlot';
import { LAB_TEXT } from '@/components/lab/strings';

export interface RunPoint {
  id: string;
  label: string;
  x: number;
  y: number;
  pareto?: boolean;
}

interface ScatterViewerProps {
  points: readonly RunPoint[];
  xLabel: string;
  yLabel: string;
  onSelectRun: (id: string) => void;
  title?: string;
}

export function ScatterViewer({ points, xLabel, yLabel, onSelectRun, title }: ScatterViewerProps) {
  const id = useId();
  const text = LAB_TEXT.plots;
  const heading = title ?? text.scatter;
  const valid = points.filter(({ x, y }) => Number.isFinite(x) && Number.isFinite(y));
  const front = valid.filter((point) => point.pareto).sort((a, b) => a.x - b.x || a.y - b.y);
  const plot: PlotData = {
    id: 'scatter', xLabel, yLabel, marks: [],
    lines: [{
      id: 'pareto-connection', label: text.pareto, points: front.map(({ x, y }) => [x, y]),
      stroke: { color: '#8B1E4C', width: 1.5, dash: [5, 3] },
    }],
    markers: [
      { id: 'all-runs', label: text.other, symbol: 'circle', color: '#20547A', points: valid.filter((point) => !point.pareto) },
      { id: 'pareto-runs', label: text.pareto, symbol: 'diamond', color: '#8B1E4C', points: front },
    ],
  };
  const xs = valid.map((point) => point.x);
  return (
    <section aria-labelledby={id} className="space-y-2">
      <h2 className="font-semibold" id={id}>{heading}</h2>
      <p className="text-sm"><span aria-hidden="true">◆ </span>{text.pareto} · <span aria-hidden="true">● </span>{text.other}</p>
      <MiniPlot plot={plot} xRange={paddedExtent(Math.min(...xs), Math.max(...xs))}
        yRange={plotYExtent(plot)} onSelectPoint={onSelectRun} />
      <details className="text-sm">
        <summary className="cursor-pointer font-medium">{text.table}</summary>
        <Table>
          <TableCaption>{heading}</TableCaption>
          <TableHeader><TableRow>
            <TableHead scope="col">Run</TableHead><TableHead scope="col">{xLabel}</TableHead>
            <TableHead scope="col">{yLabel}</TableHead><TableHead scope="col">{text.pareto}</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {valid.map((point) => (
              <TableRow key={point.id}>
                <th scope="row" className="p-2 text-start">
                  <Button type="button" variant="outline" onClick={() => onSelectRun(point.id)}>
                    {text.selectRun} {point.label}
                  </Button>
                </th>
                <TableCell>{formatVi(point.x, 3)}</TableCell>
                <TableCell>{formatVi(point.y, 3)}</TableCell>
                <TableCell>{point.pareto ? text.pareto : text.other}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </details>
    </section>
  );
}
