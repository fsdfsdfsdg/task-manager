import React, { useCallback, useEffect, useMemo, useState } from 'react';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

const STATUS_LABELS = {
  new: 'Новая',
  in_progress: 'В работе',
  done: 'Выполнена',
};

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    let message = 'Не удалось выполнить запрос.';
    try {
      const data = await response.json();
      message = data.error || message;
    } catch (_error) {
      // Keep the fallback message when the response is not JSON.
    }
    throw new Error(message);
  }

  return response.status === 204 ? null : response.json();
}

function formatDate(value) {
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadTasks = useCallback(async () => {
    setError('');
    try {
      const data = await request('/tasks');
      setTasks(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const counts = useMemo(() => ({
    total: tasks.length,
    active: tasks.filter((task) => task.status !== 'done').length,
    done: tasks.filter((task) => task.status === 'done').length,
  }), [tasks]);

  async function handleCreate(event) {
    event.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    setError('');
    try {
      const createdTask = await request('/tasks', {
        method: 'POST',
        body: JSON.stringify({ title: title.trim(), description: description.trim() }),
      });
      setTasks((current) => [createdTask, ...current]);
      setTitle('');
      setDescription('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id, status) {
    setError('');
    try {
      const updatedTask = await request(`/tasks/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      setTasks((current) => current.map((task) => task.id === id ? updatedTask : task));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm('Удалить эту задачу?');
    if (!confirmed) return;

    setError('');
    try {
      await request(`/tasks/${id}`, { method: 'DELETE' });
      setTasks((current) => current.filter((task) => task.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Task Manager — главная">
          <span className="brand-mark">✓</span>
          <span>Task<span className="brand-light">Manager</span></span>
        </a>
        <span className="topbar-note">Пространство для ваших дел</span>
      </header>

      <section className="intro" id="top">
        <div>
          <p className="eyebrow">ПЛАНИРУЙ. ДЕЛАЙ. ДОСТИГАЙ.</p>
          <h1>Ваши задачи</h1>
          <p className="intro-copy">Все важное — в одном месте. Добавляйте задачи и следите за прогрессом.</p>
        </div>
        <div className="date-chip">{new Intl.DateTimeFormat('ru-RU', { dateStyle: 'full' }).format(new Date())}</div>
      </section>

      <section className="stats" aria-label="Статистика задач">
        <article className="stat-card">
          <span className="stat-icon stat-blue">▤</span>
          <div><span className="stat-label">Всего задач</span><strong>{counts.total}</strong></div>
        </article>
        <article className="stat-card">
          <span className="stat-icon stat-orange">◷</span>
          <div><span className="stat-label">Активные</span><strong>{counts.active}</strong></div>
        </article>
        <article className="stat-card">
          <span className="stat-icon stat-green">✓</span>
          <div><span className="stat-label">Выполнено</span><strong>{counts.done}</strong></div>
        </article>
      </section>

      {error && (
        <div className="alert" role="alert">
          <span>{error}</span>
          <button className="alert-close" onClick={() => setError('')} aria-label="Закрыть сообщение">×</button>
        </div>
      )}

      <section className="panel create-panel">
        <div className="panel-heading">
          <div>
            <p className="section-kicker">НОВАЯ ЗАПИСЬ</p>
            <h2>Добавить задачу</h2>
          </div>
          <span className="heading-symbol">＋</span>
        </div>
        <form onSubmit={handleCreate} className="task-form">
          <label className="field field-title">
            <span>Название задачи <b>*</b></span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Например, изучить React"
              maxLength={200}
              required
            />
          </label>
          <label className="field">
            <span>Описание</span>
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Кратко опишите, что нужно сделать"
            />
          </label>
          <button className="primary-button" type="submit" disabled={submitting || !title.trim()}>
            {submitting ? 'Добавление...' : <><span>＋</span> Добавить задачу</>}
          </button>
        </form>
      </section>

      <section className="panel list-panel">
        <div className="panel-heading list-heading">
          <div>
            <p className="section-kicker">ВАШ СПИСОК</p>
            <h2>Все задачи <span className="count-pill">{tasks.length}</span></h2>
          </div>
          <button className="refresh-button" onClick={loadTasks} title="Обновить список" aria-label="Обновить список">↻</button>
        </div>

        {loading ? (
          <div className="empty-state"><span className="loader" />Загружаем задачи...</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">▤</span>
            <strong>Пока нет задач</strong>
            <span>Создайте первую задачу с помощью формы выше.</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th className="number-col">№</th>
                  <th>Задача</th>
                  <th>Дата создания</th>
                  <th>Статус</th>
                  <th className="action-col">Действие</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task, index) => (
                  <tr key={task.id}>
                    <td className="row-number">{index + 1}</td>
                    <td className="task-cell">
                      <strong>{task.title}</strong>
                      {task.description && <span>{task.description}</span>}
                    </td>
                    <td className="date-cell">{formatDate(task.created_at)}</td>
                    <td>
                      <select
                        className={`status-select status-${task.status}`}
                        value={task.status}
                        onChange={(event) => handleStatusChange(task.id, event.target.value)}
                        aria-label={`Статус задачи: ${task.title}`}
                      >
                        {Object.entries(STATUS_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button className="delete-button" onClick={() => handleDelete(task.id)} aria-label={`Удалить задачу: ${task.title}`} title="Удалить">⌫</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <footer className="footer">Task Manager <span>•</span> Учебный Fullstack-проект</footer>
    </main>
  );
}
