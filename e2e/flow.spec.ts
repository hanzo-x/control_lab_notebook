import path from 'node:path';

import { expect, test, type Page } from '@playwright/test';

import { login, openTask, stamp, STEP_TASK } from './helpers';

const demo = (name: string) => path.join(process.cwd(), 'public', 'demo', name);

async function uploadAndConfirm(page: Page, file: string) {
  await page.locator('input[type="file"]').setInputFiles(demo(file));
  await expect(page.getByText(`Đã tải tệp CSV: ${file}`)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chất lượng dữ liệu' })).toBeVisible();
  await page.getByRole('button', { name: 'Xác nhận cột' }).click();
}

test.describe.serial('Luồng đầy đủ: nhóm → nộp Run → giảng viên duyệt → sinh viên xóa', () => {
  const id = stamp();
  const groupName = `Nhóm E2E ${id}`;
  const runLabel = `Run E2E ${id}`;
  let runUrl = '';

  test('sinh viên chưa có nhóm tạo nhóm và nhận mã mời', async ({ page }) => {
    await login(page, 'sv9@example.com');
    await page.goto('/groups');
    await page.getByLabel('Tên nhóm').fill(groupName);
    await page.getByRole('button', { name: 'Tạo nhóm' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Đã tạo nhóm. Mã mời của nhóm là' })).toBeVisible();
    await expect(page.getByRole('heading', { name: groupName })).toBeVisible();
  });

  test('mã mời sai báo lỗi tiếng Việt, mã đúng thì vào được nhóm', async ({ page }) => {
    await login(page, 'sv9@example.com');
    await page.goto('/groups');
    await page.getByLabel('Mã mời').fill('KHONGCOMA');
    await page.getByRole('button', { name: 'Vào nhóm' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Mã nhóm không đúng' })).toBeVisible();

    await page.getByLabel('Mã mời').fill('demog8');
    await page.getByRole('button', { name: 'Vào nhóm' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Đã vào nhóm Bàn xoay hai trục.' })).toBeVisible();
  });

  test('nộp CSV sạch: kiểm tra, xác nhận cột, xem trước rồi nộp', async ({ page }) => {
    await login(page, 'sv9@example.com');
    await openTask(page, STEP_TASK);
    await page.getByRole('link', { name: 'Nộp Run' }).click();
    await expect(page.getByRole('heading', { name: 'Nộp Run', level: 1 })).toBeVisible();

    await page.getByLabel('Nộp cho nhóm').selectOption({ label: groupName });
    await uploadAndConfirm(page, 'step_ok_comma.csv');

    await expect(page.getByRole('heading', { name: 'Xem trước và nộp' })).toBeVisible();
    await expect(page.getByText('Vọt lố').first()).toBeVisible();
    await page.getByLabel('Tên Run').fill(runLabel);
    await page.getByLabel('Thẻ (không bắt buộc)').fill('E2E, Simulink');
    await page.getByRole('button', { name: 'Nộp Run', exact: true }).click();

    await expect(page).toHaveURL(/\/runs\//);
    await expect(page.getByRole('heading', { name: runLabel, level: 1 })).toBeVisible();
    await expect(page.getByText('Chờ duyệt').first()).toBeVisible();
    await expect(page.getByText('e2e').first()).toBeVisible();
    runUrl = new URL(page.url()).pathname;
  });

  test('giảng viên đánh dấu Nghi ngờ rồi duyệt Run', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
    const page = await context.newPage();
    await login(page, 'giangvien@example.com');
    await page.goto(runUrl);
    await expect(page.getByRole('heading', { name: runLabel, level: 1 })).toBeVisible();

    await page.getByLabel(/Ghi chú của giảng viên/).fill('Em kiểm tra lại đơn vị trước khi nộp.');
    await page.getByRole('button', { name: 'Đánh dấu Nghi ngờ' }).click();
    await expect(page.getByRole('button', { name: 'Đánh dấu Nghi ngờ' })).toBeDisabled();
    await expect(page.getByText('Em kiểm tra lại đơn vị trước khi nộp.').first()).toBeVisible();

    await page.getByRole('button', { name: 'Duyệt Run' }).click();
    await expect(page.getByRole('button', { name: 'Duyệt Run' })).toBeDisabled();
    await page.reload();
    await expect(page.getByText('Đã duyệt').first()).toBeVisible();
    await context.close();
  });

  test('sinh viên thấy Run đã duyệt, không có nút duyệt; rồi tự xóa Run của mình', async ({ page }) => {
    await login(page, 'sv9@example.com');
    await page.goto(runUrl);
    await expect(page.getByText('Đã duyệt').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Duyệt Run' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Xóa Run' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xóa', exact: true }).click();
    await expect(page).toHaveURL(/\/tasks\/[^/]+$/);
    await expect(page.getByRole('link', { name: runLabel })).toHaveCount(0);

    const gone = await page.goto(runUrl);
    expect(gone?.status()).toBe(404);
  });
});

test.describe('Tệp CSV có vấn đề', () => {
  test('thiếu cột bắt buộc: báo lỗi rõ ràng và không cho nộp', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, STEP_TASK);
    await page.getByRole('link', { name: 'Nộp Run' }).click();
    await page.locator('input[type="file"]').setInputFiles(demo('missing_column.csv'));
    await expect(page.getByRole('heading', { name: 'Chất lượng dữ liệu' })).toBeVisible();
    await expect(page.getByText('Dữ liệu cần được sửa')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nộp Run', exact: true })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Xem trước và nộp' })).toHaveCount(0);
  });

  test('thời gian tính bằng mili giây: hỏi lại đơn vị rồi quy đổi về giây', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, STEP_TASK);
    await page.getByRole('link', { name: 'Nộp Run' }).click();
    await page.locator('input[type="file"]').setInputFiles(demo('time_in_ms.csv'));
    await expect(page.getByRole('heading', { name: 'Chất lượng dữ liệu' })).toBeVisible();
    await page.getByRole('button', { name: 'Xác nhận cột' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Thời gian tính bằng mili giây?')).toBeVisible();
    await dialog.getByRole('button', { name: 'Mili giây (ms)' }).click();
    await expect(page.getByRole('heading', { name: 'Xem trước và nộp' })).toBeVisible();
    await expect(page.getByText('Thời gian xác lập').first()).toBeVisible();
  });
});
