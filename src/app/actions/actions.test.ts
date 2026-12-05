import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  db: {
    labTask: { create: vi.fn(), deleteMany: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
    run: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn(), deleteMany: vi.fn(), create: vi.fn(), count: vi.fn() },
    comment: { create: vi.fn(), findUnique: vi.fn(), deleteMany: vi.fn() },
    group: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
    groupMember: { upsert: vi.fn(), deleteMany: vi.fn() },
  },
  requireUser: vi.fn(),
  getActor: vi.fn(),
}));
vi.mock('@/lib/dal', () => ({ requireUser: mocks.requireUser, getActor: mocks.getActor }));
vi.mock('@/lib/db', () => ({ getDb: () => mocks.db }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { createGroupAction, joinGroupAction, leaveGroupAction, renameGroupAction } from '@/app/actions/groups';
import { createCommentAction, deleteCommentAction, deleteRunAction, previewRunAction, reviewRunAction, submitRunAction, updateRunAction } from '@/app/actions/runs';
import { createTaskAction, deleteTaskAction, updateTaskAction } from '@/app/actions/tasks';
import { DENIED } from '@/lib/server/result';

function signIn(role: 'STUDENT' | 'INSTRUCTOR', groupIds: string[] = []) {
  mocks.requireUser.mockResolvedValue({ id: 'u1', name: 'Người dùng', email: 'u1@example.com', role });
  mocks.getActor.mockResolvedValue({ userId: 'u1', role, groupIds });
}

const stepSchema = { mode: 'STEP', columns: [{ role: 'time', required: true }, { role: 'ref', required: true }, { role: 'y', required: true }] };
const validTask = { title: 'Bước 1 rad', mode: 'STEP', schema: stepSchema };

function stepCsv(): string {
  const rows = ['time,ref,y'];
  for (let i = 0; i < 120; i++) {
    const t = i * 0.05;
    rows.push(`${t.toFixed(2)},1,${(1 - Math.exp(-t * 2)).toFixed(5)}`);
  }
  return rows.join('\n') + '\n';
}

beforeEach(() => {
  vi.clearAllMocks();
  signIn('STUDENT', ['g1']);
});

describe('mọi Server Action bắt đầu bằng requireUser(): chưa đăng nhập thì không đụng tới dữ liệu', () => {
  const calls: Array<[string, () => Promise<unknown>]> = [
    ['createTaskAction', () => createTaskAction(validTask)],
    ['deleteTaskAction', () => deleteTaskAction({ taskId: 't1' })],
    ['previewRunAction', () => previewRunAction({ taskId: 't1', groupId: 'g1', text: 'a' })],
    ['submitRunAction', () => submitRunAction({ taskId: 't1', groupId: 'g1', text: 'a', label: 'x' })],
    ['reviewRunAction', () => reviewRunAction({ runId: 'r1', status: 'APPROVED' })],
    ['deleteRunAction', () => deleteRunAction({ runId: 'r1' })],
    ['createCommentAction', () => createCommentAction({ runId: 'r1', body: 'hi' })],
    ['createGroupAction', () => createGroupAction({ name: 'N' })],
    ['joinGroupAction', () => joinGroupAction({ code: 'ABC' })],
    ['updateTaskAction', () => updateTaskAction({ taskId: 't1', title: 'Tên mới' })],
    ['updateRunAction', () => updateRunAction({ runId: 'r1', label: 'x' })],
    ['deleteCommentAction', () => deleteCommentAction({ commentId: 'c1' })],
    ['renameGroupAction', () => renameGroupAction({ groupId: 'g1', name: 'Mới' })],
    ['leaveGroupAction', () => leaveGroupAction({ groupId: 'g1' })],
  ];

  it.each(calls)('%s', async (_name, call) => {
    mocks.requireUser.mockRejectedValue(new Error('NEXT_REDIRECT'));
    await expect(call()).rejects.toThrow('NEXT_REDIRECT');
    expect(mocks.getActor).not.toHaveBeenCalled();
    for (const table of Object.values(mocks.db)) for (const fn of Object.values(table)) expect(fn).not.toHaveBeenCalled();
  });
});

describe('bài thí nghiệm', () => {
  it('sinh viên không tạo hay xóa được bài', async () => {
    expect(await createTaskAction(validTask)).toEqual({ ok: false, error: DENIED.createTask });
    expect(await deleteTaskAction({ taskId: 't1' })).toEqual({ ok: false, error: DENIED.editTask });
    expect(mocks.db.labTask.create).not.toHaveBeenCalled();
    expect(mocks.db.labTask.deleteMany).not.toHaveBeenCalled();
  });

  it('giảng viên tạo bài: người tạo luôn là người đăng nhập, không nhận createdById từ dữ liệu gửi lên', async () => {
    signIn('INSTRUCTOR');
    mocks.db.labTask.create.mockResolvedValue({ id: 't9' });
    expect(await createTaskAction(validTask)).toEqual({ ok: true, data: { id: 't9' } });
    expect(mocks.db.labTask.create.mock.calls[0][0].data.createdById).toBe('u1');

    mocks.db.labTask.create.mockClear();
    const forged = await createTaskAction({ ...validTask, createdById: 'ke-gian' });
    expect(forged.ok).toBe(false);
    expect(mocks.db.labTask.create).not.toHaveBeenCalled();
  });

  it('dữ liệu bài sai thì báo lỗi tiếng Việt và không ghi gì', async () => {
    signIn('INSTRUCTOR');
    const result = await createTaskAction({ ...validTask, title: '' });
    expect(result.ok).toBe(false);
    expect(mocks.db.labTask.create).not.toHaveBeenCalled();
  });
});

describe('duyệt Run', () => {
  it('sinh viên không duyệt được', async () => {
    expect(await reviewRunAction({ runId: 'r1', status: 'APPROVED' })).toEqual({ ok: false, error: DENIED.reviewRun });
    expect(mocks.db.run.updateMany).not.toHaveBeenCalled();
  });

  it('giảng viên duyệt: ghi trạng thái và ghi chú; trạng thái ngoài danh sách bị từ chối', async () => {
    signIn('INSTRUCTOR');
    mocks.db.run.findUnique.mockResolvedValue({ labTaskId: 't1' });
    expect((await reviewRunAction({ runId: 'r1', status: 'FLAGGED', note: 'Đo lại nhé.' })).ok).toBe(true);
    expect(mocks.db.run.updateMany).toHaveBeenCalledWith({ where: { id: 'r1' }, data: { status: 'FLAGGED', reviewNote: 'Đo lại nhé.' } });

    mocks.db.run.updateMany.mockClear();
    expect((await reviewRunAction({ runId: 'r1', status: 'PENDING' })).ok).toBe(false);
    expect(mocks.db.run.updateMany).not.toHaveBeenCalled();
  });
});

describe('xóa Run', () => {
  it('sinh viên không xóa được Run của nhóm khác', async () => {
    mocks.db.run.findUnique.mockResolvedValue({ groupId: 'g2', authorId: 'u2', labTaskId: 't1' });
    expect(await deleteRunAction({ runId: 'r1' })).toEqual({ ok: false, error: DENIED.deleteRun });
    expect(mocks.db.run.deleteMany).not.toHaveBeenCalled();
  });

  it('sinh viên cùng nhóm nhưng không phải người nộp cũng không xóa được', async () => {
    mocks.db.run.findUnique.mockResolvedValue({ groupId: 'g1', authorId: 'u2', labTaskId: 't1' });
    expect(await deleteRunAction({ runId: 'r1' })).toEqual({ ok: false, error: DENIED.deleteRun });
    expect(mocks.db.run.deleteMany).not.toHaveBeenCalled();
  });

  it('xóa Run của chính mình: điều kiện sở hữu nằm ngay trong câu lệnh xóa', async () => {
    mocks.db.run.findUnique.mockResolvedValue({ groupId: 'g1', authorId: 'u1', labTaskId: 't1' });
    mocks.db.run.deleteMany.mockResolvedValue({ count: 1 });
    expect(await deleteRunAction({ runId: 'r1' })).toEqual({ ok: true, data: { taskId: 't1' } });
    expect(mocks.db.run.deleteMany).toHaveBeenCalledWith({ where: { id: 'r1', authorId: 'u1', groupId: { in: ['g1'] } } });
  });

  it('nếu Run đã đổi chủ giữa lúc kiểm tra và lúc xóa thì không xóa gì', async () => {
    mocks.db.run.findUnique.mockResolvedValue({ groupId: 'g1', authorId: 'u1', labTaskId: 't1' });
    mocks.db.run.deleteMany.mockResolvedValue({ count: 0 });
    expect(await deleteRunAction({ runId: 'r1' })).toEqual({ ok: false, error: DENIED.deleteRun });
  });

  it('giảng viên xóa được mọi Run (chỉ lọc theo mã Run)', async () => {
    signIn('INSTRUCTOR');
    mocks.db.run.findUnique.mockResolvedValue({ groupId: 'g2', authorId: 'u2', labTaskId: 't1' });
    mocks.db.run.deleteMany.mockResolvedValue({ count: 1 });
    expect((await deleteRunAction({ runId: 'r1' })).ok).toBe(true);
    expect(mocks.db.run.deleteMany).toHaveBeenCalledWith({ where: { id: 'r1' } });
  });
});

describe('nộp Run', () => {
  const payload = { taskId: 't1', groupId: 'g1', label: 'Lần 1', tags: ['KP-2'] };

  beforeEach(() => {
    mocks.db.labTask.findUnique.mockResolvedValue({ id: 't1', mode: 'STEP', schema: stepSchema });
    mocks.db.run.count.mockResolvedValue(0);
    mocks.db.run.create.mockResolvedValue({ id: 'newrun' });
  });

  it('không nộp được cho nhóm mình không thuộc, kể cả khi xem trước', async () => {
    const text = stepCsv();
    expect(await submitRunAction({ ...payload, groupId: 'g9', text })).toEqual({ ok: false, error: DENIED.submitRun });
    expect(await previewRunAction({ taskId: 't1', groupId: 'g9', text })).toEqual({ ok: false, error: DENIED.submitRun });
    expect(mocks.db.run.create).not.toHaveBeenCalled();
  });

  it('giảng viên không nộp Run', async () => {
    signIn('INSTRUCTOR');
    expect(await submitRunAction({ ...payload, text: stepCsv() })).toEqual({ ok: false, error: DENIED.submitRun });
    expect(mocks.db.run.create).not.toHaveBeenCalled();
  });

  it('nộp hợp lệ: máy chủ tự tính chỉ số, trạng thái luôn là "Chờ duyệt", người nộp là người đăng nhập', async () => {
    const result = await submitRunAction({ ...payload, text: stepCsv(), fileName: 'run.csv' });
    expect(result).toEqual({ ok: true, data: { id: 'newrun' } });
    const data = mocks.db.run.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ status: 'PENDING', authorId: 'u1', groupId: 'g1', labTaskId: 't1', mode: 'STEP', label: 'Lần 1', fullLength: 120 });
    expect(data.metrics.step).toBeTruthy();
    expect(data.tags.create[0].tag.connectOrCreate.where).toEqual({ name: 'kp-2' });
  });

  it('không chấp nhận chỉ số, trạng thái hay người nộp do trình duyệt gửi lên', async () => {
    for (const extra of [{ status: 'APPROVED' }, { authorId: 'ke-gian' }, { metrics: { step: { overshootPct: 0 } } }]) {
      const result = await submitRunAction({ ...payload, text: stepCsv(), ...extra });
      expect(result.ok).toBe(false);
    }
    expect(mocks.db.run.create).not.toHaveBeenCalled();
  });

  it('chặn khi đã nộp quá số Run cho phép', async () => {
    mocks.db.run.count.mockResolvedValue(100);
    const result = await submitRunAction({ ...payload, text: stepCsv() });
    expect(result.ok).toBe(false);
    expect(mocks.db.run.create).not.toHaveBeenCalled();
  });

  it('tệp thiếu cột bắt buộc thì không lưu', async () => {
    const result = await submitRunAction({ ...payload, text: 'time,ref\n0,1\n0.05,1\n0.1,1\n' });
    expect(result.ok).toBe(false);
    expect(mocks.db.run.create).not.toHaveBeenCalled();
  });
});

