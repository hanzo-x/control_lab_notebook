import { describe, expect, it } from 'vitest';

import { decodeViewState, encodeViewState, type ShareViewState } from '@/components/scope/urlState';
import { resetView } from '@/components/scope/viewState';

describe('URL state', () => {
  it('round-trips runs, presets, the ranges, and crossed cursors', () => {
    const input: ShareViewState = {
      runIds: ['Khớp +1', 'Run & 2'], preset: 'report',
      viewState: { xRange: [2, 4], yRanges: { response: [-1, 1], error: null }, cursors: [3.2, 2.05] },
    };
    expect(decodeViewState(new URLSearchParams(encodeViewState(input)))).toEqual(input);
  });

  it('uses defaults for malformed JSON, reversed ranges and invalid preset values', () => {
    const params = new URLSearchParams({ preset: 'neon', x: '[4,2]', y: '{"response":true}', cursors: '[3,1e500]' });
    expect(decodeViewState(params)).toEqual({ runIds: [], preset: 'scope', viewState: resetView() });
  });

  it('retains good fields and keeps up to six unique nonblank Run IDs', () => {
    const params = new URLSearchParams({ preset: 'dark', x: 'truncated', cursors: '[1,1]' });
    for (const id of ['a', 'a', ' ', 'b', 'c', 'd', 'e', 'f', 'g']) params.append('run', id);
    expect(decodeViewState(params)).toEqual({
      runIds: ['a', 'b', 'c', 'd', 'e', 'f'], preset: 'dark',
      viewState: { ...resetView(), cursors: [1, 1] },
    });
  });
});
