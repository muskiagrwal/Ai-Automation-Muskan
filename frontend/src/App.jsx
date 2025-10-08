import React, { useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4001';

export function App() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const cols = React.useMemo(() => {
    const set = new Set();
    for (const r of results) {
      const keys = Object.keys(r?.data || {});
      for (const k of keys) set.add(k);
    }
    return Array.from(set);
  }, [results]);

  async function refresh() {
    const { data } = await axios.get(`${API_BASE}/api/data/results`);
    setResults(data);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleUpload(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const fileInput = form.querySelector('input[type="file"]');
    if (!fileInput.files?.length) return;
    const fd = new FormData();
    fd.append('file', fileInput.files[0]);
    setLoading(true);
    setResults([]); // Clear previous results
    try {
      const response = await axios.post(`${API_BASE}/api/data/upload`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResults(response.data.items || []); // Use only the new uploaded data
      form.reset();
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const payload = { spreadsheetId: form.spreadsheetId.value, range: form.range.value, gid: form.gid?.value };
    if (!payload.spreadsheetId) return;
    setLoading(true);
    setResults([]); // Clear previous results
    try {
      const res = await axios.post(`${API_BASE}/api/data/google`, payload);
      if (res.data?.usedRange) {
        console.log('Used range from backend:', res.data.usedRange);
      }
      setResults(res.data.items || []); // Use only the new fetched data
      form.reset();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ fontFamily: 'system-ui, Arial', padding: 24, maxWidth: 1000, margin: '0 auto' }}>
      <h1>AI Automation Dashboard</h1>

      <section style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <form onSubmit={handleUpload} style={{ border: '1px solid #ddd', padding: 16, borderRadius: 8 }}>
          <h3>Upload CSV/XLSX</h3>
          <input type="file" accept=".csv,.xlsx,.xls" required />
          <div style={{ marginTop: 8 }}>
            <button type="submit" disabled={loading}>Upload & Process</button>
          </div>
        </form>

        <form onSubmit={handleGoogle} style={{ border: '1px solid #ddd', padding: 16, borderRadius: 8 }}>
          <h3>Fetch from Google Sheets</h3>
          <input name="spreadsheetId" placeholder="Spreadsheet ID" style={{ width: '100%', marginBottom: 8 }} />
          <input name="range" placeholder="Range (optional, e.g. Sheet1!A1:H500)" style={{ width: '100%', marginBottom: 8 }} />
          <input name="gid" placeholder="gid (optional, e.g. 0)" style={{ width: '100%', marginBottom: 8 }} />
          <div>
            <button type="submit" disabled={loading}>Fetch & Process</button>
          </div>
        </form>
      </section>

      <h2 style={{ marginTop: 24 }}>Processed Results</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead>
            <tr>
              {/* Dynamic columns based on union of all record keys */}
              {cols.map((k) => (
                <th key={k} style={{ borderBottom: '1px solid #ccc', textAlign: 'left', padding: 8 }}>{k}</th>
              ))}
              <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left', padding: 8 }}>Category</th>
              <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left', padding: 8 }}>Score</th>
              <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left', padding: 8 }}>Insights</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r._id}>
                {cols.map((k) => (
                  <td key={k} style={{ borderBottom: '1px solid #eee', padding: 8 }}>{String(r.data?.[k] ?? '')}</td>
                ))}
                <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>{r.category}</td>
                <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>{r.score}</td>
                <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>{(r.insights || []).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


