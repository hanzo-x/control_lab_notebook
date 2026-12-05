'use client';

import { useEffect, useRef, useState } from 'react';

import { ChartCanvas } from '@/components/scope/engine/ChartCanvas';
import type { PlotData } from '@/components/scope/plotModel';
import type { Range } from '@/components/scope/types';

import '@/components/scope/scope.css';
import { useEagerPlots } from '@/components/lab/EagerPlots';
import { LAB_TEXT } from '@/components/lab/strings';

const LOOK_AHEAD = '300px 0px';

interface MiniPlotProps {
  plot: PlotData;
  xRange: Range;
  yRange: Range;
  height?: number;
  onSelectPoint?: (id: string) => void;
  eager?: boolean;
}

function useSeenNearViewport(skip: boolean) {
  const host = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const node = host.current;
    if (skip || !node) return;
    const show = () => setSeen(true);
    window.addEventListener('beforeprint', show);
    let observer: IntersectionObserver | null = null;
    let timer: number | undefined;
    if (typeof IntersectionObserver === 'undefined') {
      timer = window.setTimeout(show, 0);
    } else {
      observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        show();
        observer?.disconnect();
      }, { rootMargin: LOOK_AHEAD });
      observer.observe(node);
    }
    return () => {
      window.removeEventListener('beforeprint', show);
      observer?.disconnect();
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [skip]);

  return { host, seen };
}

export function MiniPlot({ plot, xRange, yRange, height = 260, onSelectPoint, eager = false }: MiniPlotProps) {
  const hasData = plot.lines.some((line) => line.points.length > 0) || plot.markers?.some((group) => group.points.length > 0);
  const inEagerZone = useEagerPlots();
  const eagerHere = eager || inEagerZone;
  const { host, seen } = useSeenNearViewport(eagerHere || !hasData);
  return (
    <div ref={host} role="img" aria-label={plot.yLabel + ' theo ' + plot.xLabel}
      className="relative min-w-0 bg-white" style={{ height }}>
      {!hasData
        ? <p className="cln-scope__empty">{LAB_TEXT.plots.noData}</p>
        : (eagerHere || seen) && <ChartCanvas plot={plot} preset="report" xRange={xRange} yRange={yRange} onSelectPoint={onSelectPoint} />}
    </div>
  );
}