describe('bình luận', () => {
  it('sinh viên chỉ bình luận được trên Run của nhóm mình', async () => {
    mocks.db.run.findUnique.mockResolvedValue({ groupId: 'g2' });
    expect(await createCommentAction({ runId: 'r1', body: 'Xin chào' })).toEqual({ ok: false, error: DENIED.comment });
    expect(mocks.db.comment.create).not.toHaveBeenCalled();

    mocks.db.run.findUnique.mockResolvedValue({ groupId: 'g1' });
    expect((await createCommentAction({ runId: 'r1', body: 'Xin chào', tAnchor: 1.5 })).ok).toBe(true);
    expect(mocks.db.comment.create).toHaveBeenCalledWith({ data: { runId: 'r1', authorId: 'u1', body: 'Xin chào', tAnchor: 1.5 } });
  });
});

describe('nhóm', () => {
  it('giảng viên không tạo hay vào nhóm', async () => {
    signIn('INSTRUCTOR');
    expect(await createGroupAction({ name: 'N' })).toEqual({ ok: false, error: DENIED.group });
    expect(await joinGroupAction({ code: 'ABC' })).toEqual({ ok: false, error: DENIED.group });
    expect(mocks.db.group.create).not.toHaveBeenCalled();
  });

  it('sinh viên tạo nhóm: là thành viên đầu tiên và nhận mã mời 8 ký tự dễ đọc', async () => {
    mocks.db.group.create.mockImplementation(async ({ data }: { data: { code: string } }) => ({ id: 'g5', code: data.code }));
    const result = await createGroupAction({ name: 'Robot' });
    expect(result.ok).toBe(true);
    const data = mocks.db.group.create.mock.calls[0][0].data;
    expect(data.members).toEqual({ create: { userId: 'u1' } });
    expect(data.code).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/);
  });

  it('vào nhóm: mã được chuẩn hóa (bỏ khoảng trắng, viết hoa); mã sai thì báo lỗi', async () => {
    mocks.db.group.findUnique.mockResolvedValue(null);
    const wrong = await joinGroupAction({ code: ' demo g1 ' });
    expect(wrong).toMatchObject({ ok: false });
    expect(mocks.db.group.findUnique.mock.calls[0][0].where).toEqual({ code: 'DEMOG1' });
    expect(mocks.db.groupMember.upsert).not.toHaveBeenCalled();

    mocks.db.group.findUnique.mockResolvedValue({ id: 'g1', name: 'Robot' });
    expect(await joinGroupAction({ code: 'demog1' })).toEqual({ ok: true, data: { id: 'g1', name: 'Robot' } });
    expect(mocks.db.groupMember.upsert.mock.calls[0][0].where).toEqual({ userId_groupId: { userId: 'u1', groupId: 'g1' } });
  });
});

