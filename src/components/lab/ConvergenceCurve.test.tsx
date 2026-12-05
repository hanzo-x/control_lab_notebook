// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { ConvergenceCurve } from '@/components/lab/ConvergenceCurve';

afterEach(cleanup);

it('renders the data table and leaves nonpositive values blank in log mode', () => {
  render(<ConvergenceCurve history={[{ iteration: 0, value: 1 }, { iteration: 1, value: 0 }]} />);
  fireEvent.click(screen.getByText('Xem bảng dữ liệu'));
  const table = screen.getByRole('table', { name: /Lịch sử tối ưu/ });
  expect(within(table).getAllByRole('cell', { name: '0,0000' })).toHaveLength(2);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Trục tung logarit' }));
  expect(screen.getByText('Thang logarit hiển thị các giá trị dương.')).toBeTruthy();
  expect(within(table).getByRole('cell', { name: '—' })).toBeTruthy();
});
