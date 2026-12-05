import type { Series, SignalKey } from '@/lib/types';

export type ChartPreset = 'scope' | 'dark' | 'report';
export type Range = [number, number];

export interface ViewerRun {
  id: string;
  label: string;
  series: Series;
}

export interface PanelSpec {
  id: string;
  signals: SignalKey[];
  yLabel: string;
  kind?: 'signals' | 'diff';
}

export interface ViewState {
  xRange: Range | null;
  yRanges: Record<string, Range | null>;
  cursors: Range | null;
}

export interface Annotation {
  panelId: string;
  kind: 'hband' | 'hline' | 'vline' | 'point';
  from?: number;
  to?: number;
  at?: number;
  t?: number;
  y?: number;
  label?: string;
  runId?: string;
}

export interface ScopeDifferenceData {
  t: readonly number[];
  values: readonly (number | null)[];
  toleranceSegments: ReadonlyArray<readonly [number, number]>;
}

export interface ScopeViewerProps {
  runs: ViewerRun[];
  panels: PanelSpec[];
  preset: ChartPreset;
  viewState: ViewState;
  onViewStateChange: (next: ViewState) => void;
  annotations?: Annotation[];
  diff?: { aRunId: string; bRunId: string; tolerance: number; signal: SignalKey };
  showTable?: boolean;
  ariaLabel: string;
  diffData?: ScopeDifferenceData;
  lineStyleByRun?: boolean;
  showGrid?: boolean;
}

export interface ScopeExportOptions {
  format: 'png' | 'svg';
  preset?: ChartPreset;
  width?: number;
  height?: number;
  panelId?: string;
}

export interface ScopeViewerHandle {
  exportImage(opts: ScopeExportOptions): Promise<Blob>;
  resetView(): void;
}
