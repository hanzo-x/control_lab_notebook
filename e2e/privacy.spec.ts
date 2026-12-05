import { expect, test } from '@playwright/test';

import { login, openTask, TRACKING_TASK } from './helpers';

const OTHER_GROUPS = ['Robot Delta', 'Xe tự cân bằng', 'Quadcopter', 'Tay máy SCARA', 'Băng tải thông minh', 'Xe dò line', 'Bàn xoay hai trục'];

test.describe('Ẩn danh và phân quyền (dựa trên dữ liệu mẫu)', () => {
  test('sinh viên chỉ thấy tên thật của nhóm mình, nhóm khác hiện "Nhóm A, B, C…"', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, TRACKING_TASK);
    const main = page.locator('main');
    await expect(main).toContainText('Cánh tay 6 bậc');
    await expect(main).toContainText('Nhóm A');
    for (const name of OTHER_GROUPS) await expect(main).not.toContainText(name);
    await expect(main).not.toContainText('Sinh viên 5 (demo)');
  });

  test('nhóm bám chậm bất thường bị gắn "Nghi ngờ" kèm ghi chú, sinh viên không thấy tên thật của nhóm đó', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, TRACKING_TASK);
    const main = page.locator('main');
    await expect(main.getByText('Nghi ngờ').first()).toBeVisible();
    await expect(main).toContainText('Lệch xa so với trung vị của lớp');
    await expect(main).not.toContainText('Tay máy SCARA');
  });

  test('trang Run của nhóm khác không lộ tên nhóm, người nộp, bình luận hay nút duyệt', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, TRACKING_TASK);
    await page.getByRole('link', { name: /^Nhóm A · Run 1$/ }).click();
    await expect(page.getByRole('heading', { name: 'Nhóm A · Run 1', level: 1 })).toBeVisible();
    const main = page.locator('main');
    await expect(main).not.toContainText('Robot Delta');
    await expect(main).not.toContainText('Sinh viên 2 (demo)');
    await expect(main.getByRole('button', { name: 'Duyệt Run' })).toHaveCount(0);
    await expect(main.getByRole('button', { name: 'Xóa Run' })).toHaveCount(0);
    await expect(main.getByRole('heading', { name: 'Bình luận' })).toHaveCount(0);
  });

  test('giảng viên thấy tên thật của mọi nhóm và có nút duyệt, nhưng không có nút nộp Run', async ({ page }) => {
    await login(page, 'giangvien@example.com');
    await openTask(page, TRACKING_TASK);
    const main = page.locator('main');
    for (const name of ['Cánh tay 6 bậc', ...OTHER_GROUPS]) await expect(main).toContainText(name);
    await expect(main.getByRole('link', { name: 'Nộp Run' })).toHaveCount(0);
    await expect(main.getByRole('button', { name: 'Xóa bài' })).toBeVisible();
  });

  test('xuất CSV: cần đăng nhập, và dữ liệu tải về đúng cột', async ({ page, playwright, baseURL }) => {
    const anonymous = await playwright.request.newContext({ baseURL });
    const denied = await anonymous.get('/api/runs/bat-ky-ma-nao/export');
    expect(denied.status()).toBe(401);
    await anonymous.dispose();

    await login(page, 'sv1@example.com');
    await openTask(page, TRACKING_TASK);
    const href = await page.getByRole('link', { name: 'Lần đo 1' }).first().getAttribute('href');
    expect(href).toMatch(/^\/runs\//);
    const runId = href!.split('/').pop()!;

    const ok = await page.request.get(`/api/runs/${runId}/export`);
    expect(ok.status()).toBe(200);
    expect(ok.headers()['content-type']).toContain('text/csv');
    const lines = (await ok.text()).trim().split('\r\n');
    expect(lines[0]).toBe('t,ref,y,e');
    expect(lines).toHaveLength(162);

    const excel = await page.request.get(`/api/runs/${runId}/export?format=excel`);
    const excelText = await excel.text();
    expect(excelText.charCodeAt(0)).toBe(0xfeff);
    expect(excelText.split('\r\n')[1]).toContain(';');

    const missing = await page.request.get('/api/runs/khong-ton-tai/export');
    expect(missing.status()).toBe(404);
  });
});
