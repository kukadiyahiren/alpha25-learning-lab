import { useEffect, useState } from 'react';
import { api } from '../api';

export default function UsersPage() {
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load(search = query) {
    setLoading(true);
    try {
      const data = await api(`/admin/users${search ? `?q=${encodeURIComponent(search)}` : ''}`);
      setRows(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load('');
  }, []);

  async function remove(row) {
    if (!window.confirm(`Delete ${row.name}?`)) return;
    try {
      await api(`/admin/users/${row.id}`, { method: 'DELETE' });
      setRows((current) => current.filter((item) => item.id !== row.id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="top">
        <div>
          <h1>Users</h1>
          <p>Students who signed up on the learning site.</p>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="table-toolbar" style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
        <input
          className="search"
          placeholder="Search name, email, mobile or city"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') load(); }}
          aria-label="Search users"
        />
        <button className="btn secondary" type="button" onClick={() => load()}>Search</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Mobile</th>
              <th>City</th>
              <th>Signed up</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={6} className="muted">Loading users…</td></tr>
            )}
            {!loading && rows.map((row) => (
              <tr key={row.id}>
                <td>{row.name}</td>
                <td>{row.email}</td>
                <td>{row.mobile || '—'}</td>
                <td>{row.city || '—'}</td>
                <td>{row.created_at ? new Date(row.created_at).toLocaleString() : ''}</td>
                <td>
                  <button className="btn danger small" type="button" onClick={() => remove(row)}>Delete</button>
                </td>
              </tr>
            ))}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={6} className="muted">No signed-up users yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
