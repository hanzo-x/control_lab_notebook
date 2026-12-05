import { bode, polesZeros } from '@/lib/metrics';
import type { BodeData, Complex, Series, StepMetrics, TransferFunction } from '@/lib/types';

export interface SecondOrderModel {
  gain: number;
  zeta: number;
  omegaN: number;
  omegaD: number;
  basis: 'overshoot' | 'critical';
  tf: TransferFunction;
}

export const MIN_OVERSHOOT_PCT = 0.5;

export function zetaFromOvershoot(overshootPct: number): number | null {
  const mp = overshootPct / 100;
  if (!Number.isFinite(mp) || mp <= 0 || mp >= 1) return null;
  const ln = Math.log(mp);
  return -ln / Math.sqrt(Math.PI ** 2 + ln ** 2);
}

export function overshootFromZeta(zeta: number): number {
  if (!(zeta > 0) || zeta >= 1) return 0;
  return 100 * Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta ** 2));
}

function unitStep(zeta: number, t: number): number {
  if (t <= 0) return 0;
  if (zeta >= 1) return 1 - Math.exp(-t) * (1 + t);
  const wd = Math.sqrt(1 - zeta ** 2);
  return 1 - Math.exp(-zeta * t) * (Math.cos(wd * t) + (zeta / wd) * Math.sin(wd * t));
}

