import type { Range } from '@/components/scope/types';

export const PLOT_TOP = 22;
export const PLOT_BOTTOM = 55;

export function horizontalInsets(width: number) {
  return { left: width < 450 ? 66 : 88, right: width < 450 ? 12 : 19 };
}

export function fractionAt(value: number, range: Range): number {
  return (value - range[0]) / (range[1] - range[0]);
}

export function valueAtFraction(fraction: number, range: Range): number {
  return range[0] + fraction * (range[1] - range[0]);
}
