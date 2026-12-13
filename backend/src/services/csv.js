function csvValue(value) {
  if (value === null || value === undefined) return '';

  const text = value instanceof Date ? value.toISOString() : String(value);
  const escaped = text.replace(/"/g, '""');
  return /[",\r\n]/.test(escaped) ? `"${escaped}"` : escaped;
}

function serializeCsv(rows, columns) {
  const lines = [
    columns.join(','),
    ...rows.map((row) => columns.map((column) => csvValue(row[column])).join(',')),
  ];

  // The BOM helps Microsoft Excel recognize UTF-8, including Cyrillic text.
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

module.exports = { csvValue, serializeCsv };
