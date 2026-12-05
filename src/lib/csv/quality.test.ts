import { expect, it } from 'vitest';
import type { TaskSchema } from '@/lib/types';
import { parseCsv } from '@/lib/csv/parse';
import { buildSeries, suggestMapping } from '@/lib/csv/mapping';

const schema: TaskSchema = { mode: 'TRACKING', columns: [
  { role: 'time', required: true }, { role: 'y', required: true, unit: 'rad' },
  { role: 'ref', required: true }, { role: 'u', required: false },
] };
function run(change: (i: number, row: number[]) => number[] = (_, row) => row, angleScale = 1, n = 100) {
  const rows = Array.from({ length: n }, (_, i) => change(i, [i / 100, i / 100, 1, i]));
  const parsed = parseCsv('time,y,ref,u\n\n' + rows.map(r => r.join(',')).join('\n'));
  return buildSeries(parsed, suggestMapping(parsed.header, schema), schema, { angleScale });
}
it('Dữ liệu sạch không có cảnh báo P2', () => {
  expect(run().report.issues.filter(i => i.level !== 'info')).toEqual([]);
});
it('Hampel ghi đúng dòng gốc có gai đơn lẻ', () => {
  const { report } = run((i, r) => i === 50 ? [r[0], 6, 1, i] : r);
  expect(report.issues.find(x => x.code === 'SPIKE_DETECTED')?.rows).toEqual([53]);
});
it('Gai âm trên đoạn phẳng có MAD bằng 0', () => {
  const {report} = run((i, r) => [r[0], i === 45 ? -1 : 0, 1, i]);
  expect(report.issues.find(x => x.code === 'SPIKE_DETECTED')?.rows).toEqual([48]);
});
it('bước lấy mẫu dao động mạnh', () => {
  const {report} = run((i, r) => [i * 0.01 + (i % 2) * 0.005, ...r.slice(1)]);
  expect(report.issues.map(x => x.code)).toContain('SAMPLING_JITTER');
});
it('cảnh báo độ và chuyển cả ref, y, e nhưng giữ đơn vị u', () => {
  const result = run((i, r) => [r[0], i, i + 90, i], Math.PI / 180);
  expect(result.report.issues.map(x => x.code)).toContain('DEG_RAD_SUSPECTED');
  expect(result.series?.e?.[20]).toBeCloseTo(Math.PI / 2, 12);
  expect(result.series?.y?.[90]).toBeCloseTo(Math.PI / 2, 12);
  expect(result.series?.u?.[90]).toBe(90);
});
it('kiểm tra biên dưới và trên của nghi ngờ đơn vị độ', () => {
  for (const [amplitude, flag] of [[6.5, false], [400, true], [401, false]] as const) {
    const result = run((i, r) => [r[0], i === 50 ? amplitude : 0, 1, i]);
    expect(result.report.issues.some(x => x.code === 'DEG_RAD_SUSPECTED')).toBe(flag);
  }
});
it('5% mẫu ở cực trị chưa đủ, trên 5% thì cảnh báo', () => {
  for (const [k, flag] of [[4, false], [5, true]] as const) {
    const result = run((i, r) => [r[0], r[1], r[2], Math.min(i, 100 - k)]);
    expect(result.report.issues.some(x => x.code === 'SATURATION_DETECTED')).toBe(flag);
  }
});
it('schema không chỉ định rad thì biên độ lớn không tạo cảnh báo góc', () => {
  const parsed = parseCsv('time,y\n'+Array.from({length: 15},(_, i) => [i,i*2].join(',')).join('\n'));
  const s: TaskSchema = { mode:'STEP', columns:[{role:'time',required:true},{role:'y',required:true}] };
  const result = buildSeries(parsed, suggestMapping(parsed.header,s),s);
  expect(result.report.issues.some(x => x.code === 'DEG_RAD_SUSPECTED')).toBe(false);
});
