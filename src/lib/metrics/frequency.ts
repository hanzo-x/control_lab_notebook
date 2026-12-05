import type { BodeData, Complex, TransferFunction } from '@/lib/types';
import { cleanPolynomial, polynomialRoots } from '@/lib/metrics/polynomial';
import { allFinite, finiteOrNull, linearCrossing, requireAligned, validTime } from '@/lib/metrics/shared';

export { simulateStep } from '@/lib/metrics/step-simulation';

export function polesZeros(tf: TransferFunction): { poles: Complex[]; zeros: Complex[]; stable: boolean } {
  const den = cleanPolynomial(tf.den);
  const num = cleanPolynomial(tf.num);
  if (den === null || den[0] === 0 || num === null) return { poles: [], zeros: [], stable: false };

  const poles = polynomialRoots(den);
  const zeros = polynomialRoots(num) ?? [];
  return { poles: poles ?? [], zeros, stable: poles !== null && poles.every(({ re }) => re < 0) };
}

function coefficientsForBode(coeffs: number[]) {
  let scale = 0;
  for (const coefficient of coeffs) scale = Math.max(scale, Math.abs(coefficient));
  return { coeffs: coeffs.map((value) => value / scale), logScale: Math.log(scale) };
}

function evaluateJw(poly: ReturnType<typeof coefficientsForBode>, w: number) {
  const { coeffs, logScale } = poly;
  const degree = coeffs.length - 1;
  const reversed = w > 1;
  const multiplier = reversed ? -1 / w : w;
  let re = reversed ? coeffs[degree] : coeffs[0];
  let im = 0;
  for (let i = 1; i <= degree; i++) {
    const nextRe = coeffs[reversed ? degree - i : i] - im * multiplier;
    im = re * multiplier;
    re = nextRe;
  }
  const magnitude = Math.hypot(re, im);
  return {
    logMagnitude: logScale + Math.log(magnitude) + (reversed ? degree * Math.log(w) : 0),
    phase: Math.atan2(im, re) + (reversed ? degree * Math.PI / 2 : 0),
  };
}

export function bode(tf: TransferFunction, wMin: number, wMax: number, points: number): BodeData {
  const data: BodeData = { w: [], magDb: [], phaseDeg: [] };
  const num = cleanPolynomial(tf.num);
  const den = cleanPolynomial(tf.den);
  if (num === null || num[0] === 0 || den === null || den[0] === 0) return data;
  if (!Number.isFinite(wMin) || !Number.isFinite(wMax) || wMin <= 0 || wMax < wMin
      || !Number.isSafeInteger(points) || points <= 0 || points >= 2 ** 32) return data;

  const numerator = coefficientsForBode(num);
  const denominator = coefficientsForBode(den);
  const count = wMin === wMax ? 1 : points;
  const logMin = Math.log(wMin);
  const logSpan = Math.log(wMax) - logMin;
  for (let i = 0; i < count; i++) {
    const w = i === 0 ? wMin : i === count - 1 ? wMax : Math.exp(logMin + logSpan * (i / (count - 1)));
    if (w <= (data.w.at(-1) ?? 0)) continue;

    const gain = evaluateJw(numerator, w);
    const divisor = evaluateJw(denominator, w);
    const magDb = (gain.logMagnitude - divisor.logMagnitude) * (20 / Math.LN10);
    const angle = gain.phase - divisor.phase;
    let phase = Math.atan2(Math.sin(angle), Math.cos(angle)) * (180 / Math.PI);
    if (!Number.isFinite(magDb) || !Number.isFinite(phase)) continue;

    const previous = data.phaseDeg.at(-1);
    if (previous !== undefined) phase += 360 * Math.round((previous - phase) / 360);
    data.w.push(w);
    data.magDb.push(magDb);
    data.phaseDeg.push(phase);
  }
  return data;
}

function firstCrossing(w: number[], values: number[], other: number[], level: number) {
  if (values[0] === level) return { frequency: w[0], value: other[0] };
  for (let i = 1; i < w.length; i++) {
    if (values[i] === level) return { frequency: w[i], value: other[i] };
    if ((values[i - 1] < level) === (values[i] < level)) continue;
    const ratio = linearCrossing(0, 1, values[i - 1], values[i], level);
    const frequency = Math.exp((1 - ratio) * Math.log(w[i - 1]) + ratio * Math.log(w[i]));
    const value = (1 - ratio) * other[i - 1] + ratio * other[i];
    return { frequency, value };
  }
  return null;
}

export function gainPhaseMargins(b: BodeData): {
  gainMarginDb: number | null;
  phaseMarginDeg: number | null;
  wGc: number | null;
  wPc: number | null;
} {
  const { w, magDb, phaseDeg } = b;
  requireAligned(w, magDb, phaseDeg);
  if (!validTime(w, 1) || w[0] <= 0 || !allFinite(magDb) || !allFinite(phaseDeg)) {
    return { gainMarginDb: null, phaseMarginDeg: null, wGc: null, wPc: null };
  }
  const gain = firstCrossing(w, magDb, phaseDeg, 0);
  const phase = firstCrossing(w, phaseDeg, magDb, -180);
  return {
    gainMarginDb: phase === null ? null : finiteOrNull(-phase.value),
    phaseMarginDeg: gain === null ? null : finiteOrNull(180 + gain.value),
    wGc: gain?.frequency ?? null,
    wPc: phase?.frequency ?? null,
  };
}
