export function median(values: number[]): number {
  if (!values.length) return 0;
  const v = [...values].sort((a, b) => a - b), k = Math.floor(v.length / 2);
  if (v.length % 2 || v[k - 1] === v[k]) return v[k];
  const sum = v[k - 1] + v[k];
  return Number.isFinite(sum) ? sum / 2 : v[k - 1] / 2 + v[k] / 2;
}
