import { describe, expect, it } from 'vitest';

import { MAX_CSV_BYTES } from '@/lib/limits';
import { previewRunSchema, runIdSchema, submitRunSchema } from '@/lib/schemas/runs';

const base = { taskId: 't1', groupId: 'g1', text: 'time,y\n0,1' };

describe('previewRunSchema', () => {
  it('nhận dữ liệu đúng và từ chối trường lạ', () => {
    expect(previewRunSchema.safeParse(base).success).toBe(true);
    expect(previewRunSchema.safeParse({ ...base, role: 'INSTRUCTOR' }).success).toBe(false);
  });
  it('chỉ nhận đơn vị thời gian là giây hoặc mili giây', () => {
    expect(previewRunSchema.safeParse({ ...base, timeScale: 0.001 }).success).toBe(true);
    expect(previewRunSchema.safeParse({ ...base, timeScale: 60 }).success).toBe(false);
  });
  it('từ chối tệp rỗng và tệp quá lớn', () => {
    expect(previewRunSchema.safeParse({ ...base, text: '' }).success).toBe(false);
    expect(previewRunSchema.safeParse({ ...base, text: 'x'.repeat(MAX_CSV_BYTES + 1) }).success).toBe(false);
  });
});

describe('submitRunSchema', () => {
  it('có nhãn, thẻ mặc định rỗng và vẫn nghiêm ngặt với trường lạ', () => {
    const ok = submitRunSchema.safeParse({ ...base, label: 'PID lần 1' });
    expect(ok.success && ok.data.tags).toEqual([]);
    expect(submitRunSchema.safeParse({ ...base, label: 'PID', authorId: 'x' }).success).toBe(false);
    expect(submitRunSchema.safeParse(base).success).toBe(false);
  });
  it('chuẩn hóa thẻ và giới hạn số lượng', () => {
    const ok = submitRunSchema.safeParse({ ...base, label: 'a', tags: ['PID', 'Baseline 1'] });
    expect(ok.success && ok.data.tags).toEqual(['pid', 'baseline 1']);
    expect(submitRunSchema.safeParse({ ...base, label: 'a', tags: ['1', '2', '3', '4', '5', '6'] }).success).toBe(false);
    expect(submitRunSchema.safeParse({ ...base, label: 'a', tags: ['<script>'] }).success).toBe(false);
  });
});

describe('runIdSchema', () => {
  it('cần mã Run', () => {
    expect(runIdSchema.safeParse({ runId: 'abc' }).success).toBe(true);
    expect(runIdSchema.safeParse({}).success).toBe(false);
  });
});