describe('sửa bài', () => {
  it('sinh viên không sửa được bài', async () => {
    expect(await updateTaskAction({ taskId: 't1', title: 'Tên mới' })).toEqual({ ok: false, error: DENIED.editTask });
    expect(mocks.db.labTask.updateMany).not.toHaveBeenCalled();
  });

  it('giảng viên sửa tên và mô tả; mô tả rỗng được lưu là null', async () => {
    signIn('INSTRUCTOR');
    mocks.db.labTask.updateMany.mockResolvedValue({ count: 1 });
    expect(await updateTaskAction({ taskId: 't1', title: 'Tên mới', description: '' })).toEqual({ ok: true, data: undefined });
    expect(mocks.db.labTask.updateMany).toHaveBeenCalledWith({ where: { id: 't1' }, data: { title: 'Tên mới', description: null } });
  });

  it('từ chối trường lạ (đổi chế độ), tên quá ngắn và bài không tồn tại', async () => {
    signIn('INSTRUCTOR');
    expect((await updateTaskAction({ taskId: 't1', title: 'Tên mới', mode: 'TRACKING' })).ok).toBe(false);
    expect((await updateTaskAction({ taskId: 't1', title: 'ab' })).ok).toBe(false);
    expect(mocks.db.labTask.updateMany).not.toHaveBeenCalled();
    mocks.db.labTask.updateMany.mockResolvedValue({ count: 0 });
    expect(await updateTaskAction({ taskId: 'none', title: 'Tên mới' })).toEqual({ ok: false, error: 'Không tìm thấy bài thí nghiệm.' });
  });
});

