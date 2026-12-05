// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { ScatterViewer } from '@/components/lab/ScatterViewer';

afterEach(cleanup);

it('exposes Pareto membership in text and allows selecting a point from the table', () => {
  const onSelectRun = vi.fn();
  render(<ScatterViewer xLabel="K" yLabel="RMSE" points={[
    { id: 'a', label: 'Run A', x: 1, y: 2, pareto: true },
    { id: 'b', label: 'Run B', x: 2, y: 3 },
  ]} onSelectRun={onSelectRun} />);
  fireEvent.click(screen.getByText('Xem bảng dữ liệu'));
  const row = screen.getByRole('row', { name: /Chọn Run Run A/ });
  expect(within(row).getByRole('cell', { name: 'Thuộc front Pareto' })).toBeTruthy();
  fireEvent.click(within(row).getByRole('button', { name: 'Chọn Run Run A' }));
  expect(onSelectRun).toHaveBeenCalledWith('a');
});
