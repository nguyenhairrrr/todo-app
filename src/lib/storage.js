export function loadTasks() {
  return JSON.parse(localStorage.getItem('todos') ?? '[]');
}

export function saveTasks(tasks) {
  localStorage.setItem('todos', JSON.stringify(tasks));
}