describe('sửa nhãn và thẻ của Run', () => {
  it('tác giả sửa được; điều kiện sở hữu nằm ngay trong câu lệnh ghi; thẻ trùng được gộp', async () => {
    mocks.db.run.findUnique.mockResolvedValue({ groupId: 'g1', authorId: 'u1', labTaskId: 't1' });
    mocks.db.run.update.mockResolvedValue({});
    expect(await updateRunAction({ runId: 'r1', label: 'Lần 2', tags: ['kp-2', 'KP-2', 'sim'] })).toEqual({ ok: true, data: undefined });
    const call = mocks.db.run.update.mock.calls[0]![0];
    expect(call.where).toEqual({ id: 'r1', authorId: 'u1', groupId: { in: ['g1'] } });
    expect(call.data.label).toBe('Lần 2');
    expect(call.data.tags.deleteMany).toEqual({});
    expect(call.data.tags.create).toHaveLength(2);
  });

  it('không phải tác giả, khác nhóm hoặc là giảng viên thì bị từ chối và không ghi gì', async () => {
    mocks.db.run.findUnique.mockResolvedValue({ groupId: 'g1', authorId: 'u2', labTaskId: 't1' });
    expect(await updateRunAction({ runId: 'r1', label: 'x' })).toEqual({ ok: false, error: DENIED.editRun });
    mocks.db.run.findUnique.mockResolvedValue({ groupId: 'g9', authorId: 'u1', labTaskId: 't1' });
    expect(await updateRunAction({ runId: 'r1', label: 'x' })).toEqual({ ok: false, error: DENIED.editRun });
    signIn('INSTRUCTOR');
    mocks.db.run.findUnique.mockResolvedValue({ groupId: 'g1', authorId: 'u1', labTaskId: 't1' });
    expect(await updateRunAction({ runId: 'r1', label: 'x' })).toEqual({ ok: false, error: DENIED.editRun });
    expect(mocks.db.run.update).not.toHaveBeenCalled();
  });

  it('câu lệnh ghi không tìm thấy bản ghi (P2025) được báo là không có quyền; từ chối trường lạ và thẻ sai', async () => {
    mocks.db.run.findUnique.mockResolvedValue({ groupId: 'g1', authorId: 'u1', labTaskId: 't1' });
    mocks.db.run.update.mockRejectedValue({ code: 'P2025' });
    expect(await updateRunAction({ runId: 'r1', label: 'x' })).toEqual({ ok: false, error: DENIED.editRun });
    expect((await updateRunAction({ runId: 'r1', label: 'x', status: 'APPROVED' })).ok).toBe(false);
    expect((await updateRunAction({ runId: 'r1', label: 'x', tags: ['<script>'] })).ok).toBe(false);
    expect((await updateRunAction({ runId: 'r1', label: '' })).ok).toBe(false);
  });
});

