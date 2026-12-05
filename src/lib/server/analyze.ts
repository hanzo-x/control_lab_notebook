import { addIssue } from '@/lib/csv/issues';
import { parseCsv } from '@/lib/csv/parse';
import { flattenMetrics, metricNotes } from '@/lib/domain/metrics';
import { MAX_CSV_BYTES, MAX_PLOT_POINTS } from '@/lib/limits';
import { processUpload } from '@/lib/pipeline/processUpload';
import type { ColumnMapping, QualityReport, TaskSchema } from '@/lib/types';
import type { PreviewData, StoredRun } from '@/lib/upload-types';

interface AnalyzeOptions {
  mapping?: ColumnMapping;
  timeScale?: number;
  fileName?: string;
}

export function analyzeUpload(text: string, schema: TaskSchema, options: AnalyzeOptions = {}): { preview: PreviewData; stored: StoredRun | null } {
  const parseOptions = { maxBytes: MAX_CSV_BYTES };
  const header = parseCsv(text, parseOptions).header;
  let result;
  try {
    result = processUpload(text, schema, {
      mapping: options.mapping, timeScale: options.timeScale, maxPlotPoints: MAX_PLOT_POINTS, parseOptions,
    });
  } catch {
    const report: QualityReport = {
      ok: false, rowsRead: 0, rowsKept: 0, rowsDropped: 0, delimiter: ',', decimal: '.', hasBOM: false, timeUnitGuess: 'unknown', issues: [],
    };
    addIssue(report, 'ANALYSIS_FAILED', 'error');
    return { preview: { ok: false, report, header, suggestedMapping: {}, mapping: options.mapping ?? {}, preview: null }, stored: null };
  }

  const { processed, report, suggestedMapping } = result;
  if (!result.ok || !processed) {
    return { preview: { ok: false, report, header, suggestedMapping, mapping: options.mapping ?? suggestedMapping, preview: null }, stored: null };
  }

  const metrics = { step: processed.step, tracking: processed.tracking, control: processed.control, spectrum: processed.spectrum };
  const stored: StoredRun = {
    series: processed.plotSeries,
    fullLength: processed.fullLength,
    metrics,
    quality: report,
    params: { mapping: processed.mapping, timeScale: options.timeScale ?? 1, ...(options.fileName ? { fileName: options.fileName } : {}) },
  };
  return {
    stored,
    preview: {
      ok: true, report, header, suggestedMapping, mapping: processed.mapping,
      preview: {
        fullLength: processed.fullLength, series: processed.plotSeries, ...metrics,
        metrics: flattenMetrics(metrics), notes: metricNotes(metrics),
      },
    },
  };
}
