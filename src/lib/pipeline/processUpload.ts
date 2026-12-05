import type { ProcessUploadOptions, ProcessUploadResult, TaskSchema } from '@/lib/types';
import { analyzeControl, analyzeSpectrum, analyzeStep, analyzeTracking, pickIndicesMinMax } from '@/lib/metrics';
import { processUploadCore, type MetricsAdapter, type PipelineOptions } from '@/lib/pipeline/processUploadCore';

const SIGNAL_KEYS = ['ref', 'y', 'u', 'e'] as const;

export const ai2: MetricsAdapter<ReturnType<typeof analyzeSpectrum>> = {
  step: (s, opts) => analyzeStep(s.t, s.y!, s.ref ?? opts.finalValue ?? s.y!.at(-1)!, opts),
  tracking: s => analyzeTracking(s.t, s.e!, s.t.map(() => 0)),
  control: (s, opts) => analyzeControl(s.t, s.u!, opts),
  spectrum: s => analyzeSpectrum(s.t, s.u!),
  indices: (s, limit) => pickIndicesMinMax(s.t, SIGNAL_KEYS.flatMap(k => (s[k] ? [s[k]] : [])) as number[][], limit),
};

export function processUpload(text: string, schema: TaskSchema, opts?: ProcessUploadOptions & Pick<PipelineOptions, 'parseOptions'>): ProcessUploadResult {
  return processUploadCore(text, schema, ai2, opts);
}