describe('xóa bình luận', () => {
  it('sinh viên chỉ xóa bình luận do chính mình viết', async () => {
    mocks.db.comment.findUnique.mockResolvedValue({ authorId: 'u2', runId: 'r1' });
    expect(await deleteCommentAction({ commentId: 'c1' })).toEqual({ ok: false, error: DENIED.deleteComment });
    expect(mocks.db.comment.deleteMany).not.toHaveBeenCalled();

    mocks.db.comment.findUnique.mockResolvedValue({ authorId: 'u1', runId: 'r1' });
    mocks.db.comment.deleteMany.mockResolvedValue({ count: 1 });
    expect(await deleteCommentAction({ commentId: 'c1' })).toEqual({ ok: true, data: undefined });
    expect(mocks.db.comment.deleteMany).toHaveBeenCalledWith({ where: { id: 'c1', authorId: 'u1' } });
  });

  it('giảng viên xóa được bình luận của người khác; bình luận không tồn tại thì báo lỗi', async () => {
    signIn('INSTRUCTOR');
    mocks.db.comment.findUnique.mockResolvedValue({ authorId: 'u2', runId: 'r1' });
    mocks.db.comment.deleteMany.mockResolvedValue({ count: 1 });
    expect(await deleteCommentAction({ commentId: 'c1' })).toEqual({ ok: true, data: undefined });
    expect(mocks.db.comment.deleteMany).toHaveBeenCalledWith({ where: { id: 'c1' } });
    mocks.db.comment.findUnique.mockResolvedValue(null);
    expect(await deleteCommentAction({ commentId: 'zzz' })).toEqual({ ok: false, error: 'Không tìm thấy bình luận.' });
  });
});

