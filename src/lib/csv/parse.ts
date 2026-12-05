import type { ParsedCsv, QualityReport } from '@/lib/types';
import { records, detectDelimiter, detectDecimal, numberCell } from '@/lib/csv/records';
import { addIssue } from '@/lib/csv/issues';

export interface CsvParseOptions {
  delimiter?: ',' | ';' | '\t' | 'auto';
  decimal?: '.' | ',' | 'auto';
  maxBytes?: number;
  maxRows?: number;
  hasHeader?: boolean | 'auto';
}
export const originalRows = Symbol('originalCsvRows');
export type ParsedWithRows = ParsedCsv & { [originalRows]?: number[] };

export function parseCsv(text: string, opts: CsvParseOptions = {}): ParsedCsv {
  const maxBytes = opts.maxBytes ?? 5_000_000, maxRows = opts.maxRows ?? 200_000;
  const report: QualityReport = { ok: true, rowsRead: 0, rowsKept: 0, rowsDropped: 0,
    delimiter: opts.delimiter && opts.delimiter !== 'auto' ? opts.delimiter : ',',
    decimal: opts.decimal && opts.decimal !== 'auto' ? opts.decimal : '.',
    hasBOM: text.startsWith('\uFEFF'), timeUnitGuess: 'unknown', issues: [] };
  const result: ParsedWithRows = { header: [], data: [], report };
  const lines: number[] = [];
  Object.defineProperty(result, originalRows, { value: lines, enumerable: false });
  if (text.length > maxBytes || new TextEncoder().encode(text).length > maxBytes) {
    addIssue(report, 'TOO_LARGE', 'error'); return result;
  }
  if (report.hasBOM) { text = text.slice(1); addIssue(report, 'BOM_STRIPPED', 'info'); }
  if (!text.trim()) { addIssue(report, 'EMPTY_FILE', 'error'); return result; }
  if (!opts.delimiter || opts.delimiter === 'auto') {
    report.delimiter = detectDelimiter(text); addIssue(report, 'DELIMITER_DETECTED', 'info');
  }
  if (!opts.decimal || opts.decimal === 'auto') {
    report.decimal = detectDecimal(text, report.delimiter);
    if (report.decimal === ',') addIssue(report, 'DECIMAL_COMMA_DETECTED', 'info');
  }
  const badRows: number[] = [], lengthRows: number[] = [];
  let badCount = 0, mismatchCount = 0, initialized = false;
  for (const row of records(text, report.delimiter)) {
    const cells = row.cells;
    if (!row.malformed && cells.every(c => !c.trim())) continue;
    if (!initialized) {
      initialized = true;
      while (cells.length > 1 && !cells[cells.length - 1].trim()) cells.pop();
      const header = opts.hasHeader === true || ((opts.hasHeader === undefined || opts.hasHeader === 'auto') &&
        !row.malformed && cells.every(c => c.trim() && !Number.isFinite(numberCell(c, report.decimal)) && /\p{L}/u.test(c) && !/^(nan|[+-]?inf(?:inity)?)$/i.test(c.trim())));
      result.header = cells.map((c, i) => header ? c.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim().slice(0, 64) || `col${i + 1}` : `col${i + 1}`);
      result.data = result.header.map(() => []);
      if (header) continue;
      addIssue(report, 'NO_HEADER', 'warning');
    }
    report.rowsRead++;
    if (report.rowsRead > maxRows) {
      result.header = []; result.data = []; lines.length = 0;
      report.rowsKept = 0; report.rowsDropped = report.rowsRead;
      addIssue(report, 'TOO_MANY_ROWS', 'error'); return result;
    }
    while (cells.length > result.header.length && !cells[cells.length - 1].trim()) cells.pop();
    if (row.malformed || cells.length !== result.header.length) {
      mismatchCount++; if (lengthRows.length < 20) lengthRows.push(row.line); continue;
    }
    let bad = false;
    for (let c = 0; c < cells.length; c++) {
      const n = numberCell(cells[c], report.decimal);
      result.data[c].push(n); if (!Number.isFinite(n)) bad = true;
    }
    if (bad) { badCount++; if (badRows.length < 20) badRows.push(row.line); }
    lines.push(row.line);
  }
  report.rowsKept = lines.length; report.rowsDropped = mismatchCount;
  if (mismatchCount) addIssue(report, 'ROW_LENGTH_MISMATCH', 'warning', lengthRows);
  if (badCount) addIssue(report, 'NON_NUMERIC_CELL', 'warning', badRows);
  if (!report.rowsRead) addIssue(report, 'EMPTY_FILE', 'error');
  else if (report.rowsKept < 10) addIssue(report, 'TOO_FEW_ROWS', 'error');
  return result;
}
