import { expect, test } from '@playwright/test';

import { login, openTask, TRACKING_TASK } from './helpers';

test.describe('So sánh Run (dựa trên dữ liệu mẫu)', () => {
  test('chọn hai Run rồi xem đồ thị chồng, bảng chỉ số và bảng số liệu thay thế', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, TRACKING_TASK);

    await page.getByRole('checkbox', { name: 'Chọn Lần đo 1 để so sánh' }).check();
    await page.getByRole('checkbox', { name: /^Chọn Nhóm A · Run 1 để so sánh$/ }).check();
    await page.getByRole('link', { name: 'So sánh Run' }).click();

    await expect(page).toHaveURL(/\/compare/);
    await expect(page.getByRole('heading', { name: 'So sánh', level: 1 })).toBeVisible();
    await expect(page.locator('main')).not.toContainText('Robot Delta');

    await page.getByRole('button', { name: 'Bảng số liệu' }).click();
    await expect(page.getByRole('table').first()).toBeVisible();
  });

  test('chỉ chọn một Run thì nút So sánh bị khóa và có hướng dẫn chọn thêm', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, TRACKING_TASK);
    const compare = page.getByRole('link', { name: 'So sánh Run' });
    await expect(page.getByText('Chọn từ 2 đến 4 Run cùng bài để so sánh.').first()).toBeVisible();
    await expect(compare).toHaveAttribute('aria-disabled', 'true');

    await page.getByRole('checkbox', { name: 'Chọn Lần đo 1 để so sánh' }).check();
    await expect(page.getByText('Chọn thêm ít nhất một Run nữa.')).toBeVisible();
    await expect(compare).toHaveAttribute('aria-disabled', 'true');

    await page.getByRole('checkbox', { name: 'Chọn Lần đo 2 để so sánh' }).check();
    await expect(page.getByText('Đã chọn 2 Run.')).toBeVisible();
    await expect(compare).toHaveAttribute('aria-disabled', 'false');
  });
});
