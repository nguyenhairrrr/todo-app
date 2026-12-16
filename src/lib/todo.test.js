import { describe, expect, test } from 'vitest';
import { countRemaining, createTask, filterTasks, removeTask, searchTasks, toggleTask } from './todo.js';

describe('createTask', () => {
  test('từ chối tên có 0 ký tự', () => {
    expect(() => createTask('')).toThrow(RangeError);
  });

  test('chấp nhận tên có 1 ký tự và tạo việc chưa xong', () => {
    expect(createTask('Ă')).toEqual({
      id: expect.any(String),
      name: 'Ă',
      completed: false,
    });
  });

  test('giữ đủ 100 ký tự tiếng Việt có dấu tổ hợp', () => {
    const name = 'a\u0306\u0301'.repeat(100);

    expect(createTask(name).name).toBe(name);
  });

  test('từ chối tên có 101 ký tự', () => {
    expect(() => createTask('ắ'.repeat(101))).toThrow(RangeError);
  });

  test('từ chối tên chỉ có khoảng trắng', () => {
    expect(() => createTask(' \t\n ')).toThrow(RangeError);
  });

  test('bỏ khoảng trắng ở hai đầu trước khi kiểm tra giới hạn', () => {
    const name = 'đ'.repeat(49) + '  ' + 'ắ'.repeat(49);

    expect(createTask(`  ${name} \t`).name).toBe(name);
  });
});

const activeTask = Object.freeze({ id: '1', name: 'Mua sữa', completed: false });
const completedTask = Object.freeze({ id: '2', name: 'Đọc sách', completed: true });
const tasks = Object.freeze([activeTask, completedTask]);

test('toggleTask đổi trạng thái của đúng công việc theo cả hai chiều', () => {
  const updated = toggleTask(tasks, activeTask.id);

  expect(updated).toEqual([{ ...activeTask, completed: true }, completedTask]);
  expect(toggleTask(updated, activeTask.id)).toEqual(tasks);
  expect(tasks[0].completed).toBe(false);
});

test('removeTask xóa đúng công việc theo ID và giữ nguyên danh sách đầu vào', () => {
  expect(removeTask(tasks, activeTask.id)).toEqual([completedTask]);
  expect(tasks).toEqual([activeTask, completedTask]);
});

test('filterTasks trả về đúng công việc cho cả ba bộ lọc', () => {
  expect(filterTasks(tasks, 'all')).toEqual([activeTask, completedTask]);
  expect(filterTasks(tasks, 'active')).toEqual([activeTask]);
  expect(filterTasks(tasks, 'completed')).toEqual([completedTask]);
});

test('countRemaining chỉ đếm việc chưa xong', () => {
  expect(countRemaining(tasks)).toBe(1);
  expect(countRemaining([completedTask])).toBe(0);
  expect(countRemaining([])).toBe(0);
});

describe('searchTasks', () => {
  test('tìm theo một phần tên, bỏ qua hoa thường và khoảng trắng ở hai đầu', () => {
    expect(searchTasks(tasks, '  UA SỮ  ')).toEqual([activeTask]);
  });

  test('tìm bằng chữ không dấu kể cả Đ và các dấu tổ hợp', () => {
    const task = { id: '3', name: 'Đọc báo'.normalize('NFD'), completed: false };
    expect(searchTasks([...tasks, task], 'doc')).toEqual([completedTask, task]);
    expect(searchTasks([task], 'DOC BAO')).toEqual([task]);
  });

  test('trả về danh sách đầu vào theo đúng thứ tự khi từ khóa trống', () => {
    expect(searchTasks(tasks, '')).toEqual([activeTask, completedTask]);
    expect(searchTasks(tasks, '   ')).toEqual([activeTask, completedTask]);
  });

  test('trả về danh sách rỗng khi không có tên phù hợp', () => {
    expect(searchTasks(tasks, 'đi chợ')).toEqual([]);
  });
});
