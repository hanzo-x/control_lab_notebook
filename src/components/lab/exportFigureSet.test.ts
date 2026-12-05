import { expect, it, vi } from 'vitest';

import { renderImage } from '@/components/scope/engine/renderer';
import { exportFigureSet } from '@/components/lab/exportFigureSet';

vi.mock('@/components/scope/engine/renderer', () => ({
  renderImage: vi.fn().mockResolvedValue(new Blob(['figure'], { type: 'image/png' })),
}));

it('renders separate 4:3 report PNGs for existing signals with deterministic filenames', async () => {
  const runs = [{ id: 'r', label: 'PID', joints: { k1: { t: [0, 1], ref: [0, 1], y: [0, 0.9], e: [0, 0.1] } } }];
  const files = await exportFigureSet(runs, [{ id: 'k1', index: 1 }], ['y', 'e', 'u', 'y']);
  expect(files.map(({ filename }) => filename)).toEqual(['joint1_position.png', 'tracking_error_joint1.png']);
  expect(renderImage).toHaveBeenCalledTimes(2);
  expect(renderImage).toHaveBeenCalledWith([
    expect.objectContaining({ preset: 'report', xRange: [0, 1], plot: expect.objectContaining({
      lines: [expect.objectContaining({ signal: 'ref' }), expect.objectContaining({ signal: 'y' })],
    }) }),
  ], 'png', 768, 576);
});
