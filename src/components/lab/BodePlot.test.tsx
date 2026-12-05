// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { BodePlot } from '@/components/lab/BodePlot';

afterEach(cleanup);

it('provides magnitude, phase, computed margins and positive-frequency table rows', () => {
  render(<BodePlot data={{ omegaRadPerSec: [0, 1, 10], magnitudeDb: [1, 0, -20], phaseDeg: [0, -135, -210] }}
    margins={{ gainCrossoverRadPerSec: 1, gainMarginDb: 6, phaseMarginDeg: 45 }} />);
  expect(screen.getAllByRole('img')).toHaveLength(2);
  expect(screen.getByText(/Dự trữ biên = 6,00 dB.*Dự trữ pha = 45,00/)).toBeTruthy();
  fireEvent.click(screen.getByText('Xem bảng dữ liệu'));
  const table = screen.getByRole('table', { name: /Đồ thị Bode/ });
  expect(within(table).getAllByRole('row')).toHaveLength(3);
});
