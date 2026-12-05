// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { PoleZeroMap } from '@/components/lab/PoleZeroMap';

afterEach(cleanup);

it('identifies poles, zeros and the stable side of the complex plane in text', () => {
  render(<PoleZeroMap poles={[{ real: -2, imag: 3 }]} zeros={[{ real: 1, imag: 0 }]} />);
  expect(screen.getByText(/× Cực · ○ Zero · Vùng ổn định \(Re < 0\)/)).toBeTruthy();
  fireEvent.click(screen.getByText('Xem bảng dữ liệu'));
  const table = screen.getByRole('table', { name: /Bản đồ cực và zero/ });
  expect(within(table).getByRole('cell', { name: 'Cực' })).toBeTruthy();
  expect(within(table).getByRole('cell', { name: 'Zero' })).toBeTruthy();
});
