import { describe, expect, it } from 'vitest';

import { safeNextPath } from '@/lib/safe-redirect';

describe('safeNextPath', () => {
  it('giữ đường dẫn nội bộ', () => {
    expect(safeNextPath('/tasks/abc?run=1')).toBe('/tasks/abc?run=1');
  });
  it('chặn địa chỉ ngoài, giao thức lạ và giá trị rỗng', () => {
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '', undefined, null, '/ok\r\nSet-Cookie: x=1']) {
      expect(safeNextPath(bad)).toBe('/tasks');
    }
  });
  it('nhận mảng (tham số lặp) và lấy phần tử đầu', () => {
    expect(safeNextPath(['/groups', '/x'])).toBe('/groups');
  });
});
