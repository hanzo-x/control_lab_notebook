import { expect, test, type Page } from '@playwright/test';

const SECTIONS = [
  'Một Run là gì?', 'Cách hoạt động', 'Dùng để làm gì', 'Đồ thị dễ đọc ở mọi nơi', 'Dành cho ai', 'Công bằng và riêng tư',
  'Bắt đầu với Run đầu tiên của bạn',
];

async function brokenImages(page: Page): Promise<number> {
  const images = page.locator('main img');
  const count = await images.count();
  for (let i = 0; i < count; i++) await images.nth(i).scrollIntoViewIfNeeded();
  await expect
    .poll(() => page.$$eval('main img', (list) => list.filter((img) => !(img as HTMLImageElement).complete || (img as HTMLImageElement).naturalWidth === 0).length))
    .toBe(0);
  return count;
}

test.describe('Trang chủ (chưa đăng nhập)', () => {
  test('có đủ các phần, hai nút chính và mọi ảnh minh họa đều tải được', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Sổ thí nghiệm điều khiển', level: 1 })).toBeVisible();
    for (const name of SECTIONS) await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Tạo tài khoản' })).toBeVisible();
    await expect(main.getByRole('link', { name: 'Đăng nhập' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 3 })).toContainText(['Tải CSV', 'Kiểm tra dữ liệu', 'Tính chỉ số', 'So sánh']);
    expect(await brokenImages(page)).toBeGreaterThanOrEqual(14);
  });

  test('chế độ tối: ảnh vẫn tải được và giao diện đã chuyển sang tối', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('cln-theme', 'dark'));
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(page.getByRole('heading', { name: 'Sổ thí nghiệm điều khiển', level: 1 })).toBeVisible();
    expect(await brokenImages(page)).toBeGreaterThanOrEqual(10);
  });

  test('điện thoại hẹp (360 px): không bị tràn ngang', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Sổ thí nghiệm điều khiển', level: 1 })).toBeVisible();
    await brokenImages(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
