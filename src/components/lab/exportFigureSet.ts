import { timeExtent, viewerRuns } from '@/components/scope/data';
import { downloadBlob } from '@/components/scope/download';
import { makePlots, plotYExtent } from '@/components/scope/plotModel';
import type { ChartFrame } from '@/components/scope/engine/options';
import type { PanelSpec, ViewerRun } from '@/components/scope/types';
import type { Series, SignalKey } from '@/lib/types';

import { LAB_TEXT } from '@/components/lab/strings';

export interface FigureRun {
  id: string;
  label: string;
  joints: Readonly<Record<string, Series>>;
}

export interface FigureJoint { id: string; index: number }
export interface FigureFile { filename: string; blob: Blob }

const text = LAB_TEXT.plots;

function figureSpec(index: number, signal: SignalKey): PanelSpec {
  const id = 'joint' + index;
  const joint = 'Joint ' + index;
  switch (signal) {
    case 'y': return { id: id + '_position', signals: ['ref', 'y'], yLabel: joint + ' ' + text.position };
    case 'e': return { id: 'tracking_error_' + id, signals: ['e'], yLabel: text.trackingError + ' ' + index + ' (rad)' };
    case 'u': return { id: id + '_control', signals: ['u'], yLabel: joint + ' ' + text.control };
    case 'ref': return { id: id + '_reference', signals: ['ref'], yLabel: joint + ' ' + text.reference };
  }
}

export async function exportFigureSet(
  runs: readonly FigureRun[],
  joints: readonly FigureJoint[],
  signals: readonly SignalKey[],
): Promise<FigureFile[]> {
  const seen = new Set<string>();
  const frames: ChartFrame[] = [];
  for (const joint of joints) {
    if (!Number.isSafeInteger(joint.index) || joint.index < 1) continue;
    const selected = viewerRuns(runs.flatMap((run): ViewerRun[] => {
      const series = Object.hasOwn(run.joints, joint.id) ? run.joints[joint.id] : undefined;
      return series ? [{ id: run.id, label: run.label, series }] : [];
    }));
    for (const signal of new Set(signals)) {
      const panel = figureSpec(joint.index, signal);
      if (seen.has(panel.id)) continue;
      const [plot] = makePlots({ panels: [panel] }, selected, new Set(), 'report');
      if (!plot.lines.some((line) => line.signal === signal)) continue;
      seen.add(panel.id);
      frames.push({ plot, preset: 'report', xRange: timeExtent(selected, 'report'), yRange: plotYExtent(plot) });
    }
  }
  if (!frames.length) return [];
  const { renderImage } = await import('@/components/scope/engine/renderer');
  const images: FigureFile[] = [];
  for (const frame of frames) {
    images.push({ filename: frame.plot.id + '.png', blob: await renderImage([frame], 'png', 768, 576) });
  }
  return images;
}

export async function downloadBlobs(files: readonly FigureFile[]): Promise<void> {
  for (const [index, file] of files.entries()) {
    if (index > 0) await new Promise<void>((resolve) => window.setTimeout(resolve, 125));
    downloadBlob(file.blob, file.filename);
  }
}
