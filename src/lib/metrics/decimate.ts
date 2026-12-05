import { requireAligned } from '@/lib/metrics/shared';

function extrema(signal: number[], start: number, end: number, keep: ReadonlySet<number>): [number, number] {
  let min = -1;
  let max = -1;
  for (let i = start; i < end; i++) {
    const value = signal[i];
    if (!Number.isFinite(value)) continue;
    if (min === -1 || value < signal[min] || (value === signal[min] && keep.has(i))) min = i;
    if (max === -1 || value > signal[max] || (value === signal[max] && keep.has(i))) max = i;
  }
  return [min, max];
}

export function pickIndicesMinMax(t: number[], signals: number[][], maxPoints: number): number[] {
  for (const signal of signals) requireAligned(t, signal);
  const length = t.length;
  if (!Number.isSafeInteger(maxPoints) || maxPoints < Math.min(2, length)) {
    throw new RangeError('Giới hạn điểm vẽ phải đủ để giữ các đầu mút.');
  }
  if (length <= maxPoints) return Array.from({ length }, (_, i) => i);

  if (signals.length === 0) {
    return Array.from({ length: maxPoints }, (_, i) => Math.floor(i * (length - 1) / (maxPoints - 1)));
  }

  const keep = new Set([0, length - 1]);
  const buckets = Math.floor((maxPoints - 2) / (2 * signals.length));
  const count = Math.max(1, buckets);
  for (let bucket = 0; bucket < count; bucket++) {
    const start = Math.floor(bucket * length / count);
    const end = Math.floor((bucket + 1) * length / count);
    for (const signal of signals) {
      const [min, max] = extrema(signal, start, end, keep);
      if (min !== -1) keep.add(min);
      if (max !== -1) keep.add(max);
    }
  }

  if (keep.size > maxPoints) {
    throw new RangeError('Giới hạn điểm vẽ quá thấp để giữ hai đầu mút và mọi cực trị.');
  }
  return Array.from(keep).sort((a, b) => a - b);
}
