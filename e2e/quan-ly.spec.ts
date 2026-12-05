import path from 'node:path';

import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';

import { login, openTask, PASSWORD, stamp, STEP_TASK } from './helpers';

const demo = (name: string) => path.join(process.cwd(), 'public', 'demo', name);

async function expectImageLoaded(image: Locator) {
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)).toBe(true);
}

test.describe.serial('Sinh viên sửa và xóa những gì mình tạo', () => {
  const id = stamp();
  const email = `sua-${id}@example.com`;
  const groupName = `Nhóm sửa ${id}`;
  const renamed = `Nhóm đã đổi ${id}`;
  const runLabel = `Run sửa ${id}`;
  const newLabel = `Run đã đổi ${id}`;
  const newPassword = 'MatKhauMoi@123';
  let runUrl = '';
  let context: BrowserContext;
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({
      locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', permissions: ['clipboard-read', 'clipboard-write'],
    });
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('đăng ký, tạo nhóm, sao chép mã mời rồi đổi tên nhóm', async () => {
    await page.goto('/signup');
    await page.getByLabel('Họ và tên').fill('Sinh viên Sửa E2E');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu').fill(PASSWORD);
    await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
    await expect(page).toHaveURL(/\/tasks/);

    await page.goto('/groups');
    await page.getByLabel('Tên nhóm').fill(groupName);
    await page.getByRole('button', { name: 'Tạo nhóm' }).click();
    await expect(page.getByRole('heading', { name: groupName })).toBeVisible();

    const card = page.getByRole('listitem').filter({ hasText: groupName });
    await card.getByRole('button', { name: 'Sao chép mã' }).click();
    await expect(card.getByRole('button', { name: 'Đã sao chép' })).toBeVisible();
    const shown = (await card.locator('code').innerText()).trim();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shown);

    await card.getByRole('button', { name: 'Đổi tên' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Tên nhóm').fill(renamed);
    await dialog.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByRole('heading', { name: renamed })).toBeVisible();
    await expect(page.getByRole('heading', { name: groupName, exact: true })).toHaveCount(0);
  });

  test('nộp Run STEP: biểu ngữ báo tệp đọc được, rồi sửa nhãn và thẻ (thẻ trùng chỉ còn một)', async () => {
    await openTask(page, STEP_TASK);
    await page.getByRole('link', { name: 'Nộp Run' }).click();
    await page.locator('input[type="file"]').setInputFiles(demo('step_ok_comma.csv'));
    await expect(page.getByText('Đã tải tệp CSV: step_ok_comma.csv')).toBeVisible();
    await expect(page.getByText('Tệp đọc được. Hãy kiểm tra cách ghép cột rồi tiếp tục.')).toBeVisible();
    await expectImageLoaded(page.locator('img[src*="upload-thanh-cong"]'));
    await page.getByRole('button', { name: 'Xác nhận cột' }).click();
    await page.getByLabel('Tên Run').fill(runLabel);
    await page.getByRole('button', { name: 'Nộp Run', exact: true }).click();
    await expect(page).toHaveURL(/\/runs\//);
    runUrl = new URL(page.url()).pathname;

    await page.getByRole('button', { name: 'Sửa nhãn và thẻ' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Tên Run').fill(newLabel);
    await dialog.getByLabel('Thẻ (không bắt buộc)').fill('kp-2, Simulink, kp-2');
    await dialog.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByRole('heading', { name: newLabel, level: 1 })).toBeVisible();
    await expect(page.getByText('kp-2', { exact: true })).toHaveCount(1);
    await expect(page.getByText('simulink', { exact: true })).toHaveCount(1);
  });

  test('Run STEP có phần mô hình bậc hai với bảng thông số, Bode và bản đồ cực–zero', async () => {
    await page.goto(runUrl);
    await expect(page.getByRole('heading', { name: 'Mô hình bậc hai ước lượng', level: 2 })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Hệ số tắt dần ζ' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Sai lệch giữa mô hình và dữ liệu' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Dữ liệu đo so với mô hình' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Đồ thị Bode' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Bản đồ cực và zero' })).toBeVisible();
  });

  test('chỉ số STEP đọc được trên giao diện: đỉnh 1,1 rad với đích 1 rad cho vọt lố 10%', async () => {
    const rows = ['time,ref,y'];
    for (let i = 0; i <= 50; i++) {
      const t = i / 10;
      const y = t <= 1 ? 1.1 * t : t <= 2 ? 1.1 - 0.1 * (t - 1) : 1;
      rows.push(`${t.toFixed(1)},1,${y.toFixed(4)}`);
    }
    await openTask(page, STEP_TASK);
    await page.getByRole('link', { name: 'Nộp Run' }).click();
    await page.locator('input[type="file"]').setInputFiles({ name: 'step_dinh_1_1.csv', mimeType: 'text/csv', buffer: Buffer.from(rows.join('\n')) });
    await expect(page.getByText('Tệp đọc được. Hãy kiểm tra cách ghép cột rồi tiếp tục.')).toBeVisible();
    await page.getByRole('button', { name: 'Xác nhận cột' }).click();
    await page.getByLabel('Tên Run').fill(`Đỉnh 1,1 ${id}`);
    await page.getByRole('button', { name: 'Nộp Run', exact: true }).click();
    await expect(page).toHaveURL(/\/runs\//);
    await expect(page.getByRole('row', { name: /Vọt lố/ }).first()).toContainText(/10,0\d?\s*%/);
  });

  test('đồ thị nằm xa dưới màn hình chỉ được vẽ khi cuộn tới gần', async () => {
    await page.goto(runUrl);
    const zeroMap = page.getByRole('img', { name: 'Phần ảo theo Phần thực' });
    await expect(zeroMap).toBeAttached();
    await expect(page.locator('.cln-scope__canvas canvas').first()).toBeAttached();
    await expect(zeroMap.locator('canvas')).toHaveCount(0);
    await zeroMap.scrollIntoViewIfNeeded();
    await expect(zeroMap.locator('canvas').first()).toBeAttached();
  });

  test('bình luận: trạng thái rỗng có ảnh, sinh viên xóa bình luận của mình', async () => {
    await page.goto(runUrl);
    await expect(page.getByRole('heading', { name: 'Chưa có bình luận' })).toBeVisible();
    await expectImageLoaded(page.locator('img[src*="empty-no-comments"]'));

    for (const text of ['Bình luận A', 'Bình luận B']) {
      await page.getByLabel('Viết bình luận').fill(text);
      await page.getByRole('button', { name: 'Gửi bình luận' }).click();
      await expect(page.getByText(text, { exact: true })).toBeVisible();
    }

    await page.getByRole('listitem').filter({ hasText: 'Bình luận A' }).getByRole('button', { name: 'Xóa bình luận' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xóa', exact: true }).click();
    await expect(page.getByText('Bình luận A', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Bình luận B', { exact: true })).toBeVisible();
  });

  test('giảng viên xóa được bình luận của sinh viên', async ({ browser }) => {
    const other = await browser.newContext({ locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
    const p = await other.newPage();
    await login(p, 'giangvien@example.com');
    await p.goto(runUrl);
    await p.getByRole('listitem').filter({ hasText: 'Bình luận B' }).getByRole('button', { name: 'Xóa bình luận' }).click();
    await p.getByRole('dialog').getByRole('button', { name: 'Xóa', exact: true }).click();
    await expect(p.getByText('Bình luận B', { exact: true })).toHaveCount(0);
    await expect(p.getByRole('heading', { name: 'Chưa có bình luận' })).toBeVisible();
    await expect(p.getByRole('button', { name: 'Sửa nhãn và thẻ' })).toHaveCount(0);
    await other.close();
  });

  test('trang báo cáo để in: có nút in, ẩn đầu trang khi in và tạo được PDF', async () => {
    await page.goto(runUrl);
    await page.getByRole('link', { name: 'Báo cáo để in' }).click();
    await expect(page).toHaveURL(/\/runs\/[^/]+\/report$/);
    await expect(page.getByRole('heading', { name: newLabel, level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Chỉ số', level: 2, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'In hoặc lưu PDF' })).toBeVisible();
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Phần ảo theo Phần thực' }).locator('canvas').first()).toBeAttached();

    const closedTables = page.locator('details:not([open])');
    expect(await closedTables.count()).toBeGreaterThan(0);
    await expect(closedTables.first()).toBeVisible();

    await page.emulateMedia({ media: 'print' });
    await expect(page.getByRole('banner')).toBeHidden();
    await expect(page.getByRole('button', { name: 'In hoặc lưu PDF' })).toBeHidden();
    for (const table of await closedTables.all()) await expect(table).toBeHidden();
    await expect(page.getByRole('heading', { name: newLabel, level: 1 })).toBeVisible();
    const pdf = await page.pdf({ format: 'A4' });
    expect(pdf.byteLength).toBeGreaterThan(10_000);
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    await page.emulateMedia({ media: 'screen' });
  });

  test('trang tài khoản: đổi tên hiển thị, báo lỗi mật khẩu sai, rồi đổi mật khẩu thành công', async ({ browser }) => {
    await page.goto('/account');
    await expect(page.getByRole('heading', { name: 'Tài khoản của bạn', level: 1 })).toBeVisible();

    await page.getByLabel('Họ và tên').fill('Tên mới E2E');
    await page.getByRole('button', { name: 'Lưu tên' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Đã lưu tên mới.' })).toBeVisible();
    await expect(page.getByRole('banner').getByText('Tên mới E2E')).toBeVisible();

    await page.getByLabel('Mật khẩu hiện tại').fill('SaiMatKhau123');
    await page.getByLabel('Mật khẩu mới', { exact: true }).fill(newPassword);
    await page.getByLabel('Nhập lại mật khẩu mới').fill('Khac@12345678');
    await page.getByRole('button', { name: 'Đổi mật khẩu' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Hai ô mật khẩu mới chưa giống nhau' })).toBeVisible();

    await page.getByLabel('Nhập lại mật khẩu mới').fill(newPassword);
    await page.getByRole('button', { name: 'Đổi mật khẩu' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Mật khẩu hiện tại chưa đúng.' })).toBeVisible();

    await page.getByLabel('Mật khẩu hiện tại').fill(PASSWORD);
    await page.getByRole('button', { name: 'Đổi mật khẩu' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Đã đổi mật khẩu.' })).toBeVisible();

    const fresh = await browser.newContext({ locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
    const p = await fresh.newPage();
    await login(p, email, newPassword);
    await expect(p.getByRole('banner').getByText('Tên mới E2E')).toBeVisible();
    await fresh.close();
  });

  test('rời nhóm: nhóm biến khỏi danh sách và hiện trạng thái chưa có nhóm', async () => {
    await page.goto('/groups');
    const card = page.getByRole('listitem').filter({ hasText: renamed });
    await card.getByRole('button', { name: 'Rời nhóm' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Rời nhóm', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Bạn chưa thuộc nhóm nào' })).toBeVisible();
    await expect(page.getByRole('heading', { name: renamed })).toHaveCount(0);
  });
});
