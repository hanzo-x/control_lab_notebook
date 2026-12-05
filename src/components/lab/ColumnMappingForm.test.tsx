// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import type { TaskSchema } from '@/lib/types';
import { ColumnMappingForm } from '@/components/lab/ColumnMappingForm';

afterEach(cleanup);
const schema: TaskSchema = { mode: 'STEP', columns: [
  { role: 'time', required: true }, { role: 'y', required: true },
] };

it('validates required roles and confirms the milliseconds scale in a dialog', () => {
  const onConfirm = vi.fn();
  const props = { header: ['t_ms', 'q1'], schema, timeUnitGuess: 'ms' as const, onConfirm };
  const { rerender } = render(<ColumnMappingForm {...props} suggested={{ time: 't_ms' }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Xác nhận cột' }));
  expect(screen.getByRole('alert').textContent).toBe('Chọn cột bắt buộc.');
  expect(onConfirm).not.toHaveBeenCalled();
  rerender(<ColumnMappingForm {...props} suggested={{ time: 't_ms', y: 'q1' }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Xác nhận cột' }));
  expect(screen.getByRole('dialog', { name: 'Thời gian tính bằng mili giây?' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Mili giây (ms)' }));
  expect(onConfirm).toHaveBeenCalledWith({ time: 't_ms', y: 'q1' }, 0.001);
});
