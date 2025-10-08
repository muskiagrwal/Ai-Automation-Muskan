import { google } from 'googleapis';
import { parse } from 'csv-parse/sync';
import { parseSpreadsheetBuffer } from './parseSpreadsheet.js';

function getAuth() {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!clientEmail || !privateKey) {
    throw new Error('Google service account credentials missing');
  }
  return new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly']
  });
}

async function fetchPublicCsv(spreadsheetId, gid = '0') {
  const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Public CSV fetch failed: ${res.status} ${res.statusText}`);
  const arrayBuf = await res.arrayBuffer();
  const buf = Buffer.from(arrayBuf);
  const rows = parseSpreadsheetBuffer(buf, 'sheet.csv');
  return { rows, usedRange: `gid=${gid} (public CSV)` };
}

export async function fetchGoogleSheet(spreadsheetId, range, gid) {
  try {
    const auth = getAuth();
    const sheets = google.sheets({ version: 'v4', auth });

    let effectiveRange = range;
    if (!effectiveRange) {
      // Get first sheet title, read first 1000 rows and 30 columns by default
      const meta = await sheets.spreadsheets.get({ spreadsheetId });
      const firstTitle = meta.data.sheets?.[0]?.properties?.title || 'Sheet1';
      effectiveRange = `${firstTitle}!A1:AD1000`; // A..AD (~30 cols)
    }

    const { data } = await sheets.spreadsheets.values.get({ spreadsheetId, range: effectiveRange });
    const [header, ...rows] = data.values || [];
    if (!header) {
      throw new Error(`No header row found. Check range/tab. Used range: ${effectiveRange}`);
    }
    const normalized = rows.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? null])));
    if (normalized.length === 0) {
      throw new Error(`No data rows found. Used range: ${effectiveRange}`);
    }
    return { rows: normalized, usedRange: effectiveRange };
  } catch (err) {
    // Fallback: public CSV export via gid (sheet must be shared Anyone with link)
    return await fetchPublicCsv(spreadsheetId, gid || '0');
  }
}


