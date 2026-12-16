import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import App from './App.jsx';

async function addTask(user, name) {
  await user.type(screen.getByRole('textbox', { name: 'Tên công việc' }), name);
  await user.click(screen.getByRole('button', { name: 'Thêm' }));
}

test('thêm một công việc và hiện “Còn 1 việc”', async () => {
  const user = userEvent.setup();
  render(<App />);

  await addTask(user, '  Mua sữa  ');

  expect(screen.getByRole('checkbox', { name: 'Mua sữa', exact: true })).not.toBeChecked();
  expect(screen.getByRole('status')).toHaveTextContent(/^Còn 1 việc$/);
  expect(screen.getByRole('textbox', { name: 'Tên công việc' })).toHaveValue('');
});

test.each([
  {
    description: 'chỉ nhập khoảng trắng',
    name: '   ',
    message: 'Vui lòng nhập tên công việc.',
  },
  {
    description: 'nhập 101 ký tự',
    name: 'ắ'.repeat(101),
    message: 'Tên công việc không được vượt quá 100 ký tự.',
  },
])('hiện lỗi và giữ nguyên nội dung khi $description', async ({ name, message }) => {
  const user = userEvent.setup();
  render(<App />);

  await addTask(user, name);

  const field = screen.getByRole('textbox', { name: 'Tên công việc' });
  expect(field).toHaveValue(name);
  expect(field).toBeInvalid();
  expect(field).toHaveAccessibleDescription(message);
  expect(screen.getByRole('alert')).toHaveTextContent(message);
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(/^Còn 0 việc$/);
});

test('xóa đúng công việc được chọn và cập nhật số việc còn lại', async () => {
  const user = userEvent.setup();
  render(<App />);
  await addTask(user, 'Mua sữa');
  await addTask(user, 'Đọc sách');

  const row = screen.getByRole('checkbox', { name: 'Đọc sách', exact: true }).closest('li');
  await user.click(within(row).getByRole('button', { name: 'Xóa', exact: true }));

  expect(screen.queryByRole('checkbox', { name: 'Đọc sách', exact: true })).not.toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: 'Mua sữa', exact: true })).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(/^Còn 1 việc$/);
});
