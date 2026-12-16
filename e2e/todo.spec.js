import { expect, test } from '@playwright/test';

async function addTask(page, name) {
  await page.getByLabel('Tên công việc', { exact: true }).fill(name);
  await page.getByRole('button', { name: 'Thêm', exact: true }).click();
}

test('thêm, hoàn thành và lọc công việc theo trạng thái', async ({ page }) => {
  await page.goto('/');
  await addTask(page, 'Dọn dẹp nhà');
  await addTask(page, 'Mua sữa');

  const housework = page.getByRole('checkbox', { name: 'Dọn dẹp nhà', exact: true });
  const shopping = page.getByRole('checkbox', { name: 'Mua sữa', exact: true });
  const remaining = page.getByRole('status');
  await expect(housework).not.toBeChecked();
  await expect(shopping).not.toBeChecked();
  await expect(remaining).toHaveText('Còn 2 việc');

  await housework.check();
  await expect(housework).toBeChecked();
  await expect(remaining).toHaveText('Còn 1 việc');

  await page.getByRole('button', { name: 'Đã xong', exact: true }).click();
  await expect(housework).toBeChecked();
  await expect(shopping).toHaveCount(0);
  await expect(remaining).toHaveText('Còn 1 việc');

  await page.getByRole('button', { name: 'Chưa xong', exact: true }).click();
  await expect(shopping).toBeVisible();
  await expect(housework).toHaveCount(0);

  await page.getByRole('button', { name: 'Tất cả', exact: true }).click();
  await expect(housework).toBeChecked();
  await expect(shopping).toBeVisible();
});

test('tải lại trang vẫn giữ công việc đã xong và chưa xong', async ({ page }) => {
  await page.goto('/');
  await addTask(page, 'Gọi điện cho mẹ');
  await addTask(page, 'Đọc sách');

  const call = page.getByRole('checkbox', { name: 'Gọi điện cho mẹ', exact: true });
  const reading = page.getByRole('checkbox', { name: 'Đọc sách', exact: true });
  await call.check();

  await expect.poll(() => page.evaluate(() => {
    const tasks = JSON.parse(localStorage.getItem('todos') ?? '[]');
    return tasks.map(({ name, completed }) => ({ name, completed }));
  })).toEqual([
    { name: 'Gọi điện cho mẹ', completed: true },
    { name: 'Đọc sách', completed: false },
  ]);

  await page.reload();

  await expect(call).toBeChecked();
  await expect(reading).toBeVisible();
  await expect(reading).not.toBeChecked();
  await expect(page.getByRole('status')).toHaveText('Còn 1 việc');
});

test('tìm không dấu, hoàn thành việc trong kết quả và xóa từ khóa khi đang lọc', async ({ page }) => {
  await page.goto('/');
  await addTask(page, 'Đón con');
  await addTask(page, 'Mua sữa');
  const search = page.getByRole('searchbox', { name: 'Tìm kiếm', exact: true });
  const pickup = page.getByRole('checkbox', { name: 'Đón con', exact: true });
  const shopping = page.getByRole('checkbox', { name: 'Mua sữa', exact: true });

  await search.fill('DON');
  await expect(pickup).toBeVisible();
  await expect(shopping).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('Còn 2 việc');

  await pickup.check();
  await page.getByRole('button', { name: 'Đã xong', exact: true }).click();
  await expect(pickup).toBeChecked();
  await expect(page.getByRole('status')).toHaveText('Còn 1 việc');

  await page.getByRole('button', { name: 'Chưa xong', exact: true }).click();
  await expect(page.getByText('Không tìm thấy công việc phù hợp', { exact: true })).toBeVisible();
  await expect(page.getByRole('checkbox')).toHaveCount(0);

  await search.clear();
  await expect(shopping).toBeVisible();
  await expect(pickup).toHaveCount(0);
  await page.getByRole('button', { name: 'Tất cả', exact: true }).click();
  await expect(pickup).toBeChecked();
  await expect(shopping).not.toBeChecked();
});

test('hoàn tác xóa khi đang lọc và giữ đúng dữ liệu sau khi tải lại', async ({ page }) => {
  await page.goto('/');
  await addTask(page, 'Mua sữa');
  await addTask(page, 'Đọc sách');
  await addTask(page, 'Đọc báo');
  const reading = page.getByRole('checkbox', { name: 'Đọc sách', exact: true });
  await reading.check();
  const readTasks = () => page.evaluate(() => JSON.parse(localStorage.getItem('todos')));
  await expect.poll(readTasks).toMatchObject([
    { name: 'Mua sữa', completed: false },
    { name: 'Đọc sách', completed: true },
    { name: 'Đọc báo', completed: false },
  ]);
  const original = await readTasks();

  await page.getByLabel('Tìm kiếm', { exact: true }).fill('doc');
  await page.getByRole('button', { name: 'Đã xong', exact: true }).click();
  await page.getByRole('button', { name: 'Xóa', exact: true }).click();
  await expect(page.getByText('Đã xóa công việc', { exact: true })).toBeVisible();
  await expect(reading).toHaveCount(0);
  await expect.poll(readTasks).toEqual([original[0], original[2]]);

  const undo = page.getByRole('button', { name: 'Hoàn tác', exact: true });
  await undo.click();
  await expect(undo).toHaveCount(0);
  await expect(reading).toBeChecked();
  await expect.poll(readTasks).toEqual(original);

  await page.reload();
  await expect(page.getByRole('checkbox')).toHaveCount(3);
  await expect(page.getByRole('checkbox').nth(1)).toHaveAccessibleName('Đọc sách');
  await expect(reading).toBeChecked();
  await expect(page.getByRole('status')).toHaveText('Còn 2 việc');
});
