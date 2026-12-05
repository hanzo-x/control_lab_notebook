import type { JointColumns, JointInput, ParsedCsv, QualityReport, TaskSchema } from '@/lib/types';
import { buildSeries } from '@/lib/csv/mapping';
import { addIssue } from '@/lib/csv/issues';
import { originalRows, type ParsedWithRows } from '@/lib/csv/parse';

type Pair = { ref: string[]; y: string[] };
const formats = [
  /^q([1-6])[-_](desired|measured|ref|y)$/,
  /^joint([1-6])[-_](des|meas)$/,
  /^theta([1-6])(?:_(d))?$/,
];

function candidates(header: string[]): Map<number, Pair> {
  const groups = new Map<number, Pair>();
  for (const column of header) {
    const name = column.trim().toLowerCase().replace(/\s*\([^()]*\)$/, '');
    for (const pattern of formats) {
      const match = pattern.exec(name);
      if (!match) continue;
      const index = Number(match[1]);
      const pair = groups.get(index) ?? { ref: [], y: [] };
      const role = ['desired', 'ref', 'des', 'd'].includes(match[2]) ? 'ref' : 'y';
      pair[role].push(column);
      groups.set(index, pair);
      break;
    }
  }
  return groups;
}

export function detectJoints(header: string[]): JointColumns[] {
  const joints: JointColumns[] = [];
  for (const [index, pair] of [...candidates(header)].sort(([a], [b]) => a - b)) {
    if (pair.ref.length === 1 && pair.y.length === 1) {
      joints.push({ name: 'q' + index, ref: pair.ref[0], y: pair.y[0] });
    }
  }
  return joints;
}

export function buildJointSeries(parsed: ParsedCsv, joints: JointColumns[], timeColumn: string,
  opts: { timeScale?: number; angleScale?: number } = {}): { joints: JointInput[]; report: QualityReport } {
  const report: QualityReport = { ...parsed.report, issues: [...parsed.report.issues] };
  const fail = () => ({ joints: [], report });
  if (!parsed.header.length) return fail();
  const timeIndex = parsed.header.indexOf(timeColumn);
  if (timeIndex < 0) addIssue(report, 'MISSING_COLUMN', 'error', undefined, 'time');
  for (const [id, pair] of candidates(parsed.header)) {
    for (const role of ['ref', 'y'] as const) {
      if (pair[role].length !== 1) {
        addIssue(report, pair[role].length ? 'AMBIGUOUS_COLUMN' : 'MISSING_COLUMN', 'error', undefined, 'q' + id + '.' + role);
      }
    }
  }
  if (!joints.length && report.ok) addIssue(report, 'MISSING_COLUMN', 'error', undefined, 'ref/y');
  const jointIndexes: Array<{ ref: number; y: number }> = [];
  for (const joint of joints) {
    const ref = parsed.header.indexOf(joint.ref), y = parsed.header.indexOf(joint.y);
    if (ref < 0) addIssue(report, 'MISSING_COLUMN', 'error', undefined, joint.ref);
    if (y < 0) addIssue(report, 'MISSING_COLUMN', 'error', undefined, joint.y);
    jointIndexes.push({ ref, y });
  }
  if (!joints.length || report.issues.some(i => i.code === 'MISSING_COLUMN' || i.code === 'AMBIGUOUS_COLUMN')) return fail();

  const data = [...parsed.data];
  const angleScale = opts.angleScale ?? 1;
  data[timeIndex] = parsed.data[timeIndex].map((t, row) => {
    for (const joint of jointIndexes) {
      const ref = data[joint.ref][row] * angleScale;
      const y = data[joint.y][row] * angleScale;
      if (!Number.isFinite(ref - y)) return NaN;
    }
    return t;
  });
  const aligned: ParsedWithRows = { ...parsed, data, [originalRows]: (parsed as ParsedWithRows)[originalRows] };
  const schema: TaskSchema = { mode: 'TRACKING', columns: [
    { role: 'time', required: true }, { role: 'ref', required: true, unit: 'rad' },
    { role: 'y', required: true, unit: 'rad' },
  ] };
  const result: JointInput[] = [];
  const keys = new Set<string>();
  const parseKeys = new Set(parsed.report.issues.map(i => JSON.stringify(i)));
  for (const joint of joints) {
    const mapping = { time: timeColumn, ref: joint.ref, y: joint.y };
    const run = buildSeries(aligned, mapping, schema, opts);
    report.ok &&= run.report.ok;
    report.rowsKept = run.report.rowsKept;
    report.rowsDropped = run.report.rowsDropped;
    report.timeUnitGuess = run.report.timeUnitGuess;
    for (const issue of run.report.issues) {
      const key = JSON.stringify(issue);
      if (!keys.has(key) && !parseKeys.has(key)) { report.issues.push(issue); keys.add(key); }
    }
    if (run.series) result.push({ name: joint.name, series: run.series });
  }
  return { joints: report.ok ? result : [], report };
}