describe('đổi tên và rời nhóm', () => {
  it('thành viên đổi tên nhóm; điều kiện "là thành viên" nằm trong câu lệnh ghi', async () => {
    mocks.db.group.updateMany.mockResolvedValue({ count: 1 });
    expect(await renameGroupAction({ groupId: 'g1', name: 'Tên mới' })).toEqual({ ok: true, data: undefined });
    expect(mocks.db.group.updateMany).toHaveBeenCalledWith({ where: { id: 'g1', members: { some: { userId: 'u1' } } }, data: { name: 'Tên mới' } });
  });

  it('người không thuộc nhóm và giảng viên đều bị từ chối', async () => {
    expect(await renameGroupAction({ groupId: 'g9', name: 'Tên mới' })).toEqual({ ok: false, error: DENIED.groupMember });
    expect(await leaveGroupAction({ groupId: 'g9' })).toEqual({ ok: false, error: DENIED.groupMember });
    signIn('INSTRUCTOR');
    expect(await renameGroupAction({ groupId: 'g1', name: 'Tên mới' })).toEqual({ ok: false, error: DENIED.groupMember });
    expect(await leaveGroupAction({ groupId: 'g1' })).toEqual({ ok: false, error: DENIED.groupMember });
    expect(mocks.db.group.updateMany).not.toHaveBeenCalled();
    expect(mocks.db.groupMember.deleteMany).not.toHaveBeenCalled();
  });

  it('rời nhóm chỉ xóa liên kết của chính mình; từ chối tên rỗng', async () => {
    mocks.db.groupMember.deleteMany.mockResolvedValue({ count: 1 });
    expect(await leaveGroupAction({ groupId: 'g1' })).toEqual({ ok: true, data: undefined });
    expect(mocks.db.groupMember.deleteMany).toHaveBeenCalledWith({ where: { groupId: 'g1', userId: 'u1' } });
    expect((await renameGroupAction({ groupId: 'g1', name: '  ' })).ok).toBe(false);
    mocks.db.groupMember.deleteMany.mockResolvedValue({ count: 0 });
    expect(await leaveGroupAction({ groupId: 'g1' })).toEqual({ ok: false, error: DENIED.groupMember });
  });
});
