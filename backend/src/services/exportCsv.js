const fs = require('fs/promises');
const path = require('path');
const pool = require('../db');

// Keep the CSV beside the Python export script so both workflows use one file.
const OUTPUT_FILE = path.resolve(__dirname, '../../../python/tasks_export.csv');

// Serialize exports so concurrent task updates cannot overwrite one another.
let exportQueue = Promise.resolve();

function csvValue(value) {
  if (value === null || value === undefined) return '';

  const text = value instanceof Date ? value.toISOString() : String(value);
  const escaped = text.replace(/"/g, '""');
  return /[",\r\n]/.test(escaped) ? `"${escaped}"` : escaped;
}

async function writeTasksCsv() {
  const result = await pool.query(
    `SELECT id, title, description, status, created_at
     FROM tasks
     ORDER BY created_at DESC, id DESC`
  );

  const columns = ['id', 'title', 'description', 'status', 'created_at'];
  const lines = [
    columns.join(','),
    ...result.rows.map((row) => columns.map((column) => csvValue(row[column])).join(',')),
  ];

  await fs.mkdir(path.dirname(OUTPUT_FILE), { recursive: true });

  // Write to a temporary file and rename only after the export is complete.
  // The BOM helps Microsoft Excel recognize UTF-8, including Cyrillic text.
  const temporaryFile = `${OUTPUT_FILE}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fs.writeFile(temporaryFile, `\uFEFF${lines.join('\r\n')}\r\n`, 'utf8');
    await fs.rename(temporaryFile, OUTPUT_FILE);
    console.log(`CSV export updated: ${result.rows.length} task(s) -> ${OUTPUT_FILE}`);
  } catch (error) {
    await fs.rm(temporaryFile, { force: true }).catch(() => {});
    throw error;
  }
}

function exportTasksToCsv() {
  exportQueue = exportQueue
    .then(writeTasksCsv)
    .catch((error) => {
      // CSV export failure must not undo an already successful task API request.
      console.error(`CSV export failed: ${error.message}`);
    });

  return exportQueue;
}

module.exports = exportTasksToCsv;
