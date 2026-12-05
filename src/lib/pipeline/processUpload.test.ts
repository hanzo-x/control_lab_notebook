import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import type { TaskSchema } from '@/lib/types';
import { processUpload } from '@/lib/pipeline/processUpload';

const schema: TaskSchema = { mode: 'STEP', columns: [
  {role:'time',required:true}, {role:'ref',required:true}, {role:'y',required:true},
] };
const expected = [
  ['step_ok_comma', [], true, 101], ['tracking_vi_excel', ['BOM_STRIPPED','DECIMAL_COMMA_DETECTED'], true, 101],
  ['time_in_ms', [], true, 101],
  ['dirty_rows', ['NON_NUMERIC_CELL','ROW_LENGTH_MISMATCH'], true, 100],
  ['missing_column', ['MISSING_COLUMN'], false, 101], ['time_backwards', ['TIME_NOT_INCREASING'], false, 100],
  ['duplicate_time', ['TIME_DUPLICATE'], true, 100], ['flatline', ['FLATLINE'], true, 101],
] as const;
const file = (name: string) => readFileSync(resolve('public/demo', name + '.csv'), 'utf8');
for (const [name, issues, ok, kept] of expected) {
  it('nghiệm thu tệp ' + name, () => {
    const selected = name === 'tracking_vi_excel' ? { ...schema, mode: 'TRACKING' as const } : schema;
    const r = processUpload(file(name), selected, {timeScale: name === 'time_in_ms' ? 0.001 : 1});
    expect(r.ok).toBe(ok); expect(r.report.rowsKept).toBe(kept);
    expect(r.report.issues.map(i => i.code).sort()).toEqual(['DELIMITER_DETECTED', ...issues].sort());
    if (ok) expect(r.processed?.fullLength).toBe(kept);
    expect(JSON.parse(JSON.stringify(r))).toEqual(r);
  });
}
it('time_in_ms: chưa đổi sang giây thì vẫn nhắc UNIT_MS_SUSPECTED', () => {
  const r = processUpload(file('time_in_ms'), schema, {timeScale: 1});
  expect(r.report.issues.map(i => i.code)).toContain('UNIT_MS_SUSPECTED');
});
it('đỉnh bậc hai và phần trăm vọt lố theo đáp ứng giải tích được giữ sau giảm mẫu', () => {
  const r = processUpload(file('step_ok_comma'), schema, {maxPlotPoints:10});
  const tPeak = Math.PI / 3;
  const ts = Math.round(tPeak / 0.05) * 0.05;
  const peak = 1 - Math.exp(-2 * ts) * (Math.cos(3*ts) + (2/3)*Math.sin(3*ts));
  expect(r.ok).toBe(true); expect(r.processed?.step?.peakTime).toBeCloseTo(ts,9);
  expect(r.processed?.step?.peakValue).toBeCloseTo(peak,9);
  expect(r.processed?.step?.overshootPct).toBeCloseTo(100*(peak-1),8);
  expect(Math.max(...r.processed!.plotSeries.y!)).toBeCloseTo(peak,9);
  expect(r.processed!.plotSeries.t.length).toBeLessThanOrEqual(10);
});
it('đường TRACKING chỉ có time và e', () => {
  const text = ['time,e', ...Array.from({length:20},(_,i)=>[i/10,0.5].join(','))].join('\n');
  const r = processUpload(text,{mode:'TRACKING',columns:[{role:'time',required:true},{role:'e',required:true}]});
  expect(r.processed?.tracking?.rmse).toBe(0.5);
});
it('thiếu cột thì sửa mapping và chạy lại cùng nội dung', () => {
  const text = ['clock,target,sensor',...Array.from({length:15},(_,i)=>[i,1,i/10].join(','))].join('\n');
  const first = processUpload(text,schema);
  expect(first.ok).toBe(false); expect(first.suggestedMapping.y).toBeNull();
  const second = processUpload(text,schema,{mapping:{time:'clock',ref:'target',y:'sensor'}});
  expect(second.ok).toBe(true);
});
it('tín hiệu u hằng 2 trong một giây cho năng lượng 4', () => {
  const text = ['t,ref,y,u',...Array.from({length:11},(_,i)=>[i/10,1,i/10,2].join(','))].join('\n');
  const result = processUpload(text, {...schema,columns:[...schema.columns,{role:'u',required:false}]},{uMax:2});
  expect(result.processed?.control?.energy).toBeCloseTo(4,12);
  expect(result.processed?.control?.saturationPct).toBe(100);
  expect(result.processed?.spectrum).toBeTruthy();
});