function firstCrossing(zeta: number, level: number): number {
  let hi = zeta >= 1 ? 60 : Math.PI / Math.sqrt(1 - zeta ** 2);
  let lo = 0;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (unitStep(zeta, mid) < level) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

export function unitRiseTime(zeta: number): number {
  return firstCrossing(zeta, 0.9) - firstCrossing(zeta, 0.1);
}

export interface StepGainInput {
  series: Pick<Series, 't' | 'ref'>;
  initialValue: number;
  finalValue: number;
}

function sameValue(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
}

function stepAmplitude(ref: number[] | undefined, initialValue: number): number | null {
  if (!ref || ref.length < 2) return null;
  const first = ref[0];
  const last = ref[ref.length - 1];
  const amplitude = sameValue(first, last) ? last - initialValue : last - first;
  return Number.isFinite(amplitude) && !sameValue(amplitude, 0) ? amplitude : null;
}

export function stepGain({ series, initialValue, finalValue }: StepGainInput): number | null {
  const amplitude = stepAmplitude(series.ref, initialValue);
  if (amplitude === null) return null;
  const gain = (finalValue - initialValue) / amplitude;
  return Number.isFinite(gain) && gain !== 0 ? gain : null;
}

export function stepInstant(series: Pick<Series, 't' | 'ref'>): number {
  const { t, ref } = series;
  if (!ref || ref.length < 2 || sameValue(ref[0], ref[ref.length - 1])) return t[0] ?? 0;
  const half = ref[0] + (ref[ref.length - 1] - ref[0]) / 2;
  const up = ref[ref.length - 1] >= ref[0];
  for (let i = 1; i < ref.length; i++) {
    const crossed = up ? ref[i] >= half : ref[i] <= half;
    if (crossed) {
      const span = ref[i] - ref[i - 1];
      const ratio = span === 0 ? 1 : (half - ref[i - 1]) / span;
      return t[i - 1] + ratio * (t[i] - t[i - 1]);
    }
  }
  return t[0] ?? 0;
}

type StepInput = Pick<StepMetrics, 'overshootPct' | 'riseTime'>;

export function estimateSecondOrder(step: StepInput, gain: number): SecondOrderModel | null {
  const { overshootPct, riseTime } = step;
  if (riseTime === null || !Number.isFinite(riseTime) || riseTime <= 0 || !Number.isFinite(gain) || gain === 0) return null;
  const hasOvershoot = overshootPct !== null && Number.isFinite(overshootPct) && overshootPct >= MIN_OVERSHOOT_PCT;
  const zeta = hasOvershoot ? zetaFromOvershoot(overshootPct) : 1;
  if (zeta === null) return null;
  const omegaN = unitRiseTime(zeta) / riseTime;
  if (!Number.isFinite(omegaN) || omegaN <= 0) return null;
  return {
    gain, zeta, omegaN,
    omegaD: omegaN * Math.sqrt(Math.max(0, 1 - zeta ** 2)),
    basis: hasOvershoot ? 'overshoot' : 'critical',
    tf: { num: [gain * omegaN ** 2], den: [1, 2 * zeta * omegaN, omegaN ** 2] },
  };
}

export function modelResponse(model: SecondOrderModel, t: number[], t0: number, initialValue: number, finalValue: number): number[] {
  const span = finalValue - initialValue;
  return t.map((time) => initialValue + span * unitStep(model.zeta, (time - t0) * model.omegaN));
}

export function fitErrorPct(measured: number[], modelled: number[], span: number): number | null {
  if (measured.length === 0 || measured.length !== modelled.length || !(Math.abs(span) > 0)) return null;
  let sum = 0;
  for (let i = 0; i < measured.length; i++) sum += (measured[i] - modelled[i]) ** 2;
  const value = (100 * Math.sqrt(sum / measured.length)) / Math.abs(span);
  return Number.isFinite(value) ? value : null;
}

export function bandwidth3dB(data: BodeData): number | null {
  if (data.w.length < 2) return null;
  const target = data.magDb[0] - 3;
  for (let i = 1; i < data.w.length; i++) {
    if (data.magDb[i] <= target) {
      const m0 = data.magDb[i - 1];
      const m1 = data.magDb[i];
      const ratio = m0 === m1 ? 1 : (m0 - target) / (m0 - m1);
      return Math.exp(Math.log(data.w[i - 1]) + ratio * (Math.log(data.w[i]) - Math.log(data.w[i - 1])));
    }
  }
  return null;
}

export interface ModelSummary {
  model: SecondOrderModel;
  bode: BodeData;
  poles: Complex[];
  zeros: Complex[];
  stable: boolean;
  bandwidthRadPerSec: number | null;
  overshootPct: number;
  settlingTime2pct: number;
}

export function summarizeModel(model: SecondOrderModel): ModelSummary {
  const wMin = 10 ** Math.floor(Math.log10(model.omegaN / 100));
  const wMax = 10 ** Math.ceil(Math.log10(model.omegaN * 100));
  const data = bode(model.tf, wMin, wMax, Math.max(160, Math.round(40 * Math.log10(wMax / wMin))));
  const { poles, zeros, stable } = polesZeros(model.tf);
  return {
    model, bode: data, poles, zeros, stable,
    bandwidthRadPerSec: bandwidth3dB(data),
    overshootPct: overshootFromZeta(model.zeta),
    settlingTime2pct: 4 / (model.zeta * model.omegaN),
  };
}

export function fitVerdict(pct: number | null): string {
  if (pct === null) return 'chưa đánh giá được';
  if (pct < 5) return 'khớp tốt';
  if (pct < 15) return 'khớp tạm được';
  return 'khớp kém, hệ thật có thể không phải bậc hai';
}

export interface ModelAnalysisData {
  gain: number;
  zeta: number;
  omegaN: number;
  omegaD: number;
  basis: SecondOrderModel['basis'];
  modelOvershootPct: number;
  modelSettling2pct: number;
  bandwidth: number | null;
  stable: boolean;
  fitErrorPct: number | null;
  measuredOvershootPct: number | null;
  bode: { w: number[]; magDb: number[]; phaseDeg: number[] };
  poles: { re: number; im: number }[];
  zeros: { re: number; im: number }[];
  response: { t: number[]; measured: number[]; model: number[] };
}

export function analyzeStepRun(series: Series, step: StepMetrics, maxPoints = 400): ModelAnalysisData | null {
  const y = series.y;
  if (!y || y.length < 3 || y.length !== series.t.length) return null;
  const gain = stepGain({ series, initialValue: step.initialValue, finalValue: step.finalValue });
  if (gain === null) return null;
  const model = estimateSecondOrder({ overshootPct: step.overshootPct, riseTime: step.riseTime }, gain);
  if (!model) return null;

  const modelled = modelResponse(model, series.t, stepInstant(series), step.initialValue, step.finalValue);
  const summary = summarizeModel(model);
  const stride = Math.max(1, Math.ceil(series.t.length / Math.max(2, maxPoints)));
  const keep = (_: unknown, index: number) => index % stride === 0 || index === series.t.length - 1;

  return {
    gain: model.gain, zeta: model.zeta, omegaN: model.omegaN, omegaD: model.omegaD, basis: model.basis,
    modelOvershootPct: summary.overshootPct, modelSettling2pct: summary.settlingTime2pct,
    bandwidth: summary.bandwidthRadPerSec, stable: summary.stable,
    fitErrorPct: fitErrorPct(y, modelled, step.finalValue - step.initialValue),
    measuredOvershootPct: step.overshootPct,
    bode: { w: summary.bode.w, magDb: summary.bode.magDb, phaseDeg: summary.bode.phaseDeg },
    poles: summary.poles.map(({ re, im }) => ({ re, im })),
    zeros: summary.zeros.map(({ re, im }) => ({ re, im })),
    response: { t: series.t.filter(keep), measured: y.filter(keep), model: modelled.filter(keep) },
  };
}
