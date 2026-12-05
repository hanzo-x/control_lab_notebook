// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { MetricsList } from '@/components/app/MetricsList';

afterEach(cleanup);

it('chỉ hiện các chỉ số mà bộ tính có trả về, kèm đơn vị và câu giải thích', () => {
  render(<MetricsList mode="STEP" caption="Chỉ số thử" metrics={{ overshootPct: 12.3456, riseTime: 0.488 }} />);
  expect(screen.getByRole('table', { name: 'Chỉ số thử' })).toBeTruthy();
  const row = screen.getByRole('row', { name: /Vọt lố/ });
  expect(within(row).getByText(/12,35\s*%/)).toBeTruthy();
  expect(within(row).getByText(/Mức vượt qua đích/)).toBeTruthy();
  expect(screen.getByRole('row', { name: /Thời gian tăng/ })).toBeTruthy();
  expect(screen.queryByRole('row', { name: /Thời gian xác lập/ })).toBeNull();
});

it('ghi "Chưa tính được" khi chỉ số là null thay vì hiện số 0', () => {
  render(<MetricsList mode="TRACKING" caption="Bám" metrics={{ rmse: 0.09, convergenceTime: null }} />);
  const row = screen.getByRole('row', { name: /Thời gian hội tụ/ });
  expect(within(row).getByText('Chưa tính được')).toBeTruthy();
  expect(within(screen.getByRole('row', { name: /RMSE/ })).getByText(/0,09/)).toBeTruthy();
});

it('hiện ghi chú của bộ tính dưới bảng', () => {
  render(<MetricsList mode="STEP" caption="c" metrics={{ iae: 1 }} notes={[{ code: 'SHORT', message: 'Run ngắn nên giá trị cuối chưa chắc chắn.' }]} />);
  expect(screen.getByText('Run ngắn nên giá trị cuối chưa chắc chắn.')).toBeTruthy();
});
