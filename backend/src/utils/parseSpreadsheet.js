import XLSX from 'xlsx';
import { parse } from 'csv-parse/sync';

function normalizeHeader(header) {
  if (header == null) return '';
  return String(header).trim().replace(/\s+/g, ' ');
}

function normalizeRecords(records) {
  return records.map((rec) => {
    const normalized = {};
    for (const [k, v] of Object.entries(rec)) {
      const nk = normalizeHeader(k);
      if (nk) normalized[nk] = v; // drop empty header names
    }
    return normalized;
  });
}

export function parseSpreadsheetBuffer(buffer, filename) {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.csv')) {
    // Headerless-friendly parsing: treat ALL rows as data and auto-generate column names
    let text = buffer.toString('utf8');
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const rows = parse(text, {
      columns: false,
      skip_empty_lines: true,
      relax_quotes: true,
      relax_column_count: true,
      bom: true,
      trim: true,
      delimiter: [',', ';', '\t']
    });
    if (!Array.isArray(rows) || rows.length === 0) return [];
    const maxCols = rows.reduce((m, r) => Math.max(m, Array.isArray(r) ? r.length : 0), 0);
    const headers = Array.from({ length: maxCols }, (_, i) => `Column ${i + 1}`);
    const objects = rows.map((r) => {
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = (r && r[i] !== undefined) ? r[i] : null;
      });
      return obj;
    });
    return normalizeRecords(objects);
  }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    let chosen;
    for (const name of workbook.SheetNames) {
      const s = workbook.Sheets[name];
      const rows = XLSX.utils.sheet_to_json(s, { header: 1, blankrows: false, defval: null });
      if (Array.isArray(rows) && rows.length > 0 && (rows[0] || []).length > 0) {
        chosen = s;
        break;
      }
    }
    if (!chosen) chosen = workbook.Sheets[workbook.SheetNames[0]];
    const matrix = XLSX.utils.sheet_to_json(chosen, { header: 1, defval: null, blankrows: false });
    if (!Array.isArray(matrix) || matrix.length === 0) return [];
    const maxCols = matrix.reduce((m, row) => Math.max(m, Array.isArray(row) ? row.length : 0), 0);
    const headers = Array.from({ length: maxCols }, (_, i) => `Column ${i + 1}`);
    const objects = matrix.map((row) => {
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = (row && row[i] !== undefined) ? row[i] : null;
      });
      return obj;
    });
    return normalizeRecords(objects);
  }
  throw new Error('Unsupported file type');
}


