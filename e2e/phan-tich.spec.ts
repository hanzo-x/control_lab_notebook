import path from 'node:path';

import { expect, test, type Locator, type Page } from '@playwright/test';

import { login, openTask, stamp, STEP_TASK, TRACKING_TASK } from './helpers';

const demo = (name: string) => path.join(process.cwd(), 'public', 'demo', name);

async function expectImageLoaded(image: Locator) {
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)).toBe(true);
}

async function brokenImages(page: Page): Promise<number> {
  const images = page.locator('main img');
  const count = await images.count();
  for (let i = 0; i < count; i++) await images.nth(i).scrollIntoViewIfNeeded();
  await expect
    .poll(() => page.$$eval('main img', (list) => list.filter((img) => !(img as HTMLImageElement).complete || (img as HTMLImageElement).naturalWidth === 0).length))
    .toBe(0);
  return count;
}

test.describe('Phân tích nâng cao trên số liệu lớp demo', () => {
  test('trang bài có biểu đồ cả lớp; bảng thay thế mở được Run', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, STEP_TASK);
    await expect(page.getByRole('heading', { name: 'Toàn lớp trên một đồ thị', level: 2 })).toBeVisible();
    await page.getByText('Xem bảng dữ liệu', { exact: true }).click();
    await page.getByRole('button', { name: /^Chọn Run / }).first().click();
    await expect(page).toHaveURL(/\/runs\//);
  });

  test('Run STEP có mô hình bậc hai, Run TRACKING thì không', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, STEP_TASK);
    await page.locator('a[href^="/runs/"]').first().click();
    await expect(page.getByRole('heading', { name: 'Mô hình bậc hai ước lượng', level: 2 })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Hệ số tắt dần ζ' })).toBeVisible();

    await openTask(page, TRACKING_TASK);
    await page.locator('a[href^="/runs/"]').first().click();
    await expect(page.getByRole('heading', { name: 'Mô hình bậc hai ước lượng' })).toHaveCount(0);
  });

  test('trang so sánh khi chưa chọn Run: có ảnh và câu hướng dẫn', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, STEP_TASK);
    const taskPath = new URL(page.url()).pathname;
    await page.goto(`${taskPath}/compare`);
    await expect(page.getByRole('heading', { name: 'Chưa chọn đủ Run' })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Chọn từ 2 đến 4 Run cùng bài để so sánh.' })).toBeVisible();
    await expectImageLoaded(page.locator('img[src*="empty-compare"]'));
  });

  test('tệp thiếu cột: biểu ngữ báo tệp chưa dùng được kèm ảnh', async ({ page }) => {
    await login(page, 'sv2@example.com');
    await openTask(page, STEP_TASK);
    await page.getByRole('link', { name: 'Nộp Run' }).click();
    await page.locator('input[type="file"]').setInputFiles(demo('missing_column.csv'));
    await expect(page.getByText('Tệp chưa dùng được. Hãy sửa theo các lỗi bên dưới.')).toBeVisible();
    await expectImageLoaded(page.locator('img[src*="upload-loi-csv"]'));
  });
});

