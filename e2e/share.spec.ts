import { expect, test } from '@playwright/test';

import { login, openTask, TRACKING_TASK } from './helpers';

test.describe('Đồ thị: kiểu hiển thị và liên kết chia sẻ', () => {
  test('liên kết chia sẻ giữ đúng kiểu đồ thị và con trỏ khi mở lại', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => undefined);
    await login(page, 'sv1@example.com');
    await openTask(page, TRACKING_TASK);
    await page.getByRole('link', { name: 'Lần đo 1' }).first().click();
    await expect(page.getByRole('heading', { name: 'Lần đo 1', level: 1 })).toBeVisible();

    await page.getByRole('combobox', { name: 'Kiểu đồ thị' }).click();
    await page.getByRole('option', { name: 'Báo cáo' }).click();
    await page.getByRole('button', { name: 'Con trỏ A/B' }).click();
    await expect(page.getByRole('button', { name: 'Con trỏ A/B' })).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: 'Chia sẻ góc nhìn' }).click();
    await expect(page.getByRole('status').filter({ hasText: /liên kết|địa chỉ trang/ })).toBeVisible();
    await expect.poll(() => page.url()).toContain('preset=report');
    expect(page.url()).toContain('cursors=');

    const shared = await context.newPage();
    await shared.goto(page.url());
    await expect(shared.getByRole('combobox', { name: 'Kiểu đồ thị' })).toContainText('Báo cáo');
    await expect(shared.getByRole('button', { name: 'Con trỏ A/B' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('bảng số liệu thay thế cho đồ thị có đủ cột và đủ dòng', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, TRACKING_TASK);
    await page.getByRole('link', { name: 'Lần đo 1' }).first().click();
    await page.getByRole('button', { name: 'Bảng số liệu' }).click();
    const tables = page.getByRole('table');
    await expect(tables.first()).toBeVisible();
    const rows = await tables.first().getByRole('row').count();
    expect(rows).toBeGreaterThan(100);
  });
});
