const test = require('node:test');
const assert = require('node:assert/strict');

const { csvValue, serializeCsv } = require('../src/services/csv');

test('csvValue leaves simple values unquoted', () => {
  assert.equal(csvValue('Task'), 'Task');
  assert.equal(csvValue(42), '42');
  assert.equal(csvValue(null), '');
  assert.equal(csvValue(undefined), '');
});

test('csvValue quotes values containing commas, quotes, or line breaks', () => {
  assert.equal(csvValue('Task, urgent'), '"Task, urgent"');
  assert.equal(csvValue('A "quoted" task'), '"A ""quoted"" task"');
  assert.equal(csvValue('line one\nline two'), '"line one\nline two"');
});

test('csvValue converts dates to ISO strings', () => {
  assert.equal(
    csvValue(new Date('2026-01-02T03:04:05.000Z')),
    '2026-01-02T03:04:05.000Z'
  );
});

test('serializeCsv adds an Excel-friendly UTF-8 BOM and CRLF rows', () => {
  const csv = serializeCsv(
    [{ id: 1, title: 'Проверка, задача' }],
    ['id', 'title']
  );

  assert.equal(csv, '\uFEFFid,title\r\n1,"Проверка, задача"\r\n');
});
