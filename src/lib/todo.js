export const MAX_TASK_NAME_LENGTH = 100;

const nameSegmenter = new Intl.Segmenter('vi', { granularity: 'grapheme' });

export function getTaskNameInfo(value) {
  const name = value.trim();
  let length = 0;
  for (const _ of nameSegmenter.segment(name)) {
    length += 1;
  }

  const warning = length > MAX_TASK_NAME_LENGTH
    ? `Tên công việc không được vượt quá ${MAX_TASK_NAME_LENGTH} ký tự.`
    : '';
  return { name, length, warning };
}

export function createTask(value) {
  const { name, warning } = getTaskNameInfo(value);
  if (!name) {
    throw new RangeError('Vui lòng nhập tên công việc.');
  }
  if (warning) {
    throw new RangeError(warning);
  }

  const id = crypto.getRandomValues(new Uint32Array(4)).join('-');
  return { id, name, completed: false };
}

export function toggleTask(tasks, id) {
  return tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task,
  );
}

export function removeTask(tasks, id) {
  return tasks.filter((task) => task.id !== id);
}

export function restoreTask(tasks, task, index) {
  if (tasks.some((current) => current.id === task.id)) return tasks;
  return tasks.toSpliced(index, 0, task);
}

export function filterTasks(tasks, filter) {
  if (filter === 'active') return tasks.filter((task) => !task.completed);
  if (filter === 'completed') return tasks.filter((task) => task.completed);
  return tasks;
}

function normalizeSearchText(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
}

export function searchTasks(tasks, query) {
  const keyword = normalizeSearchText(query.trim());
  if (!keyword) return tasks;
  return tasks.filter((task) => normalizeSearchText(task.name).includes(keyword));
}

export function countRemaining(tasks) {
  return tasks.filter((task) => !task.completed).length;
}
