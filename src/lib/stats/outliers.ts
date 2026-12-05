import type { OutlierInput, OutlierOptions, OutlierResult } from '@/lib/types';
import { median } from '@/lib/stats/median';

export function flagOutliers(items: OutlierInput[], opts: OutlierOptions = {}): { results: OutlierResult[]; enoughData: boolean } {
  const valid = items.filter(i => Number.isFinite(i.value));
  const enoughData = valid.length > 0 && valid.length >= (opts.minCount ?? 5);
  const center = median(valid.map(i => i.value));
  const mad = median(valid.map(i => Math.abs(i.value - center)));
  let halfMad: number | undefined;
  const threshold = opts.threshold ?? 3.5;

  const results = valid.map(({ id, value }) => {
    let score = 0;
    if (enoughData && value !== center) {
      const delta = value - center;
      if (mad === 0) score = Math.sign(delta) * 999;
      else if (Number.isFinite(delta) && Number.isFinite(mad)) score = (delta / mad) * 0.6745;
      else {
        halfMad ??= median(valid.map(i => Math.abs(i.value / 2 - center / 2)));
        score = ((value / 2 - center / 2) / halfMad) * 0.6745;
      }
      if (!Number.isFinite(score)) score = Math.sign(delta) * Number.MAX_VALUE;
    }
    return { id, value, score, flagged: enoughData && Math.abs(score) > threshold };
  });
  return { results, enoughData };
}
