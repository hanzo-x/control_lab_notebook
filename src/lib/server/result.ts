import type { z } from 'zod';

import { flattenActionError } from '@/lib/schemas';

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

export function fail(error: string, fieldErrors?: Record<string, string[] | undefined>): { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> } {
  return fieldErrors ? { ok: false, error, fieldErrors } : { ok: false, error };
}

export function zodFail<T>(error: z.ZodError<T>) {
  const flat = flattenActionError(error);
  return fail(flat.formErrors[0] ?? Object.values(flat.fieldErrors).flat()[0] ?? 'Dữ liệu chưa hợp lệ.', flat.fieldErrors as Record<string, string[] | undefined>);
}

export const DENIED = {
  createTask: 'Bạn chưa có quyền tạo bài thí nghiệm. Hãy đăng nhập bằng tài khoản giảng viên.',
  editTask: 'Bạn chưa có quyền chỉnh sửa bài này. Hãy chọn bài bạn được phân công.',
  submitRun: 'Bạn chưa có quyền nộp cho bài này. Hãy kiểm tra nhóm và bài được cấp.',
  reviewRun: 'Bạn chưa có quyền duyệt Run. Hãy nhờ giảng viên phụ trách xem Run.',
  deleteRun: 'Bạn chưa có quyền xóa Run này.',
  editRun: 'Bạn chưa có quyền sửa Run này. Chỉ người đã nộp Run mới sửa được.',
  deleteComment: 'Bạn chưa có quyền xóa bình luận này. Chỉ người viết hoặc giảng viên mới xóa được.',
  groupMember: 'Bạn không thuộc nhóm này nên chưa đổi được.',
  comment: 'Bạn chưa có quyền bình luận trên Run này.',
  group: 'Chỉ sinh viên mới tạo hoặc tham gia nhóm.',
} as const;
