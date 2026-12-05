import { describe, it, expect } from 'vitest';
import type { TaskSchema } from '@/lib/types';
import { parseCsv } from '@/lib/csv/parse';
import { suggestMapping, buildSeries } from '@/lib/csv/mapping';
const schema: TaskSchema = { mode: 'TRACKING', columns: [{ role: 'time', required: true }, { role: 'y', required: true, min: -2, max: 2 }, { role: 'ref', required: false }] };
const rows = Array.from({ length: 15 }, (_, i) => [i / 10, i / 10, 1]);
const make = (r: number[][] = rows, header = 'time,y,ref') => header + '\n' + r.map(x => x.join(',')).join('\n');
const run = (s: string, opts?: Parameters<typeof buildSeries>[3]) => { const p = parseCsv(s); return buildSeries(p, suggestMapping(p.header, schema), schema, opts); };
const codes = (s: string) => run(s).report.issues.map(i => i.code);
describe('mapping / series', () => {
  it('alias bỏ dấu, hoa thường, đơn vị', () => expect(suggestMapping(['Thời gian (s)', 'Q1_MEASURED', 'Q1-desired'], schema)).toEqual({ time: 'Thời gian (s)', y: 'Q1_MEASURED', ref: 'Q1-desired' }));
  it('Time (sec)', () => expect(suggestMapping(['Time (sec)', 'output'], schema).time).toBe('Time (sec)'));
  it('MISSING_COLUMN', () => expect(codes(make(rows.map(r => [r[0], r[2]]), 'time,ref'))).toContain('MISSING_COLUMN'));
  it('TIME_NOT_INCREASING', () => { const r = rows.map(x => [...x]); r[8][0] = 0.1; expect(codes(make(r))).toContain('TIME_NOT_INCREASING'); expect(run(make(r)).series).toBeNull(); });
  it('TIME_DUPLICATE giữ dòng đầu', () => { const r = rows.map(x => [...x]); r[8][0] = r[7][0]; const x = run(make(r)); expect(x.report.issues.map(i => i.code)).toContain('TIME_DUPLICATE'); expect(x.report.rowsDropped).toBe(1); expect(x.series?.t.length).toBe(14); });
  it('TIME_GAP', () => expect(codes(make(rows.map((r, i) => [r[0] + (i >= 8 ? 2 : 0), r[1], r[2]])))).toContain('TIME_GAP'));
  it('UNIT_MS_SUSPECTED: tiêu đề có ms thì nhắc đổi sang giây', () => { const x = run(make(rows.map(r => [r[0] * 1000, r[1], r[2]]), 'time (ms),y,ref')); expect(x.report.timeUnitGuess).toBe('ms'); expect(x.report.issues.map(i => i.code)).toContain('UNIT_MS_SUSPECTED'); });
  it('UNIT_MS_SUSPECTED: đã chọn đổi sang giây thì không nhắc lại', () => { const x = run(make(rows.map(r => [r[0] * 1000, r[1], r[2]]), 'time (ms),y,ref'), { timeScale: 0.001 }); expect(x.report.timeUnitGuess).toBe('ms'); expect(x.report.issues.map(i => i.code)).not.toContain('UNIT_MS_SUSPECTED'); expect(x.series?.t[10]).toBe(1); });
  it('NON_NUMERIC_CELL: cột chữ không được gán (ghi chú) không gây lỗi', () => { const text = 'time,y,ref,note\n' + rows.map((r, i) => r.join(',') + ',' + (i % 2 ? 'ok' : 'tốt')).join('\n'); const x = run(text); expect(x.report.issues.map(i => i.code)).not.toContain('NON_NUMERIC_CELL'); expect(x.report.ok).toBe(true); expect(x.series?.t.length).toBe(15); });
  const withBadY = (bad: number[]) => 'time,y,ref\n' + rows.map((r, i) => [r[0], bad.includes(i) ? 'abc' : r[1], r[2]].join(',')).join('\n');
  it('NON_NUMERIC_CELL: ít hơn 20% ô hỏng ở cột đã gán → cảnh báo, bỏ dòng hỏng', () => { const x = run(withBadY([2, 5])); const issue = x.report.issues.find(i => i.code === 'NON_NUMERIC_CELL'); expect(issue?.level).toBe('warning'); expect(issue?.rows).toEqual([4, 7]); expect(x.report.ok).toBe(true); expect(x.series?.t.length).toBe(13); });
  it('NON_NUMERIC_CELL: quá 20% ô hỏng ở cột đã gán → lỗi', () => { const x = run(withBadY([1, 2, 3, 4])); expect(x.report.issues.find(i => i.code === 'NON_NUMERIC_CELL')?.level).toBe('error'); expect(x.report.ok).toBe(false); });
  it('UNIT_MS_SUSPECTED: heuristic', () => expect(codes(make(rows.map(r => [r[0] * 1000, r[1], r[2]])))).toContain('UNIT_MS_SUSPECTED'));
  it('FLATLINE', () => expect(codes(make(rows.map(r => [r[0], 1, r[2]])))).toContain('FLATLINE'));
  it('OUT_OF_RANGE', () => expect(codes(make(rows.map((r, i) => [r[0], i === 9 ? 3 : r[1], r[2]])))).toContain('OUT_OF_RANGE'));
  it('sạch không có mã lỗi hay cảnh báo nào', () => expect(run(make()).report.issues.filter(i => i.level !== 'info')).toEqual([]));
  it('tính e = ref - y, không đổi parsed', () => { const p = parseCsv(make()); const original = JSON.stringify(p); const x = buildSeries(p, suggestMapping(p.header, schema), schema); expect(x.series?.e?.[3]).toBe(1 - 0.3); expect(JSON.stringify(p)).toBe(original); });
  it('bỏ NaN ở cột bắt buộc', () => { const x = run(make().replace('0.5,0.5,1', '0.5,bad,1')); expect(x.report.rowsDropped).toBe(1); expect(x.series?.t.length).toBe(14); expect(x.series?.y?.every(Number.isFinite)).toBe(true); });
  it('tín hiệu tùy chọn không hợp lệ không xuất NaN', () => { const x = run(make().replace('0.5,0.5,1', '0.5,0.5,bad')); expect(x.series?.ref).toBeUndefined(); expect(x.series?.e).toBeUndefined(); expect(x.report.rowsKept).toBe(15); });
  it('số dòng gốc sau dòng trống và dòng lỗi', () => { const r = rows.map(x => [...x]); r[8][0] = r[7][0]; const x = run(make(r).replace('0.3,0.3,1', '\nwrong\n0.3,0.3,1')); expect(x.report.issues.find(i => i.code === 'TIME_DUPLICATE')?.rows).toEqual([12]); });
  it('TOO_FEW_ROWS sau khi bỏ NaN', () => { const x = run(make(rows.slice(0, 10)).replace('0.5,0.5,1', '0.5,bad,1')); expect(x.report.issues.map(i => i.code)).toContain('TOO_FEW_ROWS'); });
});

