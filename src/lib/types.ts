export type AnalysisMode = 'STEP' | 'TRACKING';
export type SignalKey = 'ref' | 'y' | 'u' | 'e';

export interface Series {
  t: number[];
  ref?: number[];
  y?: number[];
  u?: number[];
  e?: number[];
}

export interface MetricNote {
  code: string;
  message: string;
}

export interface StepOptions {
  bandFrac?: number;
  riseLow?: number;
  riseHigh?: number;
  finalValue?: number;
  steadyWindowFrac?: number;
}

export interface StepMetrics {
  initialValue: number;
  finalValue: number;
  riseTime: number | null;
  peakTime: number | null;
  peakValue: number | null;
  overshootPct: number | null;
  settlingTime: number | null;
  steadyStateError: number | null;
  iae: number;
  ise: number;
  itae: number;
  notes: MetricNote[];
}

export interface TrackingOptions {
  thresholdAbs?: number;
  steadyWindowFrac?: number;
}

export interface TrackingMetrics {
  initialError: number;
  maxAbsError: number;
  maxAbsErrorAfterConvergence: number | null;
  rmse: number;
  iae: number;
  ise: number;
  itae: number;
  convergenceTime: number | null;
  steadyStateRmse: number | null;
  notes: MetricNote[];
}

export interface ControlOptions {
  uMax?: number;
}

export interface ControlMetrics {
  totalVariation: number;
  chatteringIndex: number;
  energy: number;
  saturationPct: number | null;
}

export type IssueLevel = 'error' | 'warning' | 'info';

export interface DataIssue {
  level: IssueLevel;
  code: string;
  message: string;
  rows?: number[];
  column?: string;
}

export interface QualityReport {
  ok: boolean;
  rowsRead: number;
  rowsKept: number;
  rowsDropped: number;
  delimiter: ',' | ';' | '\t';
  decimal: '.' | ',';
  hasBOM: boolean;
  timeUnitGuess: 's' | 'ms' | 'unknown';
  issues: DataIssue[];
}

export interface ParsedCsv {
  header: string[];
  data: number[][];
  report: QualityReport;
}

export type ColumnRoleKey = 'time' | 'ref' | 'y' | 'u' | 'e';

export interface ColumnRole {
  role: ColumnRoleKey;
  required: boolean;
  unit?: string;
  aliases?: string[];
  min?: number;
  max?: number;
}

export interface TaskSchema {
  mode: AnalysisMode;
  columns: ColumnRole[];
  maxTimeGapFactor?: number;
}

export type ColumnMapping = Partial<Record<ColumnRoleKey, string | null>>;

export interface OutlierInput {
  id: string;
  value: number;
}

export interface OutlierResult {
  id: string;
  value: number;
  score: number;
  flagged: boolean;
}

export interface OutlierOptions {
  threshold?: number;
  minCount?: number;
}

export interface Complex {
  re: number;
  im: number;
}

export interface TransferFunction {
  num: number[];
  den: number[];
}

export interface BodeData {
  w: number[];
  magDb: number[];
  phaseDeg: number[];
}

export interface SpectrumMetrics {
  sampleRateHz: number;
  dominantFreqHz: number | null;
  highFreqEnergyRatio: number | null;
}

export interface MetricRow {
  key: string;
  a: number | null;
  b: number | null;
  delta: number | null;
  pctChange: number | null;
  better: 'a' | 'b' | 'tie' | null;
}

export interface JointInput {
  name: string;
  series: Series;
}

export interface JointColumns {
  name: string;
  ref: string;
  y: string;
  u?: string;
}

export interface JointMetrics {
  name: string;
  metrics: TrackingMetrics;
}

export interface MultiJointMetrics {
  perJoint: JointMetrics[];
  worstJointByRmse: string | null;
  rmseOverall: number | null;
}

export interface SweepParam {
  name: string;
  min: number;
  max: number;
  steps: number;
  scale?: 'linear' | 'log';
}

export interface RankWeight {
  key: string;
  weight: number;
  lowerIsBetter?: boolean;
}

export interface RankedItem {
  id: string;
  score: number;
  rank: number;
}

export interface ProcessedRun {
  plotSeries: Series;
  fullLength: number;
  mapping: ColumnMapping;
  step: StepMetrics | null;
  tracking: TrackingMetrics | null;
  control: ControlMetrics | null;
  spectrum: SpectrumMetrics | null;
}

export interface ProcessUploadOptions {
  mapping?: ColumnMapping;
  timeScale?: number;
  maxPlotPoints?: number;
  uMax?: number;
}

export interface ProcessUploadResult {
  ok: boolean;
  processed: ProcessedRun | null;
  report: QualityReport;
  suggestedMapping: ColumnMapping;
}

export type Role = 'STUDENT' | 'INSTRUCTOR';

export interface Actor {
  userId: string;
  role: Role;
  groupIds: string[];
}

export type PolicyAction =
  | 'group:update'
  | 'group:leave'
  | 'run:update'
  | 'comment:delete'
  | 'task:create'
  | 'task:update'
  | 'task:delete'
  | 'group:create'
  | 'group:join'
  | 'run:create'
  | 'run:read'
  | 'run:review'
  | 'run:delete'
  | 'comment:create';

export interface PolicyContext {
  runGroupId?: string;
  authorId?: string;
}
