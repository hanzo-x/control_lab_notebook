// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ScopeViewer } from '@/components/scope/ScopeViewer';
import type { ScopeViewerProps } from '@/components/scope/types';
import { resetView } from '@/components/scope/viewState';

afterEach(cleanup);

const time = Array.from({ length: 205 }, (_, index) => index / 10);
const props: ScopeViewerProps = {
  runs: [{ id: 'first', label: 'PID', series: { t: time, y: time.map((value) => 2 * value) } }],
  panels: [{ id: 'position', yLabel: 'Vị trí (rad)', signals: ['y'] }],
  preset: 'scope', ariaLabel: 'Scope thí nghiệm', viewState: resetView(), onViewStateChange: () => {},
  showTable: true,
};

describe('ScopeViewer', () => {
  it('exposes a caption and scoped headers with up to 200 representative data rows', () => {
    render(<ScopeViewer {...props} />);
    const table = screen.getByRole('table', { name: /200\/205 hàng/ });
    expect(table.querySelector('caption')?.textContent).toContain('200/205');
    expect(within(table).getAllByRole('row')).toHaveLength(201);
    expect(within(table).getAllByRole('columnheader').every((cell) => cell.getAttribute('scope') === 'col')).toBe(true);
    expect(within(table).getAllByRole('rowheader').every((cell) => cell.getAttribute('scope') === 'row')).toBe(true);
    expect(within(table).getAllByRole('row').at(-1)?.textContent).toContain('20,40000');
  });

  it('retains the accessible name when the chart preset changes', () => {
    const { rerender } = render(<ScopeViewer {...props} />);
    expect(screen.getByRole('region', { name: props.ariaLabel }).getAttribute('data-preset')).toBe('scope');
    rerender(<ScopeViewer {...props} preset="report" />);
    const region = screen.getByRole('region', { name: props.ariaLabel });
    expect(region.getAttribute('data-preset')).toBe('report');
    expect(region.getAttribute('aria-label')).toBe('Scope thí nghiệm');
  });
});
