// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { MetricsTable } from '@/components/lab/MetricsTable';

afterEach(cleanup);

it('identifies the smaller error and spells out an outlier flag in its own cell', () => {
  render(<MetricsTable columns={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]}
    rows={[{ id: 'rmse', label: 'RMSE', values: { a: 0.32, b: 0.05 }, better: 'lower' }]}
    flags={[{ rowId: 'rmse', columnId: 'a', reason: 'Lệch khỏi nhóm' }]} />);
  const row = screen.getByRole('row', { name: /RMSE/ });
  const [a, b] = within(row).getAllByRole('cell');
  expect(a.textContent).toContain('Cần kiểm tra · Lệch khỏi nhóm');
  expect(b.textContent).toContain('Tốt hơn');
});
