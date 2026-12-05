import type { Complex } from '@/lib/types';
import { allFinite } from '@/lib/metrics/shared';

export function cleanPolynomial(coeffs: number[]): number[] | null {
  if (coeffs.length === 0 || !allFinite(coeffs)) return null;
  const first = coeffs.findIndex((value) => value !== 0);
  return first === -1 ? [0] : coeffs.slice(first);
}

function isFiniteComplex({ re, im }: Complex): boolean {
  return Number.isFinite(re) && Number.isFinite(im);
}

function evaluate(coeffs: number[], point: Complex): Complex {
  let re = coeffs[0];
  let im = 0;
  for (let i = 1; i < coeffs.length; i++) {
    const nextRe = re * point.re - im * point.im + coeffs[i];
    im = re * point.im + im * point.re;
    re = nextRe;
  }
  return { re, im };
}

function divide(a: Complex, b: Complex): Complex {
  const scale = Math.max(Math.abs(b.re), Math.abs(b.im));
  const re = b.re / scale;
  const im = b.im / scale;
  const norm = re * re + im * im;
  return {
    re: (a.re / scale * re + a.im / scale * im) / norm,
    im: (a.im / scale * re - a.re / scale * im) / norm,
  };
}

function quadratic([a, b, c]: number[]): Complex[] {
  const halfB = b / 2;
  const absB = Math.abs(halfB);
  const geometricMean = Math.sqrt(Math.abs(a)) * Math.sqrt(Math.abs(c));
  const sameSign = Math.sign(a) === Math.sign(c);
  const ratio = b / a;
  const center = Number.isFinite(ratio) ? -ratio / 2 : -halfB / a;
  if (sameSign && absB < geometricMean) {
    const factor = Math.sqrt((geometricMean - absB) / geometricMean * (1 + absB / geometricMean));
    const im = (geometricMean * factor) / Math.abs(a);
    return [{ re: center, im }, { re: center, im: -im }];
  }
  if (sameSign && absB === geometricMean) {
    return [{ re: center, im: 0 }, { re: center, im: 0 }];
  }

  const scale = Math.max(absB, geometricMean);
  const sqrtDiscriminant = sameSign
    ? Math.sqrt((absB - geometricMean) / scale * (1 + geometricMean / scale))
    : Math.hypot(halfB / scale, geometricMean / scale);
  const q = -(halfB / scale + (b < 0 ? -1 : 1) * sqrtDiscriminant);
  return [{ re: (scale / a) * q, im: 0 }, { re: (c / q) / scale, im: 0 }];
}

function correction(coeffs: number[], roots: Complex[], index: number): Complex {
  const point = roots[index];
  let re = 1;
  let im = 0;
  for (let j = 0; j < roots.length; j++) {
    if (j === index) continue;
    const dx = point.re - roots[j].re;
    const dy = point.im - roots[j].im;
    const nextRe = re * dx - im * dy;
    im = re * dy + im * dx;
    re = nextRe;
  }
  return divide(evaluate(coeffs, point), { re, im });
}

function smallResidual(coeffs: number[], point: Complex): boolean {
  const { re, im } = evaluate(coeffs, point);
  const radius = Math.hypot(point.re, point.im);
  let bound = 0;
  for (const coefficient of coeffs) bound = bound * radius + Math.abs(coefficient);
  return Number.isFinite(bound) && Math.hypot(re, im) <= 1e-12 * bound;
}

function durandKerner(coeffs: number[]): Complex[] | null {
  const degree = coeffs.length - 1;
  const leadLog = Math.log(Math.abs(coeffs[0]));
  let logScale = -Infinity;
  for (let i = 1; i < coeffs.length; i++) {
    logScale = Math.max(logScale, (Math.log(Math.abs(coeffs[i])) - leadLog) / i);
  }
  const scale = Math.exp(logScale);
  if (!Number.isFinite(scale) || scale === 0) return null;

  const scaled = coeffs.map((coefficient, i) => {
    if (i === 0) return 1;
    const sign = Math.sign(coefficient) * Math.sign(coeffs[0]);
    return sign * Math.exp(Math.log(Math.abs(coefficient)) - leadLog - i * logScale);
  });
  let roots = Array.from({ length: degree }, (_, index) => {
    const angle = 0.37 + 2 * Math.PI * index / degree;
    return { re: 1.5 * Math.cos(angle), im: 1.5 * Math.sin(angle) };
  });

  for (let iteration = 0; iteration < 800; iteration++) {
    const corrections = roots.map((_, index) => correction(scaled, roots, index));
    if (!corrections.every(isFiniteComplex)) break;
    roots = roots.map((root, i) => ({ re: root.re - corrections[i].re, im: root.im - corrections[i].im }));
    if (corrections.every(({ re, im }) => Math.hypot(re, im) <= 1e-13)) break;
  }
  if (!roots.every((root) => smallResidual(scaled, root))) return null;

  return roots.map(({ re, im }) => {
    const tolerance = 32 * Number.EPSILON * Math.hypot(re, im);
    return { re: Math.abs(re) <= tolerance ? 0 : re * scale, im: Math.abs(im) <= tolerance ? 0 : im * scale };
  });
}

export function polynomialRoots(coeffs: number[]): Complex[] | null {
  const clean = cleanPolynomial(coeffs);
  if (clean === null) return null;
  let end = clean.length;
  while (end > 1 && clean[end - 1] === 0) end--;
  const nonzero = clean.slice(0, end);

  let roots: Complex[] | null;
  if (end === 1) roots = [];
  else if (end === 2) roots = [{ re: -nonzero[1] / nonzero[0], im: 0 }];
  else if (end === 3) roots = quadratic(nonzero);
  else roots = durandKerner(nonzero);
  if (roots === null || !roots.every(isFiniteComplex)) return null;

  for (let i = end; i < clean.length; i++) roots.push({ re: 0, im: 0 });
  return roots.sort((a, b) => a.re - b.re || a.im - b.im);
}
