// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { JointSmallMultiples } from '@/components/lab/JointSmallMultiples';

afterEach(cleanup);

it('shows the first six joints and opens the exact selected joint', () => {
  const joints = Array.from({ length: 7 }, (_, i) => ({
    name: 'Joint ' + (i + 1), series: { t: [0, 1], ref: [0, 1], y: [0, 0.9] },
  }));
  const onOpenJoint = vi.fn();
  render(<JointSmallMultiples joints={joints} onOpenJoint={onOpenJoint} />);
  expect(screen.getAllByRole('img')).toHaveLength(6);
  fireEvent.click(screen.getByRole('button', { name: 'Mở đồ thị Joint 6' }));
  expect(onOpenJoint).toHaveBeenCalledWith('Joint 6');
});
