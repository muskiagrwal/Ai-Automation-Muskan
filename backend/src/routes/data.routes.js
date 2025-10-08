import { Router } from 'express';
import multer from 'multer';
import { parseSpreadsheetBuffer } from '../utils/parseSpreadsheet.js';
import { fetchGoogleSheet } from '../utils/googleSheets.js';
import { processRecordsWithAI } from '../services/aiProcessor.js';
import { ProcessedRecord } from '../models/ProcessedRecord.js';

export const router = Router();

const upload = multer({ storage: multer.memoryStorage() });

router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'File is required' });
    const rows = await parseSpreadsheetBuffer(req.file.buffer, req.file.originalname);
    if (!rows || rows.length === 0) {
      return res.status(400).json({ error: 'No rows parsed from file. Ensure the first row has headers and the file is CSV/XLSX.' });
    }
    const processed = await processRecordsWithAI(rows);
    const saved = await ProcessedRecord.insertMany(processed);
    res.json({ count: saved.length, items: saved });
  } catch (e) {
    console.error('Upload parse failed:', e);
    res.status(500).json({ error: 'Failed to process upload', details: e?.message || String(e) });
  }
});

router.post('/google', async (req, res) => {
  try {
    const { spreadsheetId, range, gid } = req.body || {};
    if (!spreadsheetId) return res.status(400).json({ error: 'spreadsheetId is required' });
    const { rows, usedRange } = await fetchGoogleSheet(spreadsheetId, range, gid); // range optional; gid optional
    const processed = await processRecordsWithAI(rows);
    const saved = await ProcessedRecord.insertMany(processed);
    res.json({ count: saved.length, items: saved, usedRange });
  } catch (e) {
    console.error('Google fetch failed:', e);
    res.status(500).json({ error: 'Failed to process Google Sheet', details: e?.message || String(e) });
  }
});

router.get('/results', async (_req, res) => {
  try {
    const items = await ProcessedRecord.find().sort({ createdAt: -1 }).limit(100);
    res.json(items);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to list results' });
  }
});


