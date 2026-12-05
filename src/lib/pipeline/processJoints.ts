import type { MultiJointMetrics, ProcessedRun } from '@/lib/types';
import { analyzeJoints } from '@/lib/metrics';
import { parseCsv } from '@/lib/csv/parse';
import { addIssue } from '@/lib/csv/issues';
import { suggestMapping } from '@/lib/csv/mapping';
import { detectJoints, buildJointSeries } from '@/lib/csv/joints';
import { analyzeSeries, validJson, type PipelineOptions } from '@/lib/pipeline/processUploadCore';
import { ai2 } from '@/lib/pipeline/processUpload';

type JointOptions = Pick<PipelineOptions, 'timeScale' | 'angleScale' | 'maxPlotPoints' | 'parseOptions'> & { timeColumn?: string };

export function processJointsUpload(text: string, opts: JointOptions = {}) {
  const parsed = parseCsv(text, opts.parseOptions);
  const guess = suggestMapping(parsed.header, { mode: 'TRACKING', columns: [{ role: 'time', required: true }] });
  const timeColumn = opts.timeColumn ?? guess.time ?? '';
  const columns = detectJoints(parsed.header);
  const built = buildJointSeries(parsed, columns, timeColumn, opts);
  const report = built.report;
  const empty: MultiJointMetrics = { perJoint: [], worstJointByRmse: null, rmseOverall: null };
  const failed = () => ({ ok: false, joints: [] as Array<{name: string; processed: ProcessedRun}>, multi: empty, report });
  if (!report.ok || !built.joints.length) return failed();
  try {
    const multi: MultiJointMetrics = analyzeJoints(built.joints);
    if (!validJson(multi)) throw new Error('Chỉ số nhiều khớp không hữu hạn.');
    const joints = built.joints.map(j => {
      const pair = columns.find(c => c.name === j.name);
      const mapping = { time: timeColumn, ref: pair?.ref ?? null, y: pair?.y ?? null };
      return { name: j.name, processed: { ...analyzeSeries(j.series, 'TRACKING', ai2, opts), mapping } satisfies ProcessedRun };
    });
    return { ok: true, joints, multi, report };
  } catch {
    addIssue(report, 'ANALYSIS_FAILED', 'error');
    return failed();
  }
}