test.describe('Bảng việc và tìm bài', () => {
  test('giảng viên thấy khối "Cần xem xét" và mở được Run đầu danh sách', async ({ page }) => {
    await login(page, 'giangvien@example.com');
    const panel = page.getByRole('region', { name: 'Cần xem xét' });
    await expect(panel).toBeVisible();
    await expect(panel).toContainText(/\d+ Run đang chờ duyệt/);
    await expect(panel).toContainText(/\d+ Run đang bị đánh dấu Nghi ngờ/);
    const links = panel.getByRole('link');
    if (await links.count()) {
      await links.first().click();
      await expect(page).toHaveURL(/\/runs\//);
    }
  });

  test('sinh viên thấy "Run gần đây của bạn" sau khi nộp Run', async ({ page }) => {
    await login(page, 'sv1@example.com');
    const panel = page.getByRole('region', { name: 'Run gần đây của bạn' });
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('link').first()).toHaveAttribute('href', /\/runs\//);
  });

  test('ô tìm bài không cần gõ dấu, lọc theo chế độ và báo số bài đang hiện', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await page.getByLabel('Tìm bài').fill('bam quy dao');
    await expect(page.getByRole('link', { name: TRACKING_TASK })).toBeVisible();
    await expect(page.getByRole('link', { name: STEP_TASK })).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: /Hiện \d+ trên \d+ bài/ })).toBeVisible();

    await page.getByLabel('Tìm bài').fill('khong co bai nay');
    await expect(page.getByText('Không có bài nào khớp.')).toBeVisible();

    await page.getByLabel('Tìm bài').fill('');
    await page.getByLabel('Chế độ').selectOption('STEP');
    await expect(page.getByRole('link', { name: STEP_TASK })).toBeVisible();
    await expect(page.getByRole('link', { name: TRACKING_TASK })).toHaveCount(0);
  });

  test('giảng viên sửa tên và mô tả bài rồi xóa bài', async ({ page }) => {
    const title = `Bài sửa ${stamp()}`;
    await login(page, 'giangvien@example.com');
    await page.getByRole('link', { name: 'Tạo bài thí nghiệm' }).first().click();
    await page.getByLabel('Tên bài').fill(title);
    await page.getByRole('button', { name: 'Tạo bài thí nghiệm' }).click();
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();

    await page.getByRole('button', { name: 'Sửa bài' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Tên bài').fill(`${title} (đã sửa)`);
    await dialog.getByLabel('Mô tả (không bắt buộc)').fill('Mô tả mới sau khi sửa.');
    await dialog.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByRole('heading', { name: `${title} (đã sửa)`, level: 1 })).toBeVisible();
    await expect(page.getByText('Mô tả mới sau khi sửa.')).toBeVisible();

    await page.getByRole('button', { name: 'Xóa bài' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xóa', exact: true }).click();
    await expect(page).toHaveURL(/\/tasks$/);
  });

  test('sinh viên không có nút sửa bài', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, STEP_TASK);
    await expect(page.getByRole('button', { name: 'Sửa bài' })).toHaveCount(0);
  });
});

test.describe('Trang công khai', () => {
  test('trang Giới thiệu mở được khi chưa đăng nhập, đủ mục và mọi ảnh có chữ thay thế', async ({ page }) => {
    await page.goto('/gioi-thieu');
    await expect(page.getByRole('heading', { name: 'Giới thiệu và kỹ thuật', level: 1 })).toBeVisible();
    for (const name of ['Hệ thống gồm những phần nào', 'Ai được làm gì', 'Kiểm thử tự động', 'Triển khai', 'Hướng phát triển', 'Những điều cần biết khi dùng kết quả']) {
      await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
    }
    await expect(page.getByRole('table')).toContainText('Duyệt Run, đánh dấu Nghi ngờ');
    expect(await brokenImages(page)).toBe(5);
    await expect(page.locator('main img[alt=""]')).toHaveCount(0);
  });

  test('chân trang có liên kết tới trang Giới thiệu', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Giới thiệu và kỹ thuật' }).click();
    await expect(page).toHaveURL(/\/gioi-thieu$/);
  });

  test('robots.txt chặn trang riêng tư và sitemap liệt kê trang công khai', async ({ request }) => {
    const robots = await request.get('/robots.txt');
    expect(robots.ok()).toBe(true);
    const robotsText = await robots.text();
    expect(robotsText).toContain('Disallow: /api/');
    expect(robotsText).toContain('Disallow: /tasks');
    expect(robotsText).toContain('Sitemap:');
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.ok()).toBe(true);
    const sitemapText = await sitemap.text();
    expect(sitemapText).toContain('/gioi-thieu');
    expect(sitemapText).not.toContain('/tasks');
  });

  test('chưa đăng nhập vào /account thì được chuyển tới trang đăng nhập', async ({ page }) => {
    await page.goto('/account');
    await expect(page).toHaveURL(/\/login\?next=%2Faccount/);
  });

  test('trang đăng nhập có ảnh ở màn hình rộng và ẩn ảnh ở điện thoại; trang đăng ký không có ảnh', async ({ page }) => {
    await page.goto('/login');
    const image = page.locator('img[src*="dang-nhap"]');
    await expect(image).toBeVisible();
    await expectImageLoaded(image);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(image).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    await page.goto('/signup');
    await expect(page.locator('img[src*="dang-nhap"]')).toHaveCount(0);
  });
});
