import { useEffect, useMemo, useState } from 'react';
import { api, downloadFile } from '../api';
import { importBulkRows } from '../bulkImport';
import { RESOURCES } from '../catalog';
import { LEARNING_PRESETS } from '../learningPresets';
import { downloadCsvSample, downloadExcelSample } from '../sampleDownload';

const emptyOptions = () => ['', '', '', ''];

const emptyFrom = (fields) => Object.fromEntries(fields.map((field) => [
  field.name,
  field.type === 'options'
    ? emptyOptions()
    : (field.defaultValue ?? (field.type === 'select' && field.options?.[0]?.value) ?? ''),
]));

function fieldVisible(field, form) {
  return typeof field.showWhen !== 'function' || field.showWhen(form);
}

function optionsFromRow(value) {
  const list = Array.isArray(value) ? value.map((item) => String(item ?? '')) : [];
  while (list.length < 4) list.push('');
  return list;
}

export default function CatalogPage({ resource }) {
  const config = RESOURCES[resource];
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(emptyFrom(config.fields));
  const [files, setFiles] = useState({});
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkMessage, setBulkMessage] = useState('');
  const [bulkError, setBulkError] = useState('');
  const sectionField = config.fields.find((field) => field.name === 'section' && field.type === 'select');

  async function load() {
    const data = await api(`/admin/${resource}`);
    setRows(data);
  }

  useEffect(() => {
    setForm(emptyFrom(config.fields));
    setFiles({});
    setEditing(null);
    setError('');
    setMessage('');
    setBulkFile(null);
    setBulkMessage('');
    setBulkError('');
    setQuery('');
    setSectionFilter('all');
    setPage(1);
    load().catch((err) => setError(err.message));
  }, [resource]);

  useEffect(() => {
    setPage(1);
  }, [query, sectionFilter]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (sectionFilter !== 'all' && String(row.section || '') !== sectionFilter) return false;
      if (!q) return true;
      return JSON.stringify(row).toLowerCase().includes(q);
    });
  }, [rows, query, sectionFilter]);

  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return visible.slice(start, start + pageSize);
  }, [visible, currentPage, pageSize]);

  function edit(row) {
    const next = emptyFrom(config.fields);
    config.fields.forEach((field) => {
      if (field.type === 'file') return;
      if (field.type === 'options') {
        next[field.name] = optionsFromRow(row[field.name]);
        return;
      }
      next[field.name] = row[field.name] ?? '';
    });
    setForm(next);
    setFiles({});
    setEditing(row.id);
    setMessage('');
    setError('');
  }

  function reset() {
    setForm(emptyFrom(config.fields));
    setFiles({});
    setEditing(null);
  }

  function updateOption(fieldName, index, value) {
    const current = Array.isArray(form[fieldName]) ? [...form[fieldName]] : emptyOptions();
    current[index] = value;
    setForm({ ...form, [fieldName]: current });
  }

  function addOption(fieldName) {
    const current = Array.isArray(form[fieldName]) ? [...form[fieldName]] : emptyOptions();
    if (current.length >= 8) return;
    setForm({ ...form, [fieldName]: [...current, ''] });
  }

  function removeOption(fieldName, index) {
    const current = Array.isArray(form[fieldName]) ? [...form[fieldName]] : emptyOptions();
    if (current.length <= 2) {
      current[index] = '';
      setForm({ ...form, [fieldName]: current });
      return;
    }
    current.splice(index, 1);
    setForm({ ...form, [fieldName]: current });
  }

  function useOptionAsAnswer(value) {
    if (!value.trim()) return;
    setForm({ ...form, answer: value.trim() });
  }

  async function uploadFileInChunks(file, onProgress) {
    const chunkSize = 2 * 1024 * 1024; // 2MB — stays under Render's current 8MB PHP limit
    const total = Math.max(1, Math.ceil(file.size / chunkSize));
    const uploadId = (crypto.randomUUID && crypto.randomUUID()) || `up_${Date.now()}_${Math.random().toString(16).slice(2)}`;

    for (let index = 0; index < total; index += 1) {
      const blob = file.slice(index * chunkSize, (index + 1) * chunkSize);
      const chunkData = new FormData();
      chunkData.append('upload_id', uploadId);
      chunkData.append('chunk_index', String(index));
      chunkData.append('chunk_total', String(total));
      chunkData.append('filename', file.name);
      chunkData.append('chunk', blob, `${file.name}.part${index}`);
      await api(`/admin/${resource}/upload-chunk`, { method: 'POST', formData: chunkData });
      if (onProgress) onProgress(index + 1, total);
    }

    return { uploadId, total, filename: file.name };
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      for (const field of config.fields) {
        if (!fieldVisible(field, form) || field.type !== 'file') continue;
        const chosen = files[field.name];
        if (field.required && !editing && !chosen) {
          throw Object.assign(new Error(`Please choose a ${field.label.toLowerCase()}.`), { errors: {} });
        }
        if (chosen && field.maxMb && chosen.size > field.maxMb * 1024 * 1024) {
          throw Object.assign(new Error(`${field.label} must be under ${field.maxMb} MB.`), { errors: {} });
        }
        if (chosen && field.name === 'file') {
          const name = String(chosen.name || '').toLowerCase();
          if (!name.endsWith('.pdf')) {
            throw Object.assign(new Error('Book file must be a PDF (.pdf).'), { errors: {} });
          }
        }
      }

      const data = new FormData();
      const directLimit = 2.5 * 1024 * 1024;

      for (const field of config.fields) {
        if (!fieldVisible(field, form)) continue;
        if (field.type === 'file') {
          const chosen = files[field.name];
          if (!chosen) continue;

          // Large files: upload in small chunks so PHP 8MB limit cannot block eBooks.
          if (chosen.size > directLimit) {
            setMessage(`Uploading ${field.label}: 0%…`);
            const uploaded = await uploadFileInChunks(chosen, (done, total) => {
              setMessage(`Uploading ${field.label}: ${Math.round((done / total) * 100)}%…`);
            });
            data.append(`${field.name}_upload_id`, uploaded.uploadId);
            data.append(`${field.name}_chunk_total`, String(uploaded.total));
            data.append(`${field.name}_filename`, uploaded.filename);
          } else {
            data.append(field.name, chosen);
          }
          continue;
        }
        if (field.type === 'options') {
          const options = (Array.isArray(form[field.name]) ? form[field.name] : [])
            .map((item) => String(item ?? '').trim())
            .filter(Boolean);
          data.append('options_present', '1');
          options.forEach((option, index) => data.append(`options[${index}]`, option));
          continue;
        }
        if (field.type === 'number' && form[field.name] === '') continue;
        data.append(field.name, form[field.name] ?? '');
      }

      setMessage(editing ? 'Saving…' : 'Saving book…');
      if (editing) await api(`/admin/${resource}/${editing}`, { method: 'POST', formData: data });
      else await api(`/admin/${resource}`, { method: 'POST', formData: data });
      setMessage(editing ? 'Updated.' : 'Added.');
      reset();
      await load();
    } catch (err) {
      const messages = Object.values(err.errors || {}).flat().filter(Boolean);
      setError(messages.join(' ') || err.message || 'Could not save. Try a smaller PDF.');
      setMessage('');
    } finally {
      setBusy(false);
    }
  }

  async function remove(row) {
    if (!window.confirm(`Delete "${row.title || row.question || row.topic || row.letter}"?`)) return;
    try {
      await api(`/admin/${resource}/${row.id}`, { method: 'DELETE' });
      if (editing === row.id) reset();
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function downloadSample(type) {
    if (!config.bulk) return;
    setBulkError('');
    const base = config.bulk.sample.replace(/\.csv$/, '');
    const columns = config.bulk.columns;
    const sampleRows = config.bulk.samples || [];
    try {
      if (type === 'xlsx') {
        // Real .xlsx from API — browser HTML-.xls samples get rejected by MIME checks
        try {
          await downloadFile(`/admin/bulk/${resource}/template.xlsx`, `${base}.xlsx`);
        } catch {
          await downloadFile(`/admin/${resource}/import-template.xlsx`, `${base}.xlsx`);
        }
      } else {
        try {
          await downloadFile(`/admin/bulk/${resource}/template.csv`, `${base}.csv`);
        } catch {
          downloadCsvSample(`${base}.csv`, columns, sampleRows);
        }
      }
    } catch (err) {
      // Offline / old API fallback
      try {
        if (type === 'xlsx') {
          downloadExcelSample(`${base}.xls`, columns, sampleRows, config.title);
        } else {
          downloadCsvSample(`${base}.csv`, columns, sampleRows);
        }
      } catch {
        setBulkError(err.message || 'Could not download the sample file.');
      }
    }
  }

  async function importBulk(event) {
    event.preventDefault();
    if (!bulkFile) {
      setBulkError('Choose a CSV or Excel file first.');
      return;
    }
    setBulkBusy(true);
    setBulkError('');
    setBulkMessage('');
    try {
      // Prefer dedicated bulk API when deployed; otherwise import row-by-row via create.
      let result;
      try {
        const data = new FormData();
        data.append('file', bulkFile);
        result = await api(`/admin/bulk/${resource}/import`, { method: 'POST', formData: data });
      } catch (err) {
        if (err.status !== 404) throw err;
        result = await importBulkRows(resource, bulkFile);
      }
      const extra = result.errors?.length ? ` ${result.errors.slice(0, 5).join(' ')}` : '';
      setBulkMessage(`${result.message}${extra}`);
      setBulkFile(null);
      event.target.reset();
      await load();
    } catch (err) {
      const first = Object.values(err.errors || {})[0];
      setBulkError(first?.[0] || err.message);
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <div>
      <div className="top">
        <h1>{config.title}</h1>
        <p>{config.hint}</p>
      </div>

      {config.bulk && (
        <section className="panel bulk-panel">
          <h2>Bulk upload</h2>
          <p className="muted">
            Download the Excel sample, edit one row per question, then upload the same file.
            Columns: {config.bulk.columns.map((column) => <code key={column} style={{ marginRight: 6 }}>{column}</code>)}
            {config.bulk.note ? ` ${config.bulk.note}` : ''}
          </p>
          <div className="form-actions">
            <button className="btn secondary" type="button" onClick={() => downloadSample('xlsx')}>Download Excel sample</button>
            <button className="btn secondary" type="button" onClick={() => downloadSample('csv')}>Download CSV sample</button>
          </div>
          <form onSubmit={importBulk} style={{ marginTop: 12 }}>
            {bulkError && <div className="error">{bulkError}</div>}
            {bulkMessage && <div className="ok">{bulkMessage}</div>}
            <label htmlFor="bulk-file">CSV or Excel file</label>
            <input
              id="bulk-file"
              type="file"
              accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={(e) => setBulkFile(e.target.files?.[0] || null)}
            />
            <div className="form-actions">
              <button className="btn" type="submit" disabled={bulkBusy}>{bulkBusy ? 'Importing…' : 'Upload sheet'}</button>
            </div>
          </form>
        </section>
      )}

      <div className="layout-split">
        <form className="panel" onSubmit={save}>
          <h2>{editing ? 'Edit' : 'Add'}</h2>
          {error && <div className="error">{error}</div>}
          {message && <div className="ok">{message}</div>}
          {config.learningPresets && (
            <div style={{ marginBottom: 14 }}>
              <p className="muted" style={{ margin: '0 0 8px' }}>
                Learning packs — fills Title (label) + Speak text (voice). Then click Add.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {LEARNING_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    className="btn secondary small"
                    type="button"
                    onClick={() => {
                      const next = { ...emptyFrom(config.fields), ...preset.apply() };
                      setForm(next);
                      setEditing(null);
                      setMessage(`Filled “${next.title}”. Review Speak text, then click Add.`);
                      setError('');
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {config.fields.filter((field) => fieldVisible(field, form)).map((field) => (
            <div key={field.name}>
              <label htmlFor={field.type === 'options' ? undefined : field.name}>{field.label}</label>
              {field.hint && <p className="muted" style={{ margin: '0 0 8px' }}>{field.hint}</p>}
              {field.type === 'textarea' ? (
                <textarea id={field.name} required={field.required} placeholder={field.placeholder || ''} value={form[field.name]} onChange={(e) => setForm({ ...form, [field.name]: e.target.value })} />
              ) : field.type === 'select' ? (
                <select
                  id={field.name}
                  required={field.required}
                  value={form[field.name] || field.defaultValue || ''}
                  onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
                >
                  {(field.options || []).map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              ) : field.type === 'file' ? (
                <>
                  <input
                    id={field.name}
                    type="file"
                    accept={field.accept}
                    required={Boolean(field.required) && !editing}
                    onChange={(e) => {
                      const chosen = e.target.files?.[0] || null;
                      setFiles({ ...files, [field.name]: chosen });
                      setError('');
                    }}
                  />
                  {files[field.name] && (
                    <p className="muted" style={{ margin: '6px 0 0' }}>
                      Selected: {files[field.name].name}
                      {files[field.name].size ? ` (${Math.max(1, Math.round(files[field.name].size / 1024))} KB)` : ''}
                    </p>
                  )}
                  {editing && field.name === 'file' && !files.file && (
                    <p className="muted" style={{ margin: '6px 0 0' }}>Leave empty to keep the current PDF.</p>
                  )}
                </>
              ) : field.type === 'options' ? (
                <div className="options-editor">
                  {(Array.isArray(form[field.name]) ? form[field.name] : emptyOptions()).map((option, index) => (
                    <div className="option-row" key={`${field.name}-${index}`}>
                      <span className="option-letter">{String.fromCharCode(65 + index)}</span>
                      <input
                        type="text"
                        aria-label={`Option ${String.fromCharCode(65 + index)}`}
                        placeholder={`Option ${String.fromCharCode(65 + index)}`}
                        value={option}
                        onChange={(e) => updateOption(field.name, index, e.target.value)}
                      />
                      <button className="btn secondary small" type="button" onClick={() => useOptionAsAnswer(option)} title="Set as correct answer">Correct</button>
                      <button className="btn danger small" type="button" onClick={() => removeOption(field.name, index)} aria-label="Remove option">×</button>
                    </div>
                  ))}
                  {(Array.isArray(form[field.name]) ? form[field.name] : []).length < 8 && (
                    <button className="btn secondary small" type="button" onClick={() => addOption(field.name)}>+ Add option</button>
                  )}
                </div>
              ) : (
                <input id={field.name} type={field.type === 'number' ? 'number' : 'text'} required={field.required} placeholder={field.placeholder || ''} value={form[field.name]} onChange={(e) => setForm({ ...form, [field.name]: e.target.value })} />
              )}
            </div>
          ))}
          <div className="form-actions">
            <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Update' : 'Add'}</button>
            {editing && <button className="btn secondary" type="button" onClick={reset}>Cancel</button>}
          </div>
        </form>
        <div className="table-wrap">
          <div className="table-toolbar" style={{ padding: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {sectionField && (
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', margin: 0 }}>
                <span className="muted">Section</span>
                <select
                  aria-label="Filter by section"
                  value={sectionFilter}
                  onChange={(e) => setSectionFilter(e.target.value)}
                  style={{ minWidth: 180 }}
                >
                  <option value="all">All sections</option>
                  {(sectionField.options || []).map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
            )}
            <input className="search" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" style={{ flex: 1, minWidth: 160 }} />
          </div>
          <table>
            <thead>
              <tr>
                {config.columns.map((column) => <th key={column}>{column}</th>)}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((row) => (
                <tr key={row.id}>
                  {config.columns.map((column) => (
                    <td key={column}>
                      {column === 'section' && sectionField
                        ? (sectionField.options.find((option) => option.value === row.section)?.label || row.section || '')
                        : column === 'board'
                          ? ((config.fields.find((field) => field.name === 'board')?.options || []).find((option) => option.value === row.board)?.label || row.board || '')
                        : String(row[column] ?? '')}
                    </td>
                  ))}
                  <td>
                    <div className="row-actions">
                      <button className="btn secondary small" type="button" onClick={() => edit(row)}>Edit</button>
                      <button className="btn danger small" type="button" onClick={() => remove(row)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && (
                <tr><td colSpan={config.columns.length + 1} className="muted">Nothing here yet.</td></tr>
              )}
            </tbody>
          </table>
          {visible.length > 0 && (
            <div className="pager" style={{ padding: '12px 16px', display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <span className="muted">
                Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, visible.length)} of {visible.length}
              </span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button className="btn secondary small" type="button" disabled={currentPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
                <span>Page {currentPage} / {totalPages}</span>
                <button className="btn secondary small" type="button" disabled={currentPage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
