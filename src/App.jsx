import { useEffect, useRef, useState } from 'react';
import { loadTasks, saveTasks } from './lib/storage.js';
import {
  MAX_TASK_NAME_LENGTH,
  countRemaining,
  createTask,
  filterTasks,
  getTaskNameInfo,
  removeTask,
  restoreTask,
  searchTasks,
  toggleTask,
} from './lib/todo.js';

const UNDO_TIMEOUT_MS = 8000;

const filters = [
  { value: 'all', label: 'Tất cả', emptyMessage: 'Chưa có công việc nào.' },
  { value: 'active', label: 'Chưa xong', emptyMessage: 'Không có việc chưa xong.' },
  { value: 'completed', label: 'Đã xong', emptyMessage: 'Chưa có việc nào đã xong.' },
];

export default function App() {
  const [tasks, setTasks] = useState(loadTasks);
  const [lastDeletion, setLastDeletion] = useState(null);
  const [name, setName] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [filter, setFilter] = useState(filters[0]);
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const { length, warning } = getTaskNameInfo(name);
  const error = warning || submitError;
  const visibleTasks = searchTasks(filterTasks(tasks, filter.value), query);
  const emptyMessage = query.trim() ? 'Không tìm thấy công việc phù hợp' : filter.emptyMessage;

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    if (!lastDeletion) return;

    const timer = setTimeout(() => setLastDeletion(null), UNDO_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [lastDeletion]);

  function handleDelete(task) {
    const index = tasks.findIndex((current) => current.id === task.id);
    setLastDeletion({ task, index });
    setTasks((current) => removeTask(current, task.id));
  }

  function handleUndo() {
    const { task, index } = lastDeletion;
    setTasks((current) => restoreTask(current, task, index));
    setLastDeletion(null);
  }

  function handleSubmit(event) {
    event.preventDefault();

    let task;
    try {
      task = createTask(name);
    } catch (validationError) {
      if (!(validationError instanceof RangeError)) throw validationError;
      setSubmitError(validationError.message);
      inputRef.current.focus();
      return;
    }

    setTasks((current) => [...current, task]);
    setName('');
    setSubmitError('');
    inputRef.current.focus();
  }

  return (
    <main className="todo-shell">
      <header className="hero">
        <h1>Sổ công việc của tôi</h1>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-sheet">
            <span className="hero-line hero-line-checked" />
            <span className="hero-line hero-line-checked" />
            <span className="hero-line" />
          </div>
        </div>
      </header>

      <div className="todo-panel">
        <form className="task-form" onSubmit={handleSubmit}>
          <label htmlFor="task-name">Tên công việc</label>
          <div className="form-row">
            <input
              ref={inputRef}
              id="task-name"
              type="text"
              autoComplete="off"
              value={name}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'task-name-error' : 'task-name-count'}
              onChange={(event) => {
                setName(event.target.value);
                setSubmitError('');
              }}
            />
            <button className="add-button" type="submit">
              <span className="plus-icon" aria-hidden="true" />
              Thêm
            </button>
          </div>
          <div className="form-feedback">
            <span id="task-name-count" className={warning ? 'character-count over-limit' : 'character-count'}>
              {length}/{MAX_TASK_NAME_LENGTH}
            </span>
            {error && <p className="form-error" id="task-name-error" role="alert">{error}</p>}
          </div>
        </form>

        <section className="task-section" aria-label="Danh sách công việc">
          <div className="undo-region" aria-live="polite" aria-atomic="true">
            {lastDeletion && (
              <div
                className="undo-notice"
                key={lastDeletion.task.id}
                style={{ '--undo-duration': `${UNDO_TIMEOUT_MS}ms` }}
              >
                <span>Đã xóa công việc</span>
                <button type="button" onClick={handleUndo}>Hoàn tác</button>
              </div>
            )}
          </div>

          <label htmlFor="task-search">Tìm kiếm</label>
          <div className="search-field">
            <span className="search-icon" aria-hidden="true" />
            <input
              id="task-search"
              type="search"
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <div className="task-toolbar">
            <div className="filters" role="group" aria-label="Lọc công việc">
              {filters.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={option.value === filter.value}
                  onClick={() => setFilter(option)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="remaining" role="status">Còn {countRemaining(tasks)} việc</p>
          </div>

          {visibleTasks.length > 0 ? (
            <ul className="task-list">
              {visibleTasks.map((task) => (
                <li className="task-item" key={task.id}>
                  <label className="task-label">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => setTasks((current) => toggleTask(current, task.id))}
                    />
                    <span className="task-name">{task.name}</span>
                  </label>
                  <button
                    className="delete-button"
                    type="button"
                    onClick={() => handleDelete(task)}
                  >
                    Xóa
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true" />
              <p>{emptyMessage}</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
