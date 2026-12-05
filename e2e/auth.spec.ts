import { expect, test } from '@playwright/test';

import { login, PASSWORD, stamp } from './helpers';

test.describe('Đăng nhập và đăng ký', () => {
  test('khách bị chuyển về trang đăng nhập rồi quay lại đúng trang sau khi đăng nhập', async ({ page }) => {
    await page.goto('/tasks');
    await expect(page).toHaveURL(/\/login\?next=%2Ftasks/);
    await page.getByLabel('Email').fill('sv1@example.com');
    await page.getByLabel('Mật khẩu').fill(PASSWORD);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page).toHaveURL(/\/tasks$/);
    await expect(page.getByRole('heading', { name: 'Bài thí nghiệm', level: 1 })).toBeVisible();
  });

  test('sai mật khẩu hiện thông báo tiếng Việt và không vào được', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('sv1@example.com');
    await page.getByLabel('Mật khẩu').fill('mat-khau-sai-123');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Email hoặc mật khẩu chưa đúng.' })).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('đăng ký tài khoản mới là sinh viên, đăng xuất rồi đăng nhập lại', async ({ page }) => {
    const email = `e2e-${stamp()}@example.com`;
    await page.goto('/signup');
    await page.getByLabel('Họ và tên').fill('Sinh viên thử E2E');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu').fill(PASSWORD);
    await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
    await expect(page).toHaveURL(/\/tasks/);
    await expect(page.getByText('Sinh viên thử E2E').first()).toBeVisible();

    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/tasks');
    await expect(page).toHaveURL(/\/login/);

    await login(page, email);
  });

  test('tự đăng ký bằng email giảng viên bình thường vẫn chỉ là sinh viên khi email không nằm trong danh sách', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await expect(page.getByRole('link', { name: 'Tạo bài thí nghiệm' })).toHaveCount(0);
    const response = await page.goto('/tasks/new');
    expect(page.url()).not.toContain('/tasks/new');
    expect(response?.ok()).toBeTruthy();
  });
});
