'use client';

import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { timeExtent, viewerRuns } from '@/components/scope/data';
import { makePlots, plotYExtent, type PlotData } from '@/components/scope/plotModel';
import type { ViewerRun } from '@/components/scope/types';
import type { Series } from '@/lib/types';

import { MiniPlot } from '@/components/lab/MiniPlot';
import { LAB_TEXT } from '@/components/lab/strings';

export interface JointPreview {
  name: string;
  series: Series;
}

interface JointSmallMultiplesProps {
  joints: readonly JointPreview[];
  onOpenJoint: (name: string) => void;
}

export function JointSmallMultiples({ joints, onOpenJoint }: JointSmallMultiplesProps) {
  const id = useId();
  const text = LAB_TEXT.plots;
  return (
    <section className="space-y-3" aria-labelledby={id}>
      <h2 id={id} className="font-semibold">{text.joints}</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {joints.slice(0, 6).map((joint) => {
          const run: ViewerRun = { id: joint.name, label: joint.name, series: joint.series };
          const runs = viewerRuns([run]);
          const [plot]: PlotData[] = makePlots({ panels: [
            { id: joint.name, signals: ['ref', 'y'], yLabel: joint.name + ' ' + text.position },
          ] }, runs, new Set(), 'report');
          return (
            <figure key={joint.name} className="relative m-0 overflow-hidden rounded-md border border-slate-400 bg-white">
              <MiniPlot plot={plot} xRange={timeExtent(runs, 'report')} yRange={plotYExtent(plot)} height={180} />
              <Button type="button" variant="outline" onClick={() => onOpenJoint(joint.name)}
                className="absolute inset-0 h-full w-full items-start justify-end rounded-none border-0 bg-transparent p-1 hover:bg-slate-950/5 focus-visible:ring-inset">
                <span className="rounded-sm bg-white px-1 text-slate-950">{text.openJoint} {joint.name}</span>
              </Button>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
