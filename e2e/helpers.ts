import { expect, type Page } from '@playwright/test';

export const PASSWORD = process.env.SEED_PASSWORD ?? 'Demo@12345';

export const TRACKING_TASK = 'Bám quỹ đạo sin khớp 1 (lớp demo)';
export const STEP_TASK = 'Đáp ứng bước 1 rad (STEP)';

const savedCookies = new Map<string, Awaited<ReturnType<ReturnType<Page['context']>['cookies']>>>();

export async function login(page: Page, email: string, password = PASSWORD) {
  const saved = savedCookies.get(email);
  if (saved) {
    await page.context().addCookies(saved);
    await page.goto('/tasks');
    await expect(page).toHaveURL(/\/tasks/);
    return;
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu').fill(password);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    const outcome = await Promise.race([
      page.waitForURL(/\/tasks/, { timeout: 15_000 }).then(() => 'ok' as const),
      page.getByRole('alert').filter({ hasText: 'quá nhiều lần' }).waitFor({ timeout: 15_000 }).then(() => 'limited' as const),
    ]).catch(() => 'timeout' as const);
    if (outcome === 'ok') {
      savedCookies.set(email, await page.context().cookies());
      return;
    }
    if (outcome === 'limited') await page.waitForTimeout(11_000);
  }
  await expect(page).toHaveURL(/\/tasks/);
}

export async function openTask(page: Page, title: string) {
  await page.goto('/tasks');
  await page.getByRole('link', { name: title }).click();
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
}

export const stamp = () => Date.now().toString(36);
