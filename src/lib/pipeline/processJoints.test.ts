import { expect, it } from 'vitest';
import { processJointsUpload } from '@/lib/pipeline/processJoints';
const header = ['clock', ...Array.from({length:6}, (_,i)=>['q'+(i+1)+'_ref','q'+(i+1)+'_y']).flat()];
const rows = Array.from({length:101}, (_,i) => [i*50, ...Array.from({length:6}, (_,j)=>[i, i-j-1]).flat()]);
const csv = [header,...rows].map(r=>r.join(',')).join('\n');
it('13 cột qua toàn bộ pipeline, chỉ số trên 101 mẫu và đồ thị rút gọn', () => {
  const r = processJointsUpload(csv, {timeColumn:'clock', timeScale:0.001, maxPlotPoints:8});
  expect(r.ok).toBe(true); expect(r.joints).toHaveLength(6);
  for (const [i, j] of r.joints.entries()) {
    expect(j.processed.fullLength).toBe(101); expect(j.processed.plotSeries.t.length).toBeLessThanOrEqual(8);
    expect(j.processed.plotSeries.t.at(-1)).toBe(5);
    expect(j.processed.tracking?.rmse).toBeCloseTo(i+1, 10);
  }
  expect(r.multi.worstJointByRmse).toBe('q6'); expect(JSON.parse(JSON.stringify(r))).toEqual(r);
});
it('lỗi toàn bộ khi không nhận dạng được thời gian hoặc cặp khớp', () => {
  for (const text of [csv, '', 'time,y\n'+rows.map((_,i)=>[i,i].join(',')).join('\n')]) {
    const r = processJointsUpload(text);
    expect(r.ok).toBe(false); expect(r.joints).toEqual([]);
    expect(r.report.ok).toBe(false); expect(JSON.parse(JSON.stringify(r))).toEqual(r);
  }
});
