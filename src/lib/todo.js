const nameSegmenter = new Intl.Segmenter('vi', { granularity: 'grapheme' });

export function createTask(value) {
  const name = value.trim();
  if (!name) {
    throw new RangeError('Vui lòng nhập tên công việc.');
  }

  let length = 0;
  for (const _ of nameSegmenter.segment(name)) {
    length += 1;
    if (length > 100) {
      throw new RangeError('Tên công việc không được vượt quá 100 ký tự.');
    }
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

export function filterTasks(tasks, filter) {
  if (filter === 'active') return tasks.filter((task) => !task.completed);
  if (filter === 'completed') return tasks.filter((task) => task.completed);
  return tasks;
}

export function countRemaining(tasks) {
  return tasks.filter((task) => !task.completed).length;
}
