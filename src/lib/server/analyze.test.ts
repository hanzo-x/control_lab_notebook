import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { analyzeUpload } from '@/lib/server/analyze';
import type { TaskSchema } from '@/lib/types';

const step: TaskSchema = { mode: 'STEP', columns: [
  { role: 'time', required: true }, { role: 'ref', required: true }, { role: 'y', required: true }, { role: 'u', required: false },
] };
const tracking: TaskSchema = { mode: 'TRACKING', columns: [
  { role: 'time', required: true }, { role: 'ref', required: true }, { role: 'y', required: true },
] };
const demo = (name: string) => readFileSync(resolve('public/demo', name), 'utf8');

describe('analyzeUpload', () => {
  it('tệp STEP sạch: có bản xem trước và bản lưu giống nhau, JSON thuần', () => {
    const { preview, stored } = analyzeUpload(demo('step_ok_comma.csv'), step);
    expect(preview.ok).toBe(true);
    expect(stored?.metrics.step?.overshootPct).toBeGreaterThan(0);
    expect(preview.preview?.metrics.overshootPct).toBe(stored?.metrics.step?.overshootPct);
    expect(preview.header).toEqual(expect.arrayContaining(['time']));
    expect(JSON.parse(JSON.stringify(stored))).toEqual(stored);
  });

  it('thiếu cột bắt buộc: không lưu gì, trả về báo cáo lỗi và tên cột để ghép lại', () => {
    const { preview, stored } = analyzeUpload(demo('missing_column.csv'), step);
    expect(stored).toBeNull();
    expect(preview.ok).toBe(false);
    expect(preview.report.issues.map((i) => i.code)).toContain('MISSING_COLUMN');
    expect(preview.header.length).toBeGreaterThan(0);
  });

  it('thời gian tính bằng ms: đổi sang giây khi người dùng xác nhận', () => {
    const asked = analyzeUpload(demo('time_in_ms.csv'), step);
    expect(asked.preview.report.issues.map((i) => i.code)).toContain('UNIT_MS_SUSPECTED');
    const confirmed = analyzeUpload(demo('time_in_ms.csv'), step, { timeScale: 0.001 });
    expect(confirmed.preview.ok).toBe(true);
    expect(confirmed.preview.report.issues.map((i) => i.code)).not.toContain('UNIT_MS_SUSPECTED');
    expect(confirmed.stored?.params.timeScale).toBe(0.001);
    const t = confirmed.stored!.series.t;
    expect(t[t.length - 1]).toBeLessThan(100);
  });

  it('bài TRACKING: tính RMSE và lưu tên tệp nếu có', () => {
    const { stored } = analyzeUpload(demo('tracking_vi_excel.csv'), tracking, { fileName: 'lan1.csv' });
    expect(stored?.metrics.tracking?.rmse).toBeGreaterThan(0);
    expect(stored?.params.fileName).toBe('lan1.csv');
  });

  it('không ném lỗi với dữ liệu rác', () => {
    for (const text of ['', '\u0000\u0001', 'a,b\n1', 'time,y,ref\n' + 'x,y,z\n'.repeat(30)]) {
      expect(() => analyzeUpload(text, step)).not.toThrow();
      expect(analyzeUpload(text, step).preview.ok).toBe(false);
    }
  });
});
