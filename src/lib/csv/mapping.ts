import type { ColumnMapping, ColumnRoleKey, ParsedCsv, QualityReport, Series, TaskSchema, SignalKey } from '@/lib/types';
import { originalRows, type ParsedWithRows } from '@/lib/csv/parse';
import { addIssue } from '@/lib/csv/issues';
import { median } from '@/lib/stats/median';
import { checkSampling, checkSignals } from '@/lib/csv/quality';

const aliases: Record<ColumnRoleKey, string[]> = {
  time: ['time', 't', 'thoi gian', 'time ms', 't ms', 'time s'],
  ref: ['ref', 'r', 'reference', 'desired', 'q1-desired', 'q1_ref'],
  y: ['y', 'output', 'measured', 'q1-measured', 'q1_y'],
  u: ['u', 'control', 'control input'], e: ['e', 'error', 'tracking error', 'tracking error 1'],
};
const normalize = (s: string): string => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/[\s_-]/g, '');

export function suggestMapping(header: string[], schema: TaskSchema): ColumnMapping {
  const mapping: ColumnMapping = {}, used = new Set<number>();
  const names = header.map(normalize);
  for (const col of schema.columns) {
    const candidates = [...(col.aliases ?? []), col.role, ...aliases[col.role]].map(normalize);
    const index = candidates.map(a => names.findIndex((n, i) => n === a && !used.has(i))).find(i => i >= 0);
    mapping[col.role] = index === undefined ? null : header[index];
    if (index !== undefined) used.add(index);
  }
  return mapping;
}

