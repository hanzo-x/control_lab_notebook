// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { ThemeToggle } from '@/components/app/ThemeToggle';

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('đổi lần lượt Sáng → Tối → Theo hệ thống, nhớ lựa chọn và bật/tắt lớp "dark"', () => {
  render(<ThemeToggle />);
  const button = () => screen.getByRole('button');
  expect(button().getAttribute('aria-label')).toContain('Theo hệ thống');

  fireEvent.click(button());
  expect(button().getAttribute('aria-label')).toContain('Sáng');
  expect(localStorage.getItem('cln-theme')).toBe('light');
  expect(document.documentElement.classList.contains('dark')).toBe(false);

  fireEvent.click(button());
  expect(button().getAttribute('aria-label')).toContain('Tối');
  expect(localStorage.getItem('cln-theme')).toBe('dark');
  expect(document.documentElement.classList.contains('dark')).toBe(true);

  fireEvent.click(button());
  expect(button().getAttribute('aria-label')).toContain('Theo hệ thống');
  expect(localStorage.getItem('cln-theme')).toBeNull();
  expect(document.documentElement.classList.contains('dark')).toBe(false);
});
