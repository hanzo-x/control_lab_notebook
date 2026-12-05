import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { it, expect } from 'vitest';
import { parseCsv } from '@/lib/csv/parse';
import { buildSeries, suggestMapping } from '@/lib/csv/mapping';
import { flagOutliers } from '@/lib/stats/outliers';
import { processUpload } from '@/lib/pipeline/processUpload';
import type { TaskSchema } from '@/lib/types';

const schema: TaskSchema = { mode: 'TRACKING', columns: [
  { role:'time', required:true }, { role:'ref', required:true }, { role:'y', required:true },
] };
it('đọc 16 lần chạy, chỉ nghi ngờ G5 khi so RMSE trung bình của 8 nhóm', () => {
  const items = [];
  for (let group = 1; group <= 8; group++) {
    const scores: number[] = [];
    for (const run of [1,2]) {
      const text = readFileSync(resolve('public/demo/class', 'G'+group+'_run'+run+'.csv'),'utf8');
      const p = parseCsv(text), clean = buildSeries(p,suggestMapping(p.header,schema),schema);
      const result = processUpload(text,schema, {maxPlotPoints:16});
      expect(result.ok).toBe(true); expect(clean.report.rowsKept).toBe(161);
      expect(clean.report.rowsDropped).toBe(group === 7 ? 1 : 0);
      expect(p.report.hasBOM).toBe(group === 7);
      if (group === 7) {
        expect(p.report.delimiter).toBe(';'); expect(p.report.decimal).toBe(',');
        expect(p.report.issues.find(x=>x.code==='NON_NUMERIC_CELL')?.rows).toEqual([42]);
      }
      const e = clean.series!.ref!.map((v,i)=>v-clean.series!.y![i]);
      const s = clean.series!; let area = 0;
      for (let i = 1; i < s.t.length; i++) area += 0.5 * (e[i]**2 + e[i-1]**2) * (s.t[i] - s.t[i-1]);
      const rmse = Math.sqrt(area / (s.t[s.t.length-1] - s.t[0]));
      expect(result.processed?.tracking?.rmse).toBeCloseTo(rmse,10);
      scores.push(rmse);
    }
    items.push({id:'G'+group, value: (scores[0]+scores[1])/2});
  }
  const flags = flagOutliers(items);
  expect(flags.enoughData).toBe(true);
  expect(flags.results.filter(x=>x.flagged).map(x=>x.id)).toEqual(['G5']);
});