export function buildSeries(parsed: ParsedCsv, mapping: ColumnMapping, schema: TaskSchema,
  opts: { timeScale?: number; angleScale?: number } = {}): { series: Series | null; report: QualityReport } {
  const report: QualityReport = { ...parsed.report, issues: parsed.report.issues.map(i => ({ ...i, ...(i.rows ? { rows: [...i.rows] } : {}) })) };
  const indexes: Partial<Record<ColumnRoleKey, number>> = {};
  const required = new Set<ColumnRoleKey>(['time', ...schema.columns.filter(c => c.required).map(c => c.role)]);
  const roles = ['time', 'ref', 'y', 'u', 'e'] as const;
  for (const role of roles) {
    const name = mapping[role];
    const index = typeof name === 'string' ? parsed.header.indexOf(name) : -1;
    if (index >= 0 && parsed.header.lastIndexOf(name!) !== index) {
      addIssue(report, 'AMBIGUOUS_COLUMN', 'error', undefined, name!);
      return { series: null, report };
    }
    if (index >= 0 && parsed.data[index]) indexes[role] = index;
  }
  for (const role of required) {
    const derivedError = role === 'e' && indexes.ref !== undefined && indexes.y !== undefined;
    if (indexes[role] === undefined && !derivedError) addIssue(report, 'MISSING_COLUMN', 'error', undefined, role);
  }
  if (indexes.time === undefined || report.issues.some(i => i.code === 'MISSING_COLUMN')) return { series: null, report };
  const timeScale = opts.timeScale ?? 1, angleScale = opts.angleScale ?? 1;
  if (!Number.isFinite(timeScale) || timeScale <= 0 || !Number.isFinite(angleScale) || angleScale <= 0) {
    addIssue(report, 'INVALID_SCALE', 'error'); return { series: null, report };
  }
  const parseLevel = report.issues.findIndex(i => i.code === 'NON_NUMERIC_CELL' && !i.column);
  if (parseLevel >= 0) report.issues.splice(parseLevel, 1);
  const sourceRows = (parsed as ParsedWithRows)[originalRows];
  const line = (i: number) => sourceRows?.[i] ?? i + (report.issues.some(x => x.code === 'NO_HEADER') ? 1 : 2);
  const series: Series = { t: [] };
  const signals = ['ref', 'y', 'u', 'e'] as const;
  for (const k of signals) if (indexes[k] !== undefined) series[k] = [];
  if (series.ref && series.y) series.e = [];
  const needed = new Set(required);
  if (needed.has('e') && series.ref && series.y) { needed.add('ref'); needed.add('y'); needed.delete('e'); }
  const badOptional = new Set<SignalKey>(), duplicates: number[] = [], backwards: number[] = [];
  const keptLines: number[] = [], overflow: number[] = [], nonNumericRows: number[] = [];
  let nonNumeric = 0;
  let lastRawTime = 0;
  let rawPeak = 0;
  const originalTime = parsed.data[indexes.time];
  const value = (k: ColumnRoleKey, i: number): number => {
    const ix = indexes[k];
    const raw = ix === undefined ? NaN : parsed.data[ix][i];
    return raw * (k === 'time' ? timeScale : k === 'u' ? 1 : angleScale);
  };
  const requiredRoles = [...needed];
  for (let i = 0; i < originalTime.length; i++) {
    const missing = requiredRoles.find(k => !Number.isFinite(value(k, i)));
    if (missing !== undefined) {
      if (Number.isFinite(parsed.data[indexes[missing]!][i])) { if (overflow.length < 20) overflow.push(line(i)); }
      else { nonNumeric++; if (nonNumericRows.length < 20) nonNumericRows.push(line(i)); }
      continue;
    }
    const t = value('time', i), prev = series.t.at(-1);
    if (prev !== undefined && t === prev) { if (duplicates.length < 20) duplicates.push(line(i)); continue; }
    if (prev !== undefined && (t < prev || !Number.isFinite(t - prev))) { if (backwards.length < 20) backwards.push(line(i)); continue; }
    const ref = value('ref', i), y = value('y', i);
    if (required.has('e') && series.ref && series.y && !Number.isFinite(ref - y)) {
      if (overflow.length < 20) overflow.push(line(i));
      continue;
    }
    if (indexes.y !== undefined) rawPeak = Math.max(rawPeak, Math.abs(parsed.data[indexes.y][i]));
    series.t.push(t); lastRawTime = originalTime[i]; keptLines.push(line(i));
    for (const k of signals) {
      const arr = series[k]; if (!arr) continue;
      const v = k === 'e' && series.ref && series.y ? ref - y : value(k, i);
      if (!Number.isFinite(v)) badOptional.add(k);
      arr.push(v);
    }
  }
  if (nonNumeric) addIssue(report, 'NON_NUMERIC_CELL', nonNumeric / Math.max(1, report.rowsRead) > 0.2 ? 'error' : 'warning', nonNumericRows);
  for (const k of badOptional) {
    if (required.has(k)) addIssue(report, 'NON_NUMERIC_CELL', 'error', undefined, k);
    else { delete series[k]; addIssue(report, 'NON_NUMERIC_CELL', 'warning', undefined, k); }
  }
  if (overflow.length) addIssue(report, 'NUMERIC_OVERFLOW', 'warning', overflow);
  if (duplicates.length) addIssue(report, 'TIME_DUPLICATE', 'warning', duplicates);
  if (backwards.length) addIssue(report, 'TIME_NOT_INCREASING', 'error', backwards);
  report.rowsKept = series.t.length; report.rowsDropped = report.rowsRead - report.rowsKept;
  if (series.t.length < 10 && !report.issues.some(i => i.code === 'TOO_FEW_ROWS')) addIssue(report, 'TOO_FEW_ROWS', 'error');
  const steps = series.t.slice(1).map((t, i) => t - series.t[i]);
  const dt = median(steps);
  checkSampling(report, steps, keptLines, schema.maxTimeGapFactor ?? 5, dt);
  checkSignals(report, series, keptLines, mapping.y ?? 'y', mapping.u ?? 'u',
    schema.columns.find(col => col.role === 'y')?.unit, rawPeak);
  const name = parsed.header[indexes.time];
  const ms = /(?:^|[^a-z])ms(?:$|[^a-z])/i.test(name) || (dt / timeScale >= 1 && lastRawTime >= 1000);
  report.timeUnitGuess = ms ? 'ms' : series.t.length > 1 ? 's' : 'unknown';
  if (ms && timeScale === 1) addIssue(report, 'UNIT_MS_SUSPECTED', 'warning', undefined, name);
  if (series.y?.length) {
    const scale = series.y.reduce((m, v) => Math.max(m, Math.abs(v)), 1);
    const mean = series.y.reduce((sum, v) => sum + v / scale / series.y!.length, 0);
    const sd = Math.sqrt(series.y.reduce((sum, v) => sum + (v / scale - mean) ** 2 / series.y!.length, 0));
    if (sd <= 1e-10) addIssue(report, 'FLATLINE', 'warning', undefined, mapping.y ?? 'y');
  }
  for (const col of schema.columns) {
    const arr = col.role === 'time' ? series.t : series[col.role];
    if (!arr || (col.min === undefined && col.max === undefined)) continue;
    const rows: number[] = [];
    for (let i = 0; i < arr.length && rows.length < 20; i++) if (arr[i] < (col.min ?? -Infinity) || arr[i] > (col.max ?? Infinity)) rows.push(keptLines[i]);
    if (rows.length) addIssue(report, 'OUT_OF_RANGE', 'warning', rows, mapping[col.role] ?? col.role);
  }
  return { series: report.ok ? series : null, report };
}
