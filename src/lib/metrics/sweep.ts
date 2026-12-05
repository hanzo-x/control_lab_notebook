import type { SweepParam } from '@/lib/types';

function validParam({ min, max, steps, scale }: SweepParam): boolean {
  return Number.isFinite(min) && Number.isFinite(max) && min <= max
    && Number.isSafeInteger(steps) && steps >= 1 && (scale !== 'log' || min > 0);
}

function axisValue({ min, max, steps, scale }: SweepParam, index: number): number {
  if (index === 0 || min === max) return min;
  if (index === steps - 1) return max;
  const fraction = index / (steps - 1);
  if (scale === 'log') return Math.exp((1 - fraction) * Math.log(min) + fraction * Math.log(max));
  return (1 - fraction) * min + fraction * max;
}

export function planSweep(
  params: SweepParam[],
  maxCombos = 500,
): { combos: Array<Record<string, number>>; total: number; truncated: boolean } {
  if (!Number.isSafeInteger(maxCombos) || maxCombos < 0) {
    throw new RangeError('Giới hạn tổ hợp phải là số nguyên không âm.');
  }
  const names = new Set(params.map(({ name }) => name));
  if (names.size !== params.length || params.some((param) => !validParam(param))) {
    return { combos: [], total: 0, truncated: false };
  }

  let total = 1;
  for (const { steps } of params) total = Math.min(Number.MAX_SAFE_INTEGER, total * steps);
  if (total > maxCombos || total >= 2 ** 32) return { combos: [], total, truncated: true };

  const combos = Array.from({ length: total }, (_, index) => {
    const entries: Array<[string, number]> = [];
    for (let i = params.length - 1; i >= 0; i--) {
      const param = params[i];
      entries.push([param.name, axisValue(param, index % param.steps)]);
      index = Math.floor(index / param.steps);
    }
    return Object.fromEntries(entries.reverse());
  });
  return { combos, total, truncated: false };
}
