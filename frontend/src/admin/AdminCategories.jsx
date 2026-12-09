import { useState } from 'react';
import { api } from '../api/client.js';
import { useAsync } from '../utils/useAsync.js';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, ErrorAlert, Field, Loading, Modal } from '../components/Ui.jsx';

export default function AdminCategories() {
  const { notify } = useToast();
  const { data, loading, error, reload } = useAsync(() => api.get('/admin/categories'), []);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  async function remove() {
    try {
      await api.del(`/admin/categories/${toDelete.id}`);
      notify(`${toDelete.name} deleted`);
      setToDelete(null);
      reload();
    } catch (err) {
      notify(err.message, 'danger');
      setToDelete(null);
    }
  }

  return (
    <>
      <div className="d-flex align-items-center gap-3 mb-4">
        <h1 className="h3 mb-0">Categories</h1>
        <button className="btn btn-primary ms-auto" onClick={() => setEditing({})}><i className="bi bi-plus-lg me-1" aria-hidden="true" />New category</button>
      </div>
      <ErrorAlert error={error} onRetry={reload} />
      {loading && !data && <Loading label="Loading categories" />}
      {data && (data.length === 0 ? <EmptyState icon="bi-tags" title="No categories yet">Create one to start adding products.</EmptyState> : (
        <div className="se-panel se-table-wrap">
          <table className="table se-table mb-0">
            <thead><tr><th>Name</th><th>Description</th><th className="text-end">Active products</th><th /></tr></thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.id}>
                  <td className="fw-semibold">{c.name}</td>
                  <td className="text-secondary">{c.description}</td>
                  <td className="text-end">{c.productCount}</td>
                  <td className="text-end text-nowrap">
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => setEditing(c)}>Edit</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => setToDelete(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {editing && <CategoryForm category={editing} onClose={() => setEditing(null)}
        onSaved={(c) => { notify(`${c.name} saved`); setEditing(null); reload(); }} />}
      {toDelete && (
        <Modal title="Delete this category?" onClose={() => setToDelete(null)}
          footer={(
            <>
              <button className="btn btn-outline-secondary" onClick={() => setToDelete(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={remove}>Delete</button>
            </>
          )}>
          <strong>{toDelete.name}</strong> will be removed. Categories that still contain products cannot be deleted.
        </Modal>
      )}
    </>
  );
}

function CategoryForm({ category, onClose, onSaved }) {
  const isNew = !category.id;
  const [form, setForm] = useState({ name: category.name || '', description: category.description || '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setError('');
    setBusy(true);
    try {
      onSaved(isNew ? await api.post('/admin/categories', form) : await api.put(`/admin/categories/${category.id}`, form));
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={isNew ? 'New category' : `Edit ${category.name}`} onClose={onClose}
      footer={(
        <>
          <button className="btn btn-outline-secondary" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit" form="category-form" disabled={busy}>{busy ? 'Saving...' : 'Save category'}</button>
        </>
      )}>
      <form id="category-form" onSubmit={submit} noValidate>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <Field label="Name" htmlFor="cf-name" error={errors.name}>
          <input id="cf-name" className={`form-control${errors.name ? ' is-invalid' : ''}`} value={form.name} maxLength={80}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required autoFocus />
        </Field>
        <Field label="Description (optional)" htmlFor="cf-desc" error={errors.description}>
          <input id="cf-desc" className="form-control" value={form.description} maxLength={255}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
        </Field>
      </form>
    </Modal>
  );
}
