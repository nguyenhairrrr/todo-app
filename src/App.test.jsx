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

test('bộ đếm cập nhật khi nhập và xóa, bỏ qua khoảng trắng ở hai đầu', async () => {
  const user = userEvent.setup();
  render(<App />);
  const field = screen.getByRole('textbox', { name: 'Tên công việc' });

  expect(screen.getByText('0/100')).toBeVisible();
  await user.type(field, '  Mua sữa  ');
  expect(screen.getByText('7/100')).toBeVisible();
  await user.clear(field);
  expect(screen.getByText('0/100')).toBeVisible();
});

test('cảnh báo ngay ở ký tự thứ 101 và hết cảnh báo khi xóa về 100 ký tự', async () => {
  const user = userEvent.setup();
  render(<App />);
  const field = screen.getByRole('textbox', { name: 'Tên công việc' });
  const name = 'a\u0306\u0301'.repeat(100);

  await user.click(field);
  await user.paste(name);
  expect(screen.getByText('100/100')).toBeVisible();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();

  await user.keyboard('x');
  expect(field).toHaveValue(name + 'x');
  expect(field).toBeInvalid();
  expect(screen.getByText('101/100')).toBeVisible();
  expect(screen.getByRole('alert')).toHaveTextContent('Tên công việc không được vượt quá 100 ký tự.');

  await user.keyboard('{Backspace}');
  expect(field).toBeValid();
  expect(screen.getByText('100/100')).toBeVisible();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('bộ đếm trở về 0/100 sau khi thêm công việc thành công', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.type(screen.getByRole('textbox', { name: 'Tên công việc' }), 'Đọc sách');
  expect(screen.getByText('8/100')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Thêm' }));

  expect(screen.getByRole('checkbox', { name: 'Đọc sách' })).toBeInTheDocument();
  expect(screen.getByText('0/100')).toBeVisible();
});

test('tìm ngay khi nhập không dấu và đếm việc trên toàn danh sách', async () => {
  const user = userEvent.setup();
  render(<App />);
  await addTask(user, 'Đọc sách');
  await addTask(user, 'Mua sữa');

  await user.type(screen.getByRole('searchbox', { name: 'Tìm kiếm' }), 'DOC SA');

  expect(screen.getByRole('checkbox', { name: 'Đọc sách' })).toBeVisible();
  expect(screen.queryByRole('checkbox', { name: 'Mua sữa' })).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(/^Còn 2 việc$/);
  expect(screen.getByText('0/100')).toBeVisible();
});

test('kết hợp tìm kiếm với trạng thái và giữ bộ lọc khi xóa từ khóa', async () => {
  const user = userEvent.setup();
  render(<App />);
  await addTask(user, 'Đọc sách');
  await addTask(user, 'Mua sách');
  await addTask(user, 'Mua sữa');
  await user.click(screen.getByRole('checkbox', { name: 'Đọc sách' }));

  const search = screen.getByRole('searchbox', { name: 'Tìm kiếm' });
  await user.type(search, 'sach');
  expect(screen.getAllByRole('checkbox')).toHaveLength(2);

  await user.click(screen.getByRole('button', { name: 'Đã xong' }));
  expect(screen.getByRole('checkbox')).toHaveAccessibleName('Đọc sách');
  await user.click(screen.getByRole('button', { name: 'Chưa xong' }));
  expect(screen.getByRole('checkbox')).toHaveAccessibleName('Mua sách');

  await user.clear(search);
  expect(screen.getByRole('button', { name: 'Chưa xong', pressed: true })).toBeVisible();
  expect(screen.getByRole('checkbox', { name: 'Mua sách' })).toBeVisible();
  expect(screen.getByRole('checkbox', { name: 'Mua sữa' })).toBeVisible();
  expect(screen.queryByRole('checkbox', { name: 'Đọc sách' })).not.toBeInTheDocument();
});

test('hiện thông báo khi không khớp và cập nhật kết quả khi xóa bớt ký tự', async () => {
  const user = userEvent.setup();
  render(<App />);
  await addTask(user, 'Mua sữa');
  const search = screen.getByRole('searchbox', { name: 'Tìm kiếm' });
  const message = 'Không tìm thấy công việc phù hợp';

  await user.type(search, 'suat');
  expect(screen.getByText(message)).toBeVisible();
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(/^Còn 1 việc$/);

  await user.keyboard('{Backspace}');
  expect(screen.queryByText(message)).not.toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: 'Mua sữa' })).toBeVisible();
});
