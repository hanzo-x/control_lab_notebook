import { useId } from 'react';

import { paddedExtent } from '@/components/scope/data';
import { plotYExtent, type PlotData } from '@/components/scope/plotModel';

import { MiniPlot } from '@/components/lab/MiniPlot';
import { PlotTable } from '@/components/lab/PlotTable';
import { freestCorner } from '@/components/lab/freestCorner';
import { LAB_TEXT } from '@/components/lab/strings';

interface PlanePoint { real: number; imag: number }

export function PoleZeroMap({ poles, zeros }: { poles: readonly PlanePoint[]; zeros: readonly PlanePoint[] }) {
  const id = useId();
  const text = LAB_TEXT.plots;
  const finite = ({ real, imag }: PlanePoint) => Number.isFinite(real) && Number.isFinite(imag);
  const validPoles = poles.filter(finite);
  const validZeros = zeros.filter(finite);
  const x = [...validPoles, ...validZeros].map((point) => point.real);
  const xRange = paddedExtent(Math.min(0, ...x), Math.max(0, ...x));
  const plot: PlotData = {
    id: 'pole-zero', xLabel: text.real, yLabel: text.imaginary, lines: [],
    shadeX: { from: xRange[0], to: 0, label: text.stable },
    marks: [{ panelId: 'pole-zero', kind: 'hline', at: 0 }, { panelId: 'pole-zero', kind: 'vline', at: 0 }],
    markers: [
      { id: 'poles', label: text.poles, symbol: 'cross', color: '#A01235',
        points: validPoles.map(({ real, imag }) => ({ x: real, y: imag })) },
      { id: 'zeros', label: text.zeros, symbol: 'ring', color: '#174E78',
        points: validZeros.map(({ real, imag }) => ({ x: real, y: imag })) },
    ],
  };
  const yRange = plotYExtent(plot);
  plot.shadeX!.labelPosition = freestCorner(
    [...validPoles, ...validZeros].map(({ real, imag }) => ({ x: real, y: imag })), xRange, yRange, xRange[0],
  );
  const rows = [
    ...validPoles.map(({ real, imag }) => [text.poles, real, imag]),
    ...validZeros.map(({ real, imag }) => [text.zeros, real, imag]),
  ];
  return (
    <section aria-labelledby={id} className="space-y-2">
      <h2 id={id} className="font-semibold">{text.poleZero}</h2>
      <p className="text-sm">× {text.poles} · ○ {text.zeros} · {text.stable} (Re &lt; 0)</p>
      <MiniPlot plot={plot} xRange={xRange} yRange={yRange} />
      <PlotTable title={text.poleZero} headings={[text.poleZero, text.real, text.imaginary]} rows={rows} />
    </section>
  );
}
