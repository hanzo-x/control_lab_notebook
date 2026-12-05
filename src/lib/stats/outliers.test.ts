import { it, expect } from 'vitest';
import { flagOutliers } from '@/lib/stats/outliers';
const items = (values: number[]) => values.map((value, i) => ({ id: String(i), value }));
it('đánh dấu đúng 50', () => expect(flagOutliers(items([10, 11, 10, 12, 11, 50])).results.filter(x => x.flagged).map(x => x.value)).toEqual([50]));
it('4 mẫu không đủ', () => { const r = flagOutliers(items([1, 1, 1, 100])); expect(r.enoughData).toBe(false); expect(r.results.every(x => !x.flagged)).toBe(true); });
it('MAD = 0 và hữu hạn', () => { const r = flagOutliers(items([1, 1, 1, 1, 2])); expect(r.results.map(x => x.score)).toEqual([0, 0, 0, 0, 999]); });
it('modified z-score theo công thức', () => expect(Math.abs(flagOutliers(items([1, 2, 3, 4, 5])).results[4].score - 1.349)).toBeLessThan(1e-12));
it('dữ liệu cực lớn không sinh Infinity', () => expect(flagOutliers(items([-1e308, 0, 0, 1e308, 1e308])).results.every(x => Number.isFinite(x.score))).toBe(true));
it('giá trị không hữu hạn không xuất vào JSON', () => expect(flagOutliers(items([NaN, Infinity, 1, 2])).results.length).toBe(2));
it('một giá trị rất lớn vẫn giữ đúng điểm z cho các giá trị nhỏ', () => {
  const r = flagOutliers(items([1e-200,2e-200,3e-200,4e-200,1e308]));
  expect(r.results[3].score).toBeCloseTo(0.6745,12);
  expect(r.results.filter(x=>x.flagged).map(x=>x.value)).toEqual([1e308]);
});
