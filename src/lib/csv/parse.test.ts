import { describe, it, expect } from 'vitest';
import { parseCsv } from '@/lib/csv/parse';
import { toCsv } from '@/lib/csv/write';

const clean = 'time,y\n' + Array.from({ length: 12 }, (_, i) => `${i / 10},${i}`).join('\n');
const codes = (s: string, opts?: Parameters<typeof parseCsv>[1]) => parseCsv(s, opts).report.issues.map(i => i.code);
describe('parseCsv', () => {
  it('EMPTY_FILE: rỗng', () => expect(codes('')).toContain('EMPTY_FILE'));
  it('EMPTY_FILE: chỉ tiêu đề', () => expect(codes('time,y')).toContain('EMPTY_FILE'));
  it('TOO_FEW_ROWS', () => expect(codes('time,y\n0,1')).toContain('TOO_FEW_ROWS'));
  it('TOO_LARGE', () => expect(codes(clean, { maxBytes: 5 })).toContain('TOO_LARGE'));
  it('TOO_LARGE tính byte UTF-8', () => expect(codes('đđ', { maxBytes: 3 })).toContain('TOO_LARGE'));
  it('TOO_MANY_ROWS', () => expect(codes(clean, { maxRows: 11 })).toContain('TOO_MANY_ROWS'));
  it('NO_HEADER', () => { const p = parseCsv('0,1\n1,2'); expect(p.header).toEqual(['col1', 'col2']); expect(p.report.issues.map(i => i.code)).toContain('NO_HEADER'); });
  it('NON_NUMERIC_CELL giữ NaN và số dòng vật lý', () => { const p = parseCsv(clean + '\n\n1.2,NaN'); expect(p.data[1].at(-1)).toBeNaN(); expect(p.report.issues.find(i => i.code === 'NON_NUMERIC_CELL')?.rows).toEqual([15]); });
  it('NON_NUMERIC_CELL ở bước đọc luôn là cảnh báo (mức lỗi do bước ghép cột quyết định)', () => { const p = parseCsv(clean + '\n1.2,a\n1.3,b\n1.4,inf\n1.5,d'); expect(p.report.ok).toBe(true); expect(p.report.issues.find(i => i.code === 'NON_NUMERIC_CELL')?.level).toBe('warning'); });
  it('dòng chỉ có dấu ngăn ",," bị bỏ qua, không tính là ô hỏng', () => { const p = parseCsv(clean + '\n,\n,\n1.2,3'); expect(p.report.issues.map(i => i.code)).not.toContain('NON_NUMERIC_CELL'); expect(p.report.rowsKept).toBe(13); });
  it('NON_NUMERIC_CELL đúng 20% vẫn cảnh báo', () => { const p = parseCsv(clean + '\n1.2,a\n1.3,b\n1.4,c'); expect(p.report.issues.find(i => i.code === 'NON_NUMERIC_CELL')?.level).toBe('warning'); });
  it('ROW_LENGTH_MISMATCH', () => { const p = parseCsv(clean + '\n1.2'); expect(p.report.rowsDropped).toBe(1); expect(p.report.issues.map(i => i.code)).toContain('ROW_LENGTH_MISMATCH'); });
  it('DELIMITER_DETECTED', () => expect(codes(clean)).toContain('DELIMITER_DETECTED'));
  it('DECIMAL_COMMA_DETECTED', () => expect(codes('time;y\n0,5;2,5')).toContain('DECIMAL_COMMA_DETECTED'));
  it('BOM_STRIPPED', () => expect(codes('\uFEFF' + clean)).toContain('BOM_STRIPPED'));
  it('dữ liệu sạch chỉ định dấu: không có bất kỳ issue', () => expect(codes(clean, { delimiter: ',', decimal: '.', hasHeader: true })).toEqual([]));
  it('CRLF, nháy, dấu thừa, khoa học', () => { const p = parseCsv(' "Time (s)" , "y" ,\r\n"1e-3", "1.5E+02",\r\n'); expect(p.header).toEqual(['Time (s)', 'y']); expect(p.data).toEqual([[0.001], [150]]); });
  it('dấu ngăn trong nháy và nháy kép', () => expect(parseCsv('"t, sec","y ""test"""\n1,2').header).toEqual(['t, sec', 'y "test"']));
  it('ô nháy nhiều dòng giữ số dòng lỗi', () => { const p = parseCsv(clean + '\n"a\nb",2\n1.3,abc'); expect(p.report.issues.find(i => i.code === 'NON_NUMERIC_CELL')?.rows).toEqual([14, 16]); });
  it('tên cột tối đa 64 và bỏ ký tự điều khiển', () => expect(parseCsv('t\u0001' + 'a'.repeat(70) + ',y\n1,2').header[0]).toBe('t' + 'a'.repeat(63)));
  for (const input of ['', '\n\n', '\x00\xff\x00', '1\n2', 'time,y\n"1,2']) it(`không ném lỗi: ${JSON.stringify(input)}`, () => { expect(() => parseCsv(input)).not.toThrow(); });
  const data = Array.from({ length: 25 }, (_, i) => [i / 37, Math.sin(i)]);
  for (const [delimiter, decimal, bom] of [[',', '.', false], [';', ',', false], ['\t', '.', false], [',', '.', true]] as const) {
    it(`vòng khứ hồi ${JSON.stringify([delimiter, decimal, bom])}`, () => {
      const format = (v: number) => decimal === ',' ? String(v).replace('.', ',') : String(v);
      const text = delimiter === '\t' ? 'time\ty\n' + data.map(r => r.map(format).join('\t')).join('\n') : toCsv(['time', 'y'], data, { delimiter, decimal, bom });
      const p = parseCsv(text); expect(p.report.ok).toBe(true); expect(p.report.delimiter).toBe(delimiter);
      data.forEach((r, i) => r.forEach((v, j) => expect(Math.abs(p.data[j][i] - v)).toBeLessThan(1e-9)));
    });
  }
  it('200.000 dòng', () => { const text = 'time,y\n' + Array.from({ length: 200000 }, (_, i) => `${i},${i % 100}`).join('\n'); const start = performance.now(); const p = parseCsv(text); console.log('parse 200.000:', (performance.now() - start).toFixed(1), 'ms'); expect(p.report.ok).toBe(true); expect(p.report.rowsKept).toBe(200000); });
});

it('tối đa 20 số dòng lỗi vật lý, vẫn đếm hết dòng', () => {
  const parsed = parseCsv('time,y\n'+Array.from({length:25},(_,i)=>i+',NaN').join('\n'));
  expect(parsed.report.rowsRead).toBe(25);
  expect(parsed.report.issues.find(i=>i.code==='NON_NUMERIC_CELL')?.rows).toEqual(Array.from({length:20},(_,i)=>i+2));
});
it('dòng cuối chỉ có khoảng trắng được bỏ qua', () => {
  expect(parseCsv(clean+'\n   ').report.rowsRead).toBe(12);
});
it('dấu thập phân chỉ xuất hiện sau 50 mẫu nguyên', () => {
  const text = ['time;y', ...Array.from({length:50},(_,i)=>i+';0'), '50;0,5'].join('\n');
  expect(parseCsv(text).data[1].at(-1)).toBe(0.5);
});
