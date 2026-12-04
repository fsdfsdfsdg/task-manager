require('dotenv').config();

const express = require('express');
const cors = require('cors');
const pool = require('./db');
const tasksRouter = require('./routes/tasks');

const app = express();
const port = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json());

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (_error) {
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

app.use('/tasks', tasksRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Маршрут не найден.' });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ error: 'Некорректный JSON в теле запроса.' });
  }
  res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
});

const server = app.listen(port, () => {
  console.log(`Task Manager API is running at http://localhost:${port}`);
});

async function shutdown() {
  console.log('\nClosing server...');
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
