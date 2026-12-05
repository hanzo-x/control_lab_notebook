export type Delimiter = ',' | ';' | '\t';
export interface RecordRow { cells: string[]; line: number; malformed: boolean }

export function* records(text: string, delimiter: Delimiter): Generator<RecordRow> {
  let cells: string[] = [], cell = '', quoted = false, closed = false;
  let line = 1, start = 1, malformed = false, whitespaceOnly = true;
  for (let i = 0; i <= text.length; i++) {
    const c = text[i];
    if (i === text.length) {
      if (quoted) malformed = true;
      if (cell.trim() || cells.length || malformed || closed) yield { cells: [...cells, cell], line: start, malformed };
      break;
    }
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else { quoted = false; closed = true; }
      } else {
        cell += c;
        if (c === '\n' || (c === '\r' && text[i + 1] !== '\n')) line++;
      }
    } else if (c === delimiter) {
      cells.push(cell); cell = ''; closed = false; whitespaceOnly = true;
    } else if (c === '\r' || c === '\n') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      if (cells.length || cell.trim() || malformed || closed) yield { cells: [...cells, cell], line: start, malformed };
      cells = []; cell = ''; malformed = false; closed = false; whitespaceOnly = true; start = ++line;
    } else if (c === '"' && !closed && whitespaceOnly) {
      cell = ''; quoted = true;
    } else {
      if (whitespaceOnly && c.trim()) whitespaceOnly = false;
      if ((closed && c.trim()) || c === '"') malformed = true;
      cell += c;
    }
  }
}

export function detectDelimiter(text: string): Delimiter {
  let best: Delimiter = ',', bestScore = -1;
  for (const delimiter of [',', ';', '\t'] as const) {
    const widths = new Map<number, number>();
    let n = 0;
    for (const row of records(text, delimiter)) {
      let width = row.cells.length;
      if (width > 1 && !row.cells[width - 1].trim()) width--;
      if (width > 1) widths.set(width, (widths.get(width) ?? 0) + 1);
      if (++n >= 12) break;
    }
    let score = 0;
    for (const [width, count] of widths) score = Math.max(score, count / Math.max(n, 1) * 100 + Math.min(width, 30) / 30);
    if (delimiter !== ',' && score > 0) score += 2;
    if (score > bestScore) { best = delimiter; bestScore = score; }
  }
  return best;
}

export function numberCell(cell: string, decimal: '.' | ','): number {
  const s = cell.trim();
  const normalized = decimal === ',' ? s.replace(',', '.') : s;
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(normalized)) return NaN;
  if (decimal === ',' && s.includes('.')) return NaN;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : NaN;
}

export function detectDecimal(text: string, delimiter: Delimiter): '.' | ',' {
  let commas = 0, dots = 0, n = 0;
  for (const row of records(text, delimiter)) {
    for (const cell of row.cells) {
      if (cell.includes(',') && Number.isFinite(numberCell(cell, ','))) commas++;
      if (cell.includes('.') && Number.isFinite(numberCell(cell, '.'))) dots++;
    }
    n++;
    if (n >= 32 && (commas || dots)) break;
  }
  return commas > dots ? ',' : '.';
}
