// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ refresh: vi.fn(), create: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh, push: vi.fn() }) }));
vi.mock('@/app/actions/runs', () => ({ createCommentAction: mocks.create }));

import { CommentForm } from '@/components/app/CommentForm';

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

const box = () => screen.getByLabelText('Viết bình luận') as HTMLTextAreaElement;
const anchor = () => screen.getByLabelText(/Gắn vào thời điểm/) as HTMLInputElement;
const send = () => screen.getByRole('button', { name: /Gửi bình luận|Đang gửi/ });

it('nút gửi bị khóa khi ô trống hoặc chỉ có khoảng trắng', () => {
  render(<CommentForm runId="r1" />);
  expect((send() as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(box(), { target: { value: '   ' } });
  expect((send() as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(box(), { target: { value: 'ok' } });
  expect((send() as HTMLButtonElement).disabled).toBe(false);
});

it('gửi xong thì báo thành công, làm mới trang và gửi đúng mốc thời gian (dấu phẩy thành dấu chấm)', async () => {
  mocks.create.mockResolvedValue({ ok: true, data: { id: 'c1' } });
  render(<CommentForm runId="r1" />);
  fireEvent.change(box(), { target: { value: 'Vọt lố hơi cao' } });
  fireEvent.change(anchor(), { target: { value: '1,25' } });
  fireEvent.click(send());
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Đã gửi bình luận.'));
  expect(mocks.create).toHaveBeenCalledWith({ runId: 'r1', body: 'Vọt lố hơi cao', tAnchor: 1.25 });
  expect(mocks.refresh).toHaveBeenCalledTimes(1);
  expect(box().value).toBe('');
  expect(anchor().value).toBe('');
});

it('ô nhập được xóa ngay khi bấm gửi, không đợi máy chủ trả lời, nên gõ tiếp ngay không bị mất chữ', async () => {
  let finish: (value: { ok: true; data: { id: string } }) => void = () => undefined;
  mocks.create.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  render(<CommentForm runId="r1" />);
  fireEvent.change(box(), { target: { value: 'Bình luận A' } });
  fireEvent.click(send());
  await waitFor(() => expect(box().value).toBe(''));
  expect(mocks.create).toHaveBeenCalledWith({ runId: 'r1', body: 'Bình luận A', tAnchor: undefined });

  fireEvent.change(box(), { target: { value: 'Bình luận B' } });
  finish({ ok: true, data: { id: 'c1' } });
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Đã gửi bình luận.'));
  expect(box().value).toBe('Bình luận B');
});

it('máy chủ từ chối thì hiện lỗi và trả lại nội dung đã gõ', async () => {
  mocks.create.mockResolvedValue({ ok: false, error: 'Bạn không được bình luận ở Run này.' });
  render(<CommentForm runId="r1" />);
  fireEvent.change(box(), { target: { value: 'Nội dung dài đã gõ' } });
  fireEvent.change(anchor(), { target: { value: '2' } });
  fireEvent.click(send());
  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toContain('Bạn không được bình luận');
  expect(box().value).toBe('Nội dung dài đã gõ');
  expect(anchor().value).toBe('2');
  expect(mocks.refresh).not.toHaveBeenCalled();
});

it('mốc thời gian sai thì báo lỗi ngay và không gọi máy chủ', () => {
  render(<CommentForm runId="r1" />);
  fireEvent.change(box(), { target: { value: 'Có mốc sai' } });
  fireEvent.change(anchor(), { target: { value: '-3' } });
  fireEvent.click(send());
  expect(screen.getByRole('alert').textContent).toContain('Mốc thời gian phải là số không âm');
  expect(mocks.create).not.toHaveBeenCalled();
  expect(box().value).toBe('Có mốc sai');
});
