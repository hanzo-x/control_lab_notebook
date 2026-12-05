import { expect, test } from '@playwright/test';

import { login, openTask, TRACKING_TASK } from './helpers';

test.describe('Số liệu lớp demo khớp bảng tính tay (docs/demo-class.md)', () => {
  test('nhóm của sinh viên 1 (G1) và nhóm bám chậm (G5) có đúng RMSE và điểm lệch', async ({ page }) => {
    await login(page, 'sv1@example.com');
    await openTask(page, TRACKING_TASK);

    const own = page.getByRole('row', { name: /Cánh tay 6 bậc/ }).first();
    await expect(own).toContainText('0,09222');
    await expect(own).toContainText('0,93');

    const flagged = page.getByRole('row').filter({ hasText: 'Nghi ngờ' }).first();
    await expect(flagged).toContainText('0,20029');
    await expect(flagged).toContainText('22,18');
  });

  test('đúng một nhóm bị gắn cờ trong tám nhóm', async ({ page }) => {
    await login(page, 'giangvien@example.com');
    await openTask(page, TRACKING_TASK);
    const groupTable = page.getByRole('table').first();
    await expect(groupTable.getByRole('row').filter({ hasText: 'Lệch xa so với trung vị' })).toHaveCount(1);
    await expect(groupTable.getByRole('row').filter({ hasText: 'Tay máy SCARA' })).toContainText('Nghi ngờ');
  });
});
