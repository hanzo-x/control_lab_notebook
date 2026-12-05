// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ refresh: vi.fn(), create: vi.fn(), join: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh, push: vi.fn() }) }));
vi.mock('@/app/actions/groups', () => ({ createGroupAction: mocks.create, joinGroupAction: mocks.join }));

import { GroupForms } from '@/components/app/GroupForms';

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

it('tạo nhóm: gửi tên đã cắt khoảng trắng và hiện mã mời để gửi cho bạn cùng nhóm', async () => {
  mocks.create.mockResolvedValue({ ok: true, data: { id: 'g1', code: 'ABCD2345' } });
  render(<GroupForms />);
  fireEvent.change(screen.getByLabelText('Tên nhóm'), { target: { value: '  Robot 6 bậc  ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Tạo nhóm' }));
  await waitFor(() => expect(screen.getByRole('status').textContent).toContain('ABCD2345'));
  expect(mocks.create).toHaveBeenCalledWith({ name: 'Robot 6 bậc' });
  expect(mocks.refresh).toHaveBeenCalled();
});

it('vào nhóm bằng mã sai: hiện lỗi tiếng Việt ngay tại ô nhập, không làm mới trang', async () => {
  mocks.join.mockResolvedValue({ ok: false, error: 'Mã nhóm không đúng. Hãy hỏi lại bạn cùng nhóm.' });
  render(<GroupForms />);
  fireEvent.change(screen.getByLabelText('Mã mời'), { target: { value: 'sai' } });
  fireEvent.click(screen.getByRole('button', { name: 'Vào nhóm' }));
  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toContain('Mã nhóm không đúng');
  expect(screen.getByLabelText('Mã mời').getAttribute('aria-invalid')).toBe('true');
  expect(mocks.refresh).not.toHaveBeenCalled();
});

it('vào nhóm đúng mã: báo tên nhóm đã vào', async () => {
  mocks.join.mockResolvedValue({ ok: true, data: { id: 'g2', name: 'Robot Delta' } });
  render(<GroupForms />);
  fireEvent.change(screen.getByLabelText('Mã mời'), { target: { value: 'demog2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Vào nhóm' }));
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Đã vào nhóm Robot Delta.'));
  expect(mocks.join).toHaveBeenCalledWith({ code: 'demog2' });
});
