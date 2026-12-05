import { describe, expect, it } from 'vitest';

import { buildAnnotations, buildPanels } from '@/lib/domain/annotate';
import type { Series, StepMetrics, TrackingMetrics } from '@/lib/types';

const t = [0, 1, 2, 3];
const full: Series = { t, ref: [1, 1, 1, 1], y: [0, 1, 1, 1], u: [1, 1, 1, 1], e: [1, 0, 0, 0] };

describe('buildPanels', () => {
  it('STEP: ô đáp ứng và ô điều khiển, không có ô sai số', () => {
    expect(buildPanels('STEP', full).map((p) => p.id)).toEqual(['response', 'control']);
  });
  it('TRACKING: có thêm ô sai số bám, đơn vị mặc định rad', () => {
    const panels = buildPanels('TRACKING', full);
    expect(panels.map((p) => p.id)).toEqual(['response', 'error', 'control']);
    expect(panels[1].yLabel).toBe('Sai số bám (rad)');
  });
  it('bỏ ô không có tín hiệu', () => {
    expect(buildPanels('TRACKING', { t, e: [0, 0, 0, 0] }).map((p) => p.id)).toEqual(['error']);
    expect(buildPanels('STEP', { t, y: [0, 1, 1, 1] })[0].signals).toEqual(['y']);
  });
});

describe('buildAnnotations', () => {
  const step = { initialValue: 0, finalValue: 1, riseTime: 0.5, peakTime: 1, peakValue: 1.1, overshootPct: 10, settlingTime: 2, steadyStateError: 0, iae: 0, ise: 0, itae: 0, notes: [] } as StepMetrics;
  it('STEP: dải, đỉnh vọt lố và mốc xác lập, cộng t0', () => {
    const marks = buildAnnotations('STEP', step, null, { ...full, t: [5, 6, 7, 8] });
    expect(marks.map((m) => m.kind)).toEqual(['hband', 'point', 'vline']);
    expect(marks[1].t).toBe(6);
    expect(marks[2].at).toBe(7);
  });
  it('TRACKING: ngưỡng 2% sai số ban đầu và mốc hội tụ', () => {
    const tracking = { initialError: 0.5, convergenceTime: 1.5, notes: [] } as unknown as TrackingMetrics;
    const marks = buildAnnotations('TRACKING', null, tracking, full);
    expect(marks[0]).toMatchObject({ kind: 'hband', from: -0.01, to: 0.01 });
    expect(marks[1]).toMatchObject({ kind: 'vline', at: 1.5 });
  });
  it('không có chỉ số thì không có chú thích', () => {
    expect(buildAnnotations('STEP', null, null, full)).toEqual([]);
  });
});
