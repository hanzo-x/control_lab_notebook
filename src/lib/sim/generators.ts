import { allFinite } from '@/lib/metrics/shared';

export function timeGrid(t0: number, t1: number, dt: number): number[] {
  if (![t0, t1, dt].every(Number.isFinite) || dt <= 0 || t1 < t0) return [];
  if (t0 === t1) return [t0];

  const steps = (t1 - t0) / dt;
  if (!Number.isFinite(steps) || steps >= 2 ** 32 - 1) return [];
  const nearest = Math.round(steps);
  const snapEnd = nearest > 0 && Math.abs(steps - nearest) <= 4 * Number.EPSILON * steps;
  const last = snapEnd ? nearest : Math.floor(steps);
  const grid = [t0];
  for (let i = 1; i <= last; i++) {
    const time = snapEnd && i === last ? t1 : t0 + i * dt;
    if (!Number.isFinite(time) || time <= grid[i - 1] || time > t1) return [];
    grid.push(time);
  }
  return grid;
}

function evaluate(values: number[], formula: (value: number) => number): number[] {
  if (!allFinite(values)) return [];
  const result = values.map(formula);
  return allFinite(result) ? result : [];
}

export function firstOrderStep(tau: number, t: number[], amplitude = 1): number[] {
  if (!Number.isFinite(tau) || tau <= 0 || !Number.isFinite(amplitude)) return [];
  return evaluate(t, (time) => time === 0 || amplitude === 0 ? 0 : -amplitude * Math.expm1(-time / tau));
}

function secondOrderUnit(zeta: number, x: number): number {
  if (x === Infinity) return 1;
  if (zeta < 1) {
    const decay = Math.exp(-zeta * x);
    if (decay === 0) return 1;
    const beta = Math.sqrt((1 - zeta) * (1 + zeta));
    const phase = beta * x;
    const oneMinusCos = 2 * Math.sin(phase / 2) ** 2;
    return -Math.expm1(-zeta * x) + decay * (oneMinusCos - zeta / beta * Math.sin(phase));
  }
  if (zeta === 1) return -Math.expm1(-x) - x * Math.exp(-x);

  const betaOverZeta = Math.sqrt((1 - 1 / zeta) * (1 + 1 / zeta));
  const slow = -(1 / zeta) / (1 + betaOverZeta);
  const gap = zeta * (2 * betaOverZeta);
  const exponent = slow * x;
  const decay = Math.exp(exponent);
  if (decay === 0 || gap === Infinity) return -Math.expm1(exponent);
  return -Math.expm1(exponent) + slow / gap * decay * -Math.expm1(-gap * x);
}

export function secondOrderStep(zeta: number, wn: number, t: number[], amplitude = 1): number[] {
  if (![zeta, wn, amplitude].every(Number.isFinite) || zeta <= 0 || wn <= 0) return [];
  return evaluate(t, (time) => time === 0 || amplitude === 0 ? 0 : amplitude * secondOrderUnit(zeta, wn * time));
}

export function expError(e0: number, lambda: number, t: number[]): number[] {
  if (![e0, lambda].every(Number.isFinite)) return [];
  return evaluate(t, (time) => e0 === 0 ? 0 : e0 * Math.exp(-lambda * time));
}

export function sineRef(center: number, amp: number, periodSec: number, t: number[]): number[] {
  if (![center, amp, periodSec].every(Number.isFinite) || periodSec <= 0) return [];
  return evaluate(t, (time) => {
    const phase = 2 * Math.PI * ((time % periodSec) / periodSec);
    return center - amp * Math.cos(phase);
  });
}

export function addNoise(v: number[], sigma: number, seed: number): number[] {
  if (![sigma, seed].every(Number.isFinite) || sigma < 0) return [];
  let state = seed >>> 0;
  const uniform = () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let bits = Math.imul(state ^ (state >>> 15), state | 1);
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61);
    return (((bits ^ (bits >>> 14)) >>> 0) + 0.5) / 2 ** 32;
  };
  return evaluate(v, (value) => {
    if (sigma === 0) return value;
    const gaussian = Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
    return value + sigma * gaussian;
  });
}
