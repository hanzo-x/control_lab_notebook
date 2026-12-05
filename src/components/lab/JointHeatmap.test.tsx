// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { JointHeatmap } from '@/components/lab/JointHeatmap';

afterEach(cleanup);

it('keeps numeric text in every finite cell and gives the table a caption', () => {
  render(<JointHeatmap metrics={[{ id: 'iae', label: 'IAE' }]} joints={[
    { id: '1', label: 'Khớp 1', values: { iae: 0.24 } },
    { id: '2', label: 'Khớp 2', values: { iae: 0.5 } },
    { id: '3', label: 'Khớp 3', values: {} },
  ]} />);
  expect(screen.getByRole('table', { name: 'Chỉ số theo khớp' })).toBeTruthy();
  expect(screen.getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['0,240', '0,500', '—']);
});
