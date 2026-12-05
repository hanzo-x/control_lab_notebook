import type { TransferFunction } from '@/lib/types';
import { cleanPolynomial, polynomialRoots } from '@/lib/metrics/polynomial';
import { allFinite, validTime } from '@/lib/metrics/shared';

const MAX_SUBSTEPS = 1_000_000;

function rk4(state: number[], step: number, derivative: (state: number[]) => number[]): number[] {
  const k1 = derivative(state);
  const k2 = derivative(state.map((value, i) => value + step / 2 * k1[i]));
  const k3 = derivative(state.map((value, i) => value + step / 2 * k2[i]));
  const k4 = derivative(state.map((value, i) => value + step * k3[i]));
  return state.map((value, i) => value + step * (k1[i] / 6 + k2[i] / 3 + k3[i] / 3 + k4[i] / 6));
}

export function simulateStep(tf: TransferFunction, t: number[]): number[] {
  if (!validTime(t, 1)) return [];
  const den = cleanPolynomial(tf.den);
  const num = cleanPolynomial(tf.num);
  if (den === null || den[0] === 0 || num === null || num.length > den.length) return [];

  const order = den.length - 1;
  const leading = den[0];
  const a = den.slice(1).reverse().map((coefficient) => coefficient / leading);
  const b = num.slice().reverse().map((coefficient) => coefficient / leading);
  const direct = b[order] ?? 0;
  const outputWeights = a.map((coefficient, i) => (b[i] ?? 0) - direct * coefficient);
  if (!Number.isFinite(direct) || !allFinite(a) || !allFinite(outputWeights)) return [];
  if (order === 0 || outputWeights.every((weight) => weight === 0)) return t.map(() => direct);

  const poles = polynomialRoots(den);
  if (poles === null) return [];
  let fastest = 0;
  for (const pole of poles) fastest = Math.max(fastest, Math.hypot(pole.re, pole.im));

  const derivative = (state: number[]) => {
    let last = 1;
    for (let i = 0; i < order; i++) last -= a[i] * state[i];
    return [...state.slice(1), last];
  };
  let state = a.map(() => 0);
  const output = [direct];
  let usedSubsteps = 0;

  for (let i = 1; i < t.length; i++) {
    const dt = t[i] - t[i - 1];
    const minimum = order > 4 ? 4 * order : 1;
    const count = Math.max(minimum, Math.ceil(dt * fastest / 0.1));
    usedSubsteps += count;
    if (usedSubsteps > MAX_SUBSTEPS) return [];
    const step = dt / count;
    for (let j = 0; j < count; j++) state = rk4(state, step, derivative);

    let y = direct;
    for (let j = 0; j < order; j++) y += outputWeights[j] * state[j];
    if (!Number.isFinite(y) || !allFinite(state)) return [];
    output.push(y);
  }
  return output;
}
