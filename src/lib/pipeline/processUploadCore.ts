import type { ColumnMapping, ControlMetrics, ControlOptions, MetricNote, QualityReport, Series, StepMetrics, StepOptions, TaskSchema, TrackingMetrics } from '@/lib/types';
import { parseCsv, type CsvParseOptions } from '@/lib/csv/parse';
import { buildSeries, suggestMapping } from '@/lib/csv/mapping';
import { addIssue } from '@/lib/csv/issues';

export interface PipelineOptions {
  mapping?: ColumnMapping; timeScale?: number; angleScale?: number; uMax?: number;
  maxPlotPoints?: number; parseOptions?: CsvParseOptions;
}
export interface MetricsAdapter<Spectrum> {
  step: (series: Series, opts: StepOptions) => StepMetrics;
  tracking: (series: Series) => TrackingMetrics;
  control: (series: Series, opts: ControlOptions) => ControlMetrics;
  spectrum: (series: Series) => Spectrum;
  indices: (series: Series, limit: number) => number[];
}
export interface PipelineRun<Spectrum> {
  mode: TaskSchema['mode']; fullLength: number; plotSeries: Series;
  step: StepMetrics | null; tracking: TrackingMetrics | null;
  control: ControlMetrics | null; spectrum: Spectrum | null; notes: MetricNote[];
}
export interface PipelineResult<Spectrum> {
  ok: boolean; processed: (PipelineRun<Spectrum> & { mapping: ColumnMapping }) | null;
  report: QualityReport; suggestedMapping: ColumnMapping;
}
export function validJson(value: unknown): boolean {
  if (typeof value === 'number') return Number.isFinite(value);
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
  if (Array.isArray(value)) return value.every(validJson);
  if (typeof value === 'object') return Object.getPrototypeOf(value) === Object.prototype && Object.values(value).every(validJson);
  return false;
}
function plot(series: Series, indices: number[]): Series {
  const result: Series = { t: indices.map(i => series.t[i]) };
  for (const k of ['ref', 'y', 'u', 'e'] as const) {
    const values = series[k];
    if (values) result[k] = indices.map(i => values[i]);
  }
  return result;
}

export function analyzeSeries<Spectrum>(series: Series, mode: TaskSchema['mode'],
  metrics: MetricsAdapter<Spectrum>, opts: PipelineOptions): PipelineRun<Spectrum> {
  const n = series.t.length;
  const notes: MetricNote[] = [];
  let step: StepMetrics | null = null, tracking: TrackingMetrics | null = null;
  if (mode === 'STEP') {
    const options: StepOptions = {};
    if (!series.ref && series.y) {
      const tail = series.y.slice(-Math.ceil(n / 10));
      options.finalValue = tail.reduce((sum, x) => sum + x / tail.length, 0);
      notes.push({ code: 'FINAL_VALUE_ESTIMATED', message: 'Giá trị cuối được ước lượng từ 10% mẫu cuối vì thiếu tín hiệu đặt.' });
    }
    step = metrics.step(series, options);
    if (notes.length) step = { ...step, notes: [...step.notes, ...notes] };
  } else {
    tracking = metrics.tracking(series);
  }
  const control = series.u ? metrics.control(series, opts.uMax === undefined ? {} : { uMax: opts.uMax }) : null;
  const spectrum = series.u ? metrics.spectrum(series) : null;
  const limit = Number.isFinite(opts.maxPlotPoints) ? Math.max(1, Math.floor(opts.maxPlotPoints!)) : 2000;
  let plotSeries = series;
  if (n > limit) {
    const indices = limit === 1 ? [0] : limit === 2 ? [0, n - 1] : metrics.indices(series, limit);
    if (!indices.length || indices.length > limit || indices.some((i, j) =>
      !Number.isInteger(i) || i < 0 || i >= n || (j > 0 && i <= indices[j - 1]))) {
      throw new Error('Chỉ số mẫu vẽ nằm ngoài phạm vi.');
    }
    plotSeries = plot(series, indices);
  }
  const run = { mode, fullLength: n, plotSeries, step, tracking, control, spectrum, notes };
  if (!validJson(run)) throw new Error('Kết quả phân tích chứa giá trị không hợp lệ.');
  return run;
}

export function processUploadCore<Spectrum>(text: string, schema: TaskSchema, metrics: MetricsAdapter<Spectrum>,
  opts: PipelineOptions = {}): PipelineResult<Spectrum> {
  const parsed = parseCsv(text, opts.parseOptions);
  const suggestedMapping = suggestMapping(parsed.header, schema);
  const mapping = opts.mapping ?? suggestedMapping;
  const { series, report } = buildSeries(parsed, mapping, schema, opts);
  const failure = () => ({ ok: false, processed: null, report, suggestedMapping });
  if (!series) return failure();
  if (schema.mode === 'STEP' && !series.y) addIssue(report, 'MISSING_COLUMN', 'error', undefined, 'y');
  if (schema.mode === 'TRACKING' && !series.e) addIssue(report, 'MISSING_COLUMN', 'error', undefined, 'e');
  if (!report.ok) return failure();
  try {
    const processed = analyzeSeries(series, schema.mode, metrics, opts);
    return { ok: true, processed: { ...processed, mapping }, report, suggestedMapping };
  } catch {
    addIssue(report, 'ANALYSIS_FAILED', 'error');
    return failure();
  }
}
