const express = require('express');
const pool = require('../db');
const exportTasksToCsv = require('../services/exportCsv');

const router = express.Router();
const ALLOWED_STATUSES = new Set(['new', 'in_progress', 'done']);

// GET /tasks — return all tasks, newest first.
router.get('/', async (_req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, title, description, status, created_at FROM tasks ORDER BY created_at DESC, id DESC'
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

// POST /tasks — create a task.
router.post('/', async (req, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';

    if (!title) {
      return res.status(400).json({ error: 'Поле title обязательно.' });
    }
    if (title.length > 200) {
      return res.status(400).json({ error: 'Название не должно превышать 200 символов.' });
    }

    const result = await pool.query(
      `INSERT INTO tasks (title, description)
       VALUES ($1, $2)
       RETURNING id, title, description, status, created_at`,
      [title, description]
    );

    await exportTasksToCsv();
    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// PUT /tasks/:id — update the task status.
router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Некорректный идентификатор задачи.' });
    }
    if (!ALLOWED_STATUSES.has(status)) {
      return res.status(400).json({
        error: 'Недопустимый статус. Используйте new, in_progress или done.',
      });
    }

    const result = await pool.query(
      `UPDATE tasks
       SET status = $1
       WHERE id = $2
       RETURNING id, title, description, status, created_at`,
      [status, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Задача не найдена.' });
    }

    await exportTasksToCsv();
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// DELETE /tasks/:id — delete a task.
router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Некорректный идентификатор задачи.' });
    }

    const result = await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Задача не найдена.' });
    }

    await exportTasksToCsv();
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
