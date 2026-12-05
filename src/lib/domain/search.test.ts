import { describe, expect, it } from 'vitest';

import { filterTasks, fold } from '@/lib/domain/search';

const TASKS = [
  { id: 'a', title: 'Đáp ứng bước của động cơ DC', description: 'Đo vọt lố và thời gian xác lập.', mode: 'STEP' as const },
  { id: 'b', title: 'Bám quỹ đạo cánh tay 2 bậc', description: null, mode: 'TRACKING' as const },
  { id: 'c', title: 'Điều khiển trượt', description: 'Chattering và bám quỹ đạo hình sin.', mode: 'TRACKING' as const },
];

describe('fold', () => {
  it('bỏ dấu, đổi đ thành d và hạ chữ hoa', () => {
    expect(fold('Bám quỹ đạo')).toBe('bam quy dao');
    expect(fold('Đáp ứng BƯỚC')).toBe('dap ung buoc');
    expect(fold('Đ')).toBe('d');
  });

  it('giữ nguyên chuỗi đã là chữ thường không dấu', () => {
    expect(fold('step 2 dc')).toBe('step 2 dc');
  });
});

describe('filterTasks', () => {
  const ids = (list: { id: string }[]) => list.map((task) => task.id);

  it('từ khóa rỗng hoặc toàn khoảng trắng thì giữ tất cả', () => {
    expect(ids(filterTasks(TASKS, '', 'ALL'))).toEqual(['a', 'b', 'c']);
    expect(ids(filterTasks(TASKS, '   ', 'ALL'))).toEqual(['a', 'b', 'c']);
  });

  it('tìm theo tên không cần gõ dấu và không phân biệt hoa thường', () => {
    expect(ids(filterTasks(TASKS, 'dap ung', 'ALL'))).toEqual(['a']);
    expect(ids(filterTasks(TASKS, 'ĐIỀU KHIỂN', 'ALL'))).toEqual(['c']);
  });

  it('tìm cả trong mô tả, và bài không có mô tả không làm lỗi', () => {
    expect(ids(filterTasks(TASKS, 'quy dao', 'ALL'))).toEqual(['b', 'c']);
    expect(ids(filterTasks(TASKS, 'xac lap', 'ALL'))).toEqual(['a']);
  });

  it('lọc theo chế độ và kết hợp được với từ khóa', () => {
    expect(ids(filterTasks(TASKS, '', 'TRACKING'))).toEqual(['b', 'c']);
    expect(ids(filterTasks(TASKS, 'quy dao', 'STEP'))).toEqual([]);
    expect(ids(filterTasks(TASKS, 'chattering', 'TRACKING'))).toEqual(['c']);
  });

  it('không tìm thấy thì trả về danh sách rỗng và không sửa danh sách gốc', () => {
    const before = [...TASKS];
    expect(filterTasks(TASKS, 'khong co bai nay', 'ALL')).toEqual([]);
    expect(TASKS).toEqual(before);
  });
});
