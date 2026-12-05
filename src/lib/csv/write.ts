export function toCsv(columns: string[], rows: Array<Array<string | number | null>>,
  opts: { delimiter?: ',' | ';'; decimal?: '.' | ','; bom?: boolean } = {}): string {
  const delimiter = opts.delimiter ?? ',', decimal = opts.decimal ?? '.';
  const cell = (v: string | number | null): string => {
    let s = v === null || (typeof v === 'number' && !Number.isFinite(v)) ? '' : String(v);
    if (typeof v === 'number' && decimal === ',') s = s.replace('.', ',');
    if (typeof v === 'string' && /^(?:[\t\r\n]|\s*[=+@-])/.test(s)) s = "'" + s;
    return s.includes(delimiter) || /["\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return (opts.bom ? '\uFEFF' : '') + [columns, ...rows].map(row => row.map(cell).join(delimiter)).join('\r\n') + '\r\n';
}
