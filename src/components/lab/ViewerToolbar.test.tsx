// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { ViewerToolbar } from '@/components/lab/ViewerToolbar';

afterEach(cleanup);

it('publishes the export format and exposes the pressed cursor state', () => {
  const onExport = vi.fn();
  const onToggleCursors = vi.fn();
  render(<ViewerToolbar preset="report" cursorsOn onReset={vi.fn()} onPresetChange={vi.fn()}
    onExport={onExport} onToggleCursors={onToggleCursors} />);
  const cursor = screen.getByRole('button', { name: 'Con trỏ A/B' });
  expect(cursor.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(cursor);
  fireEvent.click(screen.getByRole('button', { name: 'Xuất SVG' }));
  expect(onToggleCursors).toHaveBeenCalledOnce();
  expect(onExport).toHaveBeenCalledWith('svg');
});
