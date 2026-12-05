// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import type { PreviewData } from '@/lib/upload-types';
import type { TaskSchema } from '@/lib/types';

const mocks = vi.hoisted(() => ({ push: vi.fn(), preview: vi.fn(), submit: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push, refresh: vi.fn() }) }));
vi.mock('@/app/actions/runs', () => ({ previewRunAction: mocks.preview, submitRunAction: mocks.submit }));
vi.mock('@/components/app/RunViewer', () => ({
  RunViewer: ({ ariaLabel }: { ariaLabel: string }) => <div role="img" aria-label={ariaLabel} />,
}));

import { UploadFlow } from '@/components/app/UploadFlow';

const schema: TaskSchema = {
  mode: 'STEP',
  columns: [{ role: 'time', required: true, unit: 's' }, { role: 'ref', required: true }, { role: 'y', required: true }],
};
const task = { id: 't1', title: 'Bước 1 rad', mode: 'STEP' as const, schema };
const groups = [{ id: 'g1', name: 'Nhóm 1' }];
const csv = 'time,ref,y\n0,1,0\n1,1,0.9\n2,1,1\n';

const okReport = { ok: true, rowsRead: 3, rowsKept: 3, rowsDropped: 0, delimiter: ',' as const, decimal: '.' as const, hasBOM: false, timeUnitGuess: 's' as const, issues: [] };
const mapping = { time: 'time', ref: 'ref', y: 'y' };
const previewData: PreviewData = {
  ok: true, report: okReport, header: ['time', 'ref', 'y'], suggestedMapping: mapping, mapping,
  preview: {
    fullLength: 3, series: { t: [0, 1, 2], ref: [1, 1, 1], y: [0, 0.9, 1] },
    step: null, tracking: null, control: null, spectrum: null,
    metrics: { overshootPct: 4.5, riseTime: 0.8 }, notes: [],
  },
};

function chooseFile(name = 'my run.CSV') {
  fireEvent.change(screen.getByLabelText('Tệp CSV trên thiết bị'), { target: { files: [new File([csv], name)] } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.preview.mockResolvedValue({ ok: true, data: previewData });
});
afterEach(cleanup);

it('đi hết luồng: chọn tệp → kiểm tra → xác nhận cột → xem trước → nộp và chuyển sang trang Run', async () => {
  mocks.submit.mockResolvedValue({ ok: true, data: { id: 'run1' } });
  render(<UploadFlow task={task} groups={groups} />);

  chooseFile();
  await screen.findByRole('button', { name: 'Xác nhận cột' });
  expect(mocks.preview).toHaveBeenCalledWith({ taskId: 't1', groupId: 'g1', text: csv });
  expect(screen.queryByRole('heading', { name: 'Xem trước và nộp' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Nộp Run' })).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Xác nhận cột' }));
  await screen.findByRole('heading', { name: 'Xem trước và nộp' });
  expect(mocks.preview).toHaveBeenLastCalledWith({ taskId: 't1', groupId: 'g1', text: csv, mapping, timeScale: 1 });
  expect(screen.getByRole('row', { name: /Vọt lố/ })).toBeTruthy();
  expect((screen.getByLabelText('Tên Run') as HTMLInputElement).value).toBe('my run');

  fireEvent.change(screen.getByLabelText('Tên Run'), { target: { value: ' Lần 1 ' } });
  fireEvent.change(screen.getByLabelText('Thẻ (không bắt buộc)'), { target: { value: 'KP-2, Simulink, kp-2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Nộp Run' }));

  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/runs/run1'));
  expect(mocks.submit).toHaveBeenCalledWith({
    taskId: 't1', groupId: 'g1', text: csv, mapping, timeScale: 1,
    label: 'Lần 1', tags: ['kp-2', 'simulink'], fileName: 'my run.CSV',
  });
});

it('máy chủ từ chối xem trước: hiện thông báo và không mở bước nộp', async () => {
  mocks.preview.mockResolvedValue({ ok: false, error: 'Bạn chưa có quyền nộp cho bài này. Hãy kiểm tra nhóm và bài được cấp.' });
  render(<UploadFlow task={task} groups={groups} />);
  chooseFile();
  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toContain('chưa có quyền nộp');
  expect(screen.queryByRole('button', { name: 'Xác nhận cột' })).toBeNull();
});

it('tệp lỗi (không tính được chỉ số): vẫn cho sửa phép ghép cột nhưng không có bước nộp', async () => {
  mocks.preview.mockResolvedValue({
    ok: true,
    data: { ...previewData, ok: false, preview: null, report: { ...okReport, ok: false, issues: [{ code: 'MISSING_COLUMN', level: 'error', message: 'Thiếu cột bắt buộc.' }] } },
  });
  render(<UploadFlow task={task} groups={groups} />);
  chooseFile('loi.csv');
  await screen.findByText('Dữ liệu cần được sửa');
  fireEvent.click(screen.getByRole('button', { name: 'Xác nhận cột' }));
  await waitFor(() => expect(mocks.preview).toHaveBeenCalledTimes(2));
  expect(screen.queryByRole('heading', { name: 'Xem trước và nộp' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Nộp Run' })).toBeNull();
});

it('lỗi từ máy chủ khi nộp hiện ngay dưới ô tương ứng và không chuyển trang', async () => {
  mocks.submit.mockResolvedValue({ ok: false, error: 'Tên Run chưa hợp lệ.', fieldErrors: { label: ['Cần ít nhất 1 ký tự.'] } });
  render(<UploadFlow task={task} groups={groups} />);
  chooseFile();
  fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận cột' }));
  await screen.findByRole('heading', { name: 'Xem trước và nộp' });
  fireEvent.click(screen.getByRole('button', { name: 'Nộp Run' }));
  await screen.findByText('Cần ít nhất 1 ký tự.');
  expect(screen.getByLabelText('Tên Run').getAttribute('aria-invalid')).toBe('true');
  expect(mocks.push).not.toHaveBeenCalled();
});

it('thành viên của nhiều nhóm phải chọn nhóm nộp, và nhóm đã chọn được gửi lên máy chủ', async () => {
  render(<UploadFlow task={task} groups={[{ id: 'g1', name: 'Nhóm 1' }, { id: 'g2', name: 'Nhóm 2' }]} />);
  fireEvent.change(screen.getByLabelText('Nộp cho nhóm'), { target: { value: 'g2' } });
  chooseFile();
  await screen.findByRole('button', { name: 'Xác nhận cột' });
  expect(mocks.preview).toHaveBeenCalledWith({ taskId: 't1', groupId: 'g2', text: csv });
});

it('chặn nộp khi tên Run trống hoặc có quá nhiều thẻ', async () => {
  render(<UploadFlow task={task} groups={groups} />);
  chooseFile();
  fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận cột' }));
  await screen.findByRole('heading', { name: 'Xem trước và nộp' });
  const submit = screen.getByRole('button', { name: 'Nộp Run' }) as HTMLButtonElement;
  fireEvent.change(screen.getByLabelText('Tên Run'), { target: { value: '   ' } });
  expect(submit.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText('Tên Run'), { target: { value: 'ok' } });
  expect(submit.disabled).toBe(false);
  fireEvent.change(screen.getByLabelText('Thẻ (không bắt buộc)'), { target: { value: 'a,b,c,d,e,f' } });
  expect(submit.disabled).toBe(true);
  expect(screen.getByText('Tối đa 5 thẻ.')).toBeTruthy();
});
