import type { AnalysisMode } from '@/lib/types';

export interface MetricDef {
  key: string;
  label: string;
  unit?: string;
  better: 'lower' | 'higher';
  digits: number;
  help: string;
}

export function metricDefs(mode: AnalysisMode, yUnit?: string): MetricDef[] {
  const unit = yUnit ?? (mode === 'TRACKING' ? 'rad' : undefined);
  const withUnit = (suffix: string) => (unit ? unit + suffix : undefined);
  const main: MetricDef[] = mode === 'STEP'
    ? [
      { key: 'overshootPct', label: 'Vọt lố', unit: '%', better: 'lower', digits: 2, help: 'Mức vượt qua đích theo chiều bước, tính theo phần trăm biên độ bước.' },
      { key: 'riseTime', label: 'Thời gian tăng', unit: 's', better: 'lower', digits: 3, help: 'Thời gian đáp ứng đi từ ngưỡng thấp đến ngưỡng cao của bước.' },
      { key: 'settlingTime', label: 'Thời gian xác lập', unit: 's', better: 'lower', digits: 3, help: 'Thời gian đến khi đáp ứng vào dải quanh giá trị cuối và giữ trong dải.' },
      { key: 'steadyStateError', label: 'Sai số xác lập', unit, better: 'lower', digits: 4, help: 'Sai số còn lại giữa tín hiệu mong muốn và tín hiệu đo khi đã ổn định.' },
      { key: 'peakTime', label: 'Thời gian đạt đỉnh', unit: 's', better: 'lower', digits: 3, help: 'Thời điểm đáp ứng đạt giá trị lớn nhất, tính từ mẫu đầu tiên.' },
      { key: 'iae', label: 'IAE', unit: withUnit('·s'), better: 'lower', digits: 4, help: 'Tích phân trị tuyệt đối của sai số theo thời gian.' },
      { key: 'ise', label: 'ISE', unit: withUnit('²·s'), better: 'lower', digits: 4, help: 'Tích phân bình phương sai số theo thời gian.' },
      { key: 'itae', label: 'ITAE', unit: withUnit('·s²'), better: 'lower', digits: 4, help: 'Tích phân sai số tuyệt đối nhân thời gian, phạt sai số kéo dài.' },
    ]
    : [
      { key: 'rmse', label: 'RMSE', unit, better: 'lower', digits: 5, help: 'Căn bậc hai của trung bình bình phương sai số bám (theo trọng số thời gian).' },
      { key: 'maxAbsError', label: 'Sai số lớn nhất', unit, better: 'lower', digits: 4, help: 'Độ lớn cao nhất của sai số giữa tín hiệu mong muốn và tín hiệu đo.' },
      { key: 'convergenceTime', label: 'Thời gian hội tụ', unit: 's', better: 'lower', digits: 3, help: 'Thời gian đến khi sai số vào ngưỡng cho phép và giữ trong ngưỡng.' },
      { key: 'steadyStateRmse', label: 'RMSE xác lập', unit, better: 'lower', digits: 5, help: 'RMSE tính trên đoạn cuối của Run, khi hệ đã ổn định.' },
      { key: 'maxAbsErrorAfterConvergence', label: 'Sai số lớn nhất sau hội tụ', unit, better: 'lower', digits: 4, help: 'Sai số lớn nhất còn lại sau thời điểm hội tụ.' },
      { key: 'initialError', label: 'Sai số ban đầu', unit, better: 'lower', digits: 4, help: 'Sai số tại mẫu đầu tiên.' },
      { key: 'iae', label: 'IAE', unit: withUnit('·s'), better: 'lower', digits: 4, help: 'Tích phân trị tuyệt đối của sai số theo thời gian.' },
      { key: 'ise', label: 'ISE', unit: withUnit('²·s'), better: 'lower', digits: 4, help: 'Tích phân bình phương sai số theo thời gian.' },
      { key: 'itae', label: 'ITAE', unit: withUnit('·s²'), better: 'lower', digits: 4, help: 'Tích phân sai số tuyệt đối nhân thời gian, phạt sai số kéo dài.' },
    ];
  return [
    ...main,
    { key: 'chatteringIndex', label: 'Chỉ số chattering', better: 'lower', digits: 4, help: 'Mức dao động nhanh của tín hiệu điều khiển.' },
    { key: 'totalVariation', label: 'Biến thiên toàn phần của u', better: 'lower', digits: 3, help: 'Tổng độ thay đổi của tín hiệu điều khiển theo thời gian.' },
    { key: 'energy', label: 'Năng lượng điều khiển', better: 'lower', digits: 3, help: 'Tích phân bình phương tín hiệu điều khiển.' },
    { key: 'saturationPct', label: 'Thời gian bão hòa', unit: '%', better: 'lower', digits: 2, help: 'Phần trăm mẫu mà tín hiệu điều khiển chạm giới hạn.' },
    { key: 'dominantFreqHz', label: 'Tần số trội của u', unit: 'Hz', better: 'lower', digits: 3, help: 'Tần số có năng lượng lớn nhất trong phổ của tín hiệu điều khiển.' },
    { key: 'highFreqEnergyRatio', label: 'Tỉ lệ năng lượng tần số cao', better: 'lower', digits: 4, help: 'Phần năng lượng của u nằm ở dải tần số cao.' },
  ];
}

export function primaryMetric(mode: AnalysisMode): { key: string; label: string; unit?: string } {
  return mode === 'STEP'
    ? { key: 'overshootPct', label: 'Vọt lố', unit: '%' }
    : { key: 'rmse', label: 'RMSE', unit: 'rad' };
}

export function secondaryMetric(mode: AnalysisMode): { key: string; label: string; unit?: string } {
  return mode === 'STEP'
    ? { key: 'settlingTime', label: 'Thời gian xác lập', unit: 's' }
    : { key: 'maxAbsError', label: 'Sai số lớn nhất', unit: 'rad' };
}

type Bag = Record<string, unknown> | null | undefined;

function pickNumbers(bag: Bag, into: Record<string, number | null>): void {
  if (!bag || typeof bag !== 'object') return;
  for (const [key, value] of Object.entries(bag)) {
    if (typeof value === 'number' && Number.isFinite(value)) into[key] = value;
    else if (value === null) into[key] = null;
  }
}

export function flattenMetrics(stored: unknown): Record<string, number | null> {
  const flat: Record<string, number | null> = {};
  if (!stored || typeof stored !== 'object') return flat;
  const bag = stored as Record<string, Bag>;
  pickNumbers(bag.step, flat);
  pickNumbers(bag.tracking, flat);
  pickNumbers(bag.control, flat);
  pickNumbers(bag.spectrum, flat);
  return flat;
}

export function primaryValue(mode: AnalysisMode, stored: unknown): number | null {
  const value = flattenMetrics(stored)[primaryMetric(mode).key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function metricNotes(stored: unknown): { code: string; message: string }[] {
  if (!stored || typeof stored !== 'object') return [];
  const bag = stored as { step?: { notes?: unknown }; tracking?: { notes?: unknown } };
  const raw = bag.step?.notes ?? bag.tracking?.notes;
  if (!Array.isArray(raw)) return [];
  return raw.filter((n): n is { code: string; message: string } =>
    !!n && typeof n === 'object' && typeof (n as { code?: unknown }).code === 'string'
    && typeof (n as { message?: unknown }).message === 'string');
}
