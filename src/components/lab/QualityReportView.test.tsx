// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { QualityReportView } from '@/components/lab/QualityReportView';

afterEach(cleanup);

it('shows a named warning and caps displayed row mentions at twenty', () => {
  render(<QualityReportView report={{
    ok: true, rowsRead: 100, rowsKept: 77, rowsDropped: 23, delimiter: ';', decimal: ',', hasBOM: false, timeUnitGuess: 'ms',
    issues: [{ level: 'warning', code: 'BAD_ROWS', message: 'Mẫu bị lỗi', rows: Array.from({ length: 23 }, (_, i) => i + 101) }],
  }} />);
  expect(screen.getByRole('heading', { name: 'Cảnh báo' })).toBeTruthy();
  const item = screen.getByRole('listitem');
  expect(within(item).getByText(/Dòng 101,/).textContent).toContain('120 · +3 dòng khác');
  expect(item.textContent).not.toContain('121');
});
