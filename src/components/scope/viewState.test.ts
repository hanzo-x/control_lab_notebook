import { describe, expect, it } from 'vitest';

import { panX, resetView, setCursors, zoomX } from '@/components/scope/viewState';

describe('view state', () => {
  it('zooms around the requested anchor with the same fractional offset', () => {
    expect(zoomX(resetView(), [0, 10], 0.5, 2).xRange).toEqual([1, 6]);
  });

  it('keeps a zoomed-out interval inside the data extent', () => {
    const state = { ...resetView(), xRange: [4, 8] as [number, number] };
    expect(zoomX(state, [0, 10], 5).xRange).toEqual([0, 10]);
  });

  it('preserves the interval width when panning beyond either edge', () => {
    const state = { ...resetView(), xRange: [2, 6] as [number, number] };
    expect(panX(state, [0, 10], -20).xRange).toEqual([0, 4]);
    expect(panX(state, [0, 10], 25).xRange).toEqual([6, 10]);
  });

  it('clamps cursors independently and preserves their identities when crossed', () => {
    expect(setCursors(resetView(), [0, 10], [12, -2]).cursors).toEqual([10, 0]);
  });

  it('leaves the state untouched on a nonsensical zoom or cursor input', () => {
    const state = resetView();
    expect(zoomX(state, [0, 10], -1)).toBe(state);
    expect(setCursors(state, [0, 10], [0, Infinity])).toBe(state);
    expect(state).toEqual({ xRange: null, yRanges: {}, cursors: null });
  });
});
