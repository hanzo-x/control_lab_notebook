import { expect, test } from '@playwright/test';

import { login, stamp } from './helpers';

test.describe('Giảng viên tạo và xóa bài', () => {
  test('tạo bài STEP, thấy bài trong danh sách rồi xóa', async ({ page }) => {
    const title = `Bài E2E ${stamp()}`;
    await login(page, 'giangvien@example.com');
    await page.getByRole('link', { name: 'Tạo bài thí nghiệm' }).first().click();
    await expect(page).toHaveURL(/\/tasks\/new/);

    await page.getByLabel('Tên bài').fill(title);
    await page.getByLabel('Mô tả (không bắt buộc)').fill('Bài tạo tự động khi kiểm thử.');
    await page.getByRole('button', { name: 'Tạo bài thí nghiệm' }).click();

    await expect(page).toHaveURL(/\/tasks\/[^/]+$/);
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
    await expect(page.getByText('Cột bắt buộc:')).toBeVisible();

    await page.getByRole('button', { name: 'Xóa bài' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xóa', exact: true }).click();
    await expect(page).toHaveURL(/\/tasks$/);
    await expect(page.getByRole('link', { name: title })).toHaveCount(0);
  });

  test('sinh viên không vào được trang tạo bài', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await page.goto('/tasks/new');
    await expect(page).not.toHaveURL(/\/tasks\/new/);
  });
});