it('lỗi >20% vẫn đếm đúng dòng bỏ vì NaN', () => {
  const damaged = make(rows).split('\n').map((s,i)=>i>0 && i<6 ? s.replace(/,[^,]+,/,',lỗi,') : s).join('\n');
  const r = run(damaged);
  expect(r.series).toBeNull(); expect(r.report.rowsDropped).toBe(5); expect(r.report.rowsKept).toBe(10);
});
it('tên cột bị trùng báo chọn lại, không lấy nhầm cột đầu', () => {
  const r = run(make(rows,'time,y,y'));
  expect(r.report.issues.map(x=>x.code)).toContain('AMBIGUOUS_COLUMN'); expect(r.series).toBeNull();
});

it('hệ số đổi đơn vị bất hợp lệ có thông báo tiếng Việt', () => {
  const r = run(make(), { timeScale:0 });
  expect(r.report.issues.map(x=>x.code)).toContain('INVALID_SCALE');
  expect(r.series).toBeNull();
});
it('sai số bắt buộc vượt miền số thì bỏ đúng dòng và báo nguyên nhân', () => {
  const text = ['time,y,ref', ...Array.from({length:12},(_,i)=>i===4 ? i+',-1e308,1e308' : i+',0,1')].join('\n');
  const p = parseCsv(text);
  const s: TaskSchema = {mode:'TRACKING',columns:[...schema.columns,{role:'e',required:true}]};
  const r = buildSeries(p,suggestMapping(p.header,s),s);
  expect(r.report.issues.find(x=>x.code==='NUMERIC_OVERFLOW')?.rows).toEqual([6]);
  expect(r.report.rowsDropped).toBe(1);
});
