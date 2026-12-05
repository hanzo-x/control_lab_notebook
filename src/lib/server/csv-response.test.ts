import { describe, expect, it } from 'vitest';

import { csvOptions, csvResponse, jsonError, safeFileName } from '@/lib/server/csv-response';

describe('safeFileName', () => {
  it('bỏ dấu tiếng Việt và thay ký tự lạ bằng gạch ngang', () => {
    expect(safeFileName('Bám quỹ đạo sin khớp 1 (lớp demo)')).toBe('Bam-quy-dao-sin-khop-1-lop-demo');
    expect(safeFileName('Đáp ứng bước 1 rad (STEP)')).toBe('Dap-ung-buoc-1-rad-STEP');
  });

  it('không để lọt ký tự điều khiển, dấu đường dẫn hay dấu ngoặc kép', () => {
    const name = safeFileName('../../etc/passwd"\r\nSet-Cookie: x=1');
    expect(name).not.toMatch(/[\\/"\r\n:;=\s]/);
    expect(name.startsWith('.')).toBe(false);
  });

  it('dùng tên dự phòng khi không còn ký tự hợp lệ và giới hạn độ dài', () => {
    expect(safeFileName('???')).toBe('xuat');
    expect(safeFileName('', 'run')).toBe('run');
    expect(safeFileName('a'.repeat(500)).length).toBeLessThanOrEqual(60);
  });
});

describe('csvOptions', () => {
  it('mặc định dùng dấu phẩy, dấu chấm thập phân, không BOM', () => {
    expect(csvOptions(new Request('http://x/api/runs/1/export'))).toEqual({ delimiter: ',', decimal: '.', bom: false });
  });

  it('?format=excel dùng dấu chấm phẩy, dấu phẩy thập phân và BOM cho Excel tiếng Việt', () => {
    expect(csvOptions(new Request('http://x/api/runs/1/export?format=excel'))).toEqual({ delimiter: ';', decimal: ',', bom: true });
  });

  it('giá trị format lạ được coi như mặc định', () => {
    expect(csvOptions(new Request('http://x/?format=xlsx')).delimiter).toBe(',');
  });
});

describe('csvResponse và jsonError', () => {
  it('đặt đúng kiểu nội dung, tên tệp và không cho lưu bộ nhớ đệm dùng chung', async () => {
    const response = csvResponse('a,b\r\n1,2\r\n', 'Lần đo 1');
    expect(response.headers.get('Content-Type')).toBe('text/csv; charset=utf-8');
    expect(response.headers.get('Content-Disposition')).toBe('attachment; filename="Lan-do-1.csv"');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(await response.text()).toBe('a,b\r\n1,2\r\n');
  });

  it('jsonError trả mã trạng thái và thông báo tiếng Việt', async () => {
    const response = jsonError('Không tìm thấy Run.', 404);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Không tìm thấy Run.' });
  });
});
