import type { SignalKey } from '@/lib/types';

import {
  differencePoints, overTolerancePoints, paddedExtent, signalPoints, type PlotPoint,
} from '@/components/scope/data';
import { PRESETS, RUN_PATTERNS, type StrokePattern } from '@/components/scope/presets';
import type { Annotation, ChartPreset, PanelSpec, Range, ScopeViewerProps, ViewerRun } from '@/components/scope/types';

export const SIGNAL_LABELS: Record<SignalKey, string> = {
  ref: 'Tham chiếu', y: 'Đo được', u: 'Điều khiển', e: 'Sai số',
};

export interface PlotStroke {
  color: string;
  dash: StrokePattern;
  width: number;
}

export interface PlotLine {
  id: string;
  label: string;
  points: PlotPoint[];
  stroke: PlotStroke;
  runId?: string;
  signal?: SignalKey;
  auxiliary?: boolean;
}

export interface PlotMarkers {
  id: string;
  label: string;
  color: string;
  symbol: 'circle' | 'diamond' | 'cross' | 'ring';
  points: { x: number; y: number; id?: string; label?: string }[];
}

export interface PlotData {
  id: string;
  xLabel: string;
  yLabel: string;
  lines: PlotLine[];
  marks: Annotation[];
  markers?: PlotMarkers[];
  shadeX?: { from: number; to: number; label: string; labelPosition?: 'insideTopLeft' | 'insideTopRight' | 'insideBottomLeft' | 'insideBottomRight' };
  xScale?: 'log';
  yScale?: 'log';
  showGrid?: boolean;
  empty?: string;
}

export function runStroke(preset: ChartPreset, index: number, patternByRun?: boolean): PlotStroke {
  const config = PRESETS[preset];
  const color = config.colors[index % config.colors.length];
  const dash = (patternByRun ?? config.lineStyleByRun)
    ? RUN_PATTERNS[index % RUN_PATTERNS.length] : 'solid';
  return { color, dash, width: config.lineWidth };
}

function makeSignalLines(
  panel: PanelSpec,
  allRuns: readonly ViewerRun[],
  hidden: ReadonlySet<string>,
  preset: ChartPreset,
  lineStyleByRun: boolean | undefined,
): PlotLine[] {
  const config = PRESETS[preset];
  return allRuns.flatMap((run, index) => {
    if (hidden.has(run.id)) return [];
    return panel.signals.flatMap((signal): PlotLine[] => {
      const points = signalPoints(run, signal);
      if (!points.some(([, value]) => value !== null)) return [];
      const stroke = runStroke(preset, index, lineStyleByRun);
      if (signal === 'ref') {
        stroke.color = allRuns.length === 1 || preset !== 'report' ? config.reference : stroke.color;
        stroke.dash = allRuns.length > 1 && preset === 'report' ? [3, 3] : config.referencePattern;
        if (allRuns.length > 1 && (lineStyleByRun ?? config.lineStyleByRun)) {
          if (stroke.color === config.reference) {
            stroke.dash = index === 0 ? config.referencePattern : [2, 3, 3 + index * 2, 3];
          } else if (index > 0) {
            stroke.dash = [2, 3, 3 + index * 2, 3];
          }
        }
      }
      return [{
        id: run.id + ':' + signal, label: SIGNAL_LABELS[signal] + ' · ' + run.label,
        runId: run.id, signal, points, stroke,
      }];
    });
  });
}

function makeDifference(
  plot: PlotData,
  allRuns: readonly ViewerRun[],
  hidden: ReadonlySet<string>,
  preset: ChartPreset,
  diff: ScopeViewerProps['diff'],
  diffData: ScopeViewerProps['diffData'],
): PlotData {
  const a = allRuns.find((run) => run.id === diff?.aRunId);
  const b = allRuns.find((run) => run.id === diff?.bRunId);
  if (!a || !b || !diff || a.id === b.id) return { ...plot, empty: 'Chọn hai Run để tính hiệu.' };
  if (hidden.has(a.id) || hidden.has(b.id)) return { ...plot, empty: 'Bật cả hai Run để xem hiệu.' };
  const points = differencePoints(diffData);
  if (!diffData || !points.some(([, value]) => value !== null)) {
    return { ...plot, empty: 'Hai Run chưa có dữ liệu hiệu trong miền thời gian chung.' };
  }
  const label = a.label + ' − ' + b.label + ' · ' + SIGNAL_LABELS[diff.signal];
  plot.lines.push({ id: 'difference', label, points, stroke: runStroke(preset, 0, false) });

  if (Number.isFinite(diff.tolerance) && diff.tolerance >= 0) {
    const tolerance = diff.tolerance;
    plot.marks.push({ panelId: plot.id, kind: 'hline', at: tolerance, label: '+Dung sai' });
    if (tolerance > 0) plot.marks.push({ panelId: plot.id, kind: 'hline', at: -tolerance, label: '−Dung sai' });
    const over = overTolerancePoints(points, diffData.toleranceSegments);
    if (over.length) plot.lines.push({
      id: 'out-of-tolerance', label: 'Vượt dung sai', points: over, auxiliary: true,
      stroke: { color: PRESETS[preset].danger, width: 3, dash: [5, 3] },
    });
  }
  return plot;
}

type ModelInputs = Pick<ScopeViewerProps, 'panels' | 'annotations' | 'diff' | 'diffData' | 'lineStyleByRun' | 'showGrid'>;

export function makePlots(
  input: ModelInputs,
  allRuns: readonly ViewerRun[],
  hidden: ReadonlySet<string>,
  preset: ChartPreset,
): PlotData[] {
  return input.panels.map((panel) => {
    const plot: PlotData = {
      id: panel.id,
      xLabel: PRESETS[preset].xLabel,
      yLabel: panel.yLabel,
      lines: [],
      marks: (input.annotations ?? []).filter((mark) => mark.panelId === panel.id &&
        (mark.runId === undefined || (allRuns.some((run) => run.id === mark.runId) && !hidden.has(mark.runId)))),
      showGrid: input.showGrid,
    };
    if (panel.kind === 'diff') return makeDifference(plot, allRuns, hidden, preset, input.diff, input.diffData);
    plot.lines = makeSignalLines(panel, allRuns, hidden, preset, input.lineStyleByRun);
    if (!plot.lines.length) plot.empty = 'Chưa có tín hiệu để hiển thị.';
    return plot;
  });
}

export function plotYExtent(plot: PlotData): Range {
  let low = Infinity;
  let high = -Infinity;
  function include(value: number | null | undefined) {
    if (value == null || !Number.isFinite(value)) return;
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  for (const line of plot.lines) {
    for (const [, value] of line.points) include(value);
  }
  for (const group of plot.markers ?? []) {
    for (const point of group.points) include(point.y);
  }
  for (const mark of plot.marks) {
    if (mark.kind === 'hband') {
      include(mark.from);
      include(mark.to);
    } else if (mark.kind === 'hline') include(mark.at);
    else if (mark.kind === 'point') include(mark.y);
  }
  return paddedExtent(low, high);
}

export function patternCss(stroke: PlotStroke): string {
  if (stroke.dash === 'solid') return stroke.color;
  let offset = 0;
  const stops = stroke.dash.map((length, index) => {
    const start = offset;
    offset += length;
    return (index % 2 === 0 ? stroke.color : 'transparent') + ' ' + start + 'px ' + offset + 'px';
  });
  return 'repeating-linear-gradient(90deg, ' + stops.join(', ') + ')';
}
