import { describe, it, expect } from 'vitest';
import type { TaskSchema } from '@/lib/types';
import { processUploadCore, type MetricsAdapter } from '@/lib/pipeline/processUploadCore';

const adapter: MetricsAdapter<{ count: number }> = {
  step: (s, o) => ({ initialValue: s.y![0], finalValue: o.finalValue ?? s.ref!.at(-1)!, riseTime: null, peakTime: null, peakValue: Math.max(...s.y!), overshootPct: null, settlingTime: null, steadyStateError: null, iae: 0, ise: 0, itae: 0, notes: [] }),
  tracking: s => ({ initialError: s.e![0], maxAbsError: Math.max(...s.e!.map(Math.abs)), maxAbsErrorAfterConvergence: null, rmse: Math.sqrt(s.e!.reduce((a, e) => a + e * e, 0) / s.t.length), iae: 0, ise: 0, itae: 0, convergenceTime: null, steadyStateRmse: null, notes: [] }),
  control: s => ({ totalVariation: 0, chatteringIndex: 0, energy: s.u!.reduce((a, x) => a + x * x, 0), saturationPct: null }),
  spectrum: s => ({ count: s.t.length }),
  indices: (s, limit) => {
    const y = s.y!; const peak = y.indexOf(Math.max(...y));
    return [...new Set([0, peak, y.length - 1])].sort((a, b) => a - b).slice(0, limit);
  },
};
const step: TaskSchema = { mode: 'STEP', columns: [{ role: 'time', required: true }, { role: 'y', required: true }, { role: 'ref', required: false }, { role: 'u', required: false }] };
const tracking: TaskSchema = { ...step, mode: 'TRACKING', columns: step.columns.map(c => c.role === 'ref' ? { ...c, required: true } : c) };
const csv = (header: string, f: (i: number) => string, n = 100) => [header, ...Array.from({ length: n }, (_, i) => f(i))].join('\n');
describe('processUploadCore', () => {
  it('thiếu cột vẫn trả mapping gợi ý', () => { const r = processUploadCore(csv('time,ref', i => `${i},1`), step, adapter); expect(r.ok).toBe(false); expect(r.processed).toBeNull(); expect(r.suggestedMapping.time).toBe('time'); });
  it('lỗi file rỗng không ném lỗi', () => { const r = processUploadCore('', step, adapter); expect(r.ok).toBe(false); expect(r.processed).toBeNull(); });
  it('STEP không ref ước lượng 10% cuối', () => { const r = processUploadCore(csv('time,y', i => `${i},${i}`), step, adapter); expect(Math.abs((r.processed?.step?.finalValue ?? 0) - 94.5)).toBeLessThan(1e-9); expect(r.processed?.step?.notes[0].code).toBe('FINAL_VALUE_ESTIMATED'); });
  it('tracking RMSE = 2 khi sai số luôn là 2', () => { const r = processUploadCore(csv('time,ref,y', i => `${i},${i+2},${i}`), tracking, adapter); expect(r.processed?.tracking?.rmse).toBe(2); });
  it('đỉnh được giữ và chỉ số tính trước giảm mẫu', () => { const r = processUploadCore(csv('time,y,ref,u', i => `${i},${i===44?10:1},1,2`), step, adapter, { maxPlotPoints: 3 }); expect(r.processed?.plotSeries.y).toEqual([1,10,1]); expect(r.processed?.step?.peakValue).toBe(10); expect(r.processed?.fullLength).toBe(100); expect(r.processed?.spectrum?.count).toBe(100); expect(r.processed?.control?.energy).toBe(400); });
  it('JSON round-trip', () => { const r = processUploadCore(csv('time,y,ref,u', i => `${i},${i},1,2`), step, adapter); expect(r.ok).toBe(true); expect(JSON.parse(JSON.stringify(r))).toEqual(r); });
  it('chặn metric không hữu hạn', () => { const r = processUploadCore(csv('time,y', i => `${i},${i}`), step, { ...adapter, step: (s,o) => ({ ...adapter.step(s,o), iae: Infinity }) }); expect(r.ok).toBe(false); expect(r.processed).toBeNull(); });
  it('đổi ms theo lựa chọn', () => { const r = processUploadCore(csv('time,y', i => `${i*1000},${i}`), step, adapter, { timeScale: 0.001 }); expect(r.processed?.plotSeries.t[1]).toBe(1); });
  it('chọn mapping thủ công', () => { const r = processUploadCore(csv('abc,xyz', i => `${i},${i}`), step, adapter, { mapping: { time:'abc', y:'xyz' } }); expect(r.ok).toBe(true); });
  it('chặn index sai', () => { const r = processUploadCore(csv('time,y', i => `${i},${i}`), step, { ...adapter, indices: () => [1,0] }, { maxPlotPoints: 3 }); expect(r.ok).toBe(false); });
});
