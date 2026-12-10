import { useEffect, useState } from 'react';
import { api } from '../api';

export default function ChatRecordsPage() {
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);

  async function load(search = query) {
    try {
      const data = await api(`/admin/chat-records${search ? `?q=${encodeURIComponent(search)}` : ''}`);
      setRows(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load('');
  }, []);

  async function remove(row) {
    if (!window.confirm('Delete this chat record?')) return;
    await api(`/admin/chat-records/${row.id}`, { method: 'DELETE' });
    setRows((current) => current.filter((item) => item.id !== row.id));
  }

  return (
    <div>
      <div className="top">
        <div>
          <h1>Chat records</h1>
          <p>Mobile number and query saved after the learning chat asks 2 questions.</p>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="table-toolbar" style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
        <input
          className="search"
          placeholder="Search mobile or query"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') load(); }}
          aria-label="Search chat records"
        />
        <button className="btn secondary" type="button" onClick={() => load()}>Search</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Mobile</th>
              <th>Query</th>
              <th>Score</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.mobile}</td>
                <td>
                  {row.query}
                  {openId === row.id && Array.isArray(row.answers) && row.answers.length > 0 && (
                    <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
                      {row.answers.map((item, index) => (
                        <li key={index}>
                          {item.prompt} — {item.given || '—'} {item.correct ? '✓' : `(સાચો: ${item.answer || '—'})`}
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td>{row.score}/{row.asked}</td>
                <td>{row.created_at ? new Date(row.created_at).toLocaleString() : ''}</td>
                <td>
                  <div className="row-actions">
                    <button className="btn secondary small" type="button" onClick={() => setOpenId(openId === row.id ? null : row.id)}>
                      {openId === row.id ? 'Hide' : 'Answers'}
                    </button>
                    <button className="btn danger small" type="button" onClick={() => remove(row)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={5} className="muted">No chat records yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
