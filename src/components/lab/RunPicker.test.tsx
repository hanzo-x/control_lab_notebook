// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { RunPicker } from '@/components/lab/RunPicker';

afterEach(cleanup);

it('keeps two chosen runs and prevents adding a seventh', () => {
  const onChange = vi.fn();
  const runs = Array.from({ length: 7 }, (_, i) => ({ id: String(i + 1), label: 'Run ' + (i + 1) }));
  const { rerender } = render(<RunPicker runs={runs} selectedIds={['1', '2']} onChange={onChange} />);
  expect(screen.getByRole('checkbox', { name: 'Run 1' }).hasAttribute('disabled')).toBe(true);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Run 3' }));
  expect(onChange).toHaveBeenCalledWith(['1', '2', '3']);
  rerender(<RunPicker runs={runs} selectedIds={['1', '2', '3', '4', '5', '6']} onChange={onChange} />);
  expect(screen.getByRole('checkbox', { name: 'Run 7' }).hasAttribute('disabled')).toBe(true);
});
