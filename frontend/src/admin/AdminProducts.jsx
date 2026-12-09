import { useState } from 'react';
import { api } from '../api/client.js';
import { useAsync } from '../utils/useAsync.js';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, ErrorAlert, Field, Loading, Modal, Pagination } from '../components/Ui.jsx';
import { formatMoney } from '../utils/format.js';

const BLANK = { name: '', description: '', price: '', stock: '', imageUrl: '', categoryId: '', active: true };

export default function AdminProducts() {
  const { notify } = useToast();
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState(null); // null | product | {} for new
  const [toArchive, setToArchive] = useState(null);

  const categories = useAsync(() => api.get('/admin/categories'), []);
  const products = useAsync(() => api.get('/admin/products', { q: query, page, size: 10 }), [query, page]);

  async function archive() {
    try {
      await api.del(`/admin/products/${toArchive.id}`);
      notify(`${toArchive.name} archived`);
      setToArchive(null);
      products.reload();
    } catch (err) {
      notify(err.message, 'danger');
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap align-items-center gap-3 mb-4">
        <h1 className="h3 mb-0">Products</h1>
        <form className="d-flex gap-2 ms-md-auto" role="search" onSubmit={(e) => { e.preventDefault(); setPage(0); setQuery(q.trim()); }}>
          <input className="form-control" type="search" placeholder="Search products" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn btn-outline-primary" type="submit">Search</button>
        </form>
        <button className="btn btn-primary" onClick={() => setEditing({})}><i className="bi bi-plus-lg me-1" aria-hidden="true" />New product</button>
      </div>

      <ErrorAlert error={products.error} onRetry={products.reload} />
      {products.loading && !products.data && <Loading label="Loading products" />}
      {products.data && (products.data.content.length === 0 ? (
        <EmptyState icon="bi-box-seam" title="No products found">Try another search or add a new product.</EmptyState>
      ) : (
        <div className="se-panel se-table-wrap">
          <table className="table se-table mb-0">
            <thead><tr><th>Name</th><th>Category</th><th className="text-end">Price</th><th className="text-end">Stock</th><th>Status</th><th /></tr></thead>
            <tbody>
              {products.data.content.map((p) => (
                <tr key={p.id}>
                  <td className="fw-semibold">{p.name}</td>
                  <td>{p.categoryName}</td>
                  <td className="text-end">{formatMoney(p.price)}</td>
                  <td className={`text-end ${p.stock === 0 ? 'se-out' : p.stock <= 5 ? 'se-low' : ''}`}>{p.stock}</td>
                  <td>{p.active ? <span className="badge text-bg-success">Active</span> : <span className="badge text-bg-secondary">Archived</span>}</td>
                  <td className="text-end text-nowrap">
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => setEditing(p)}>Edit</button>
                    {p.active && <button className="btn btn-sm btn-outline-danger" onClick={() => setToArchive(p)}>Archive</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {products.data && <Pagination page={products.data.page} totalPages={products.data.totalPages} onPage={setPage} />}

      {editing && (
        <ProductForm product={editing} categories={categories.data || []} onClose={() => setEditing(null)}
          onSaved={(saved) => { notify(`${saved.name} saved`); setEditing(null); products.reload(); }} />
      )}
      {toArchive && (
        <Modal title="Archive this product?" onClose={() => setToArchive(null)}
          footer={(
            <>
              <button className="btn btn-outline-secondary" onClick={() => setToArchive(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={archive}>Archive</button>
            </>
          )}>
          <strong>{toArchive.name}</strong> will disappear from the shop and from customers&rsquo; carts. Past orders keep it.
          You can bring it back by editing it and setting it to active.
        </Modal>
      )}
    </>
  );
}

function ProductForm({ product, categories, onClose, onSaved }) {
  const isNew = !product.id;
  const [form, setForm] = useState(isNew ? BLANK : {
    name: product.name, description: product.description || '', price: String(product.price),
    stock: String(product.stock), imageUrl: product.imageUrl || '', categoryId: String(product.categoryId), active: product.active,
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setError('');
    setBusy(true);
    const body = {
      ...form,
      price: form.price === '' ? null : Number(form.price),
      stock: form.stock === '' ? null : Number(form.stock),
      categoryId: form.categoryId === '' ? null : Number(form.categoryId),
    };
    try {
      const saved = isNew ? await api.post('/admin/products', body) : await api.put(`/admin/products/${product.id}`, body);
      onSaved(saved);
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const input = (id, label, props = {}) => (
    <Field label={label} htmlFor={`pf-${id}`} error={errors[id]}>
      <input id={`pf-${id}`} className={`form-control${errors[id] ? ' is-invalid' : ''}`} value={form[id]} onChange={set(id)} {...props} />
    </Field>
  );

  return (
    <Modal title={isNew ? 'New product' : `Edit ${product.name}`} onClose={onClose} size="modal-lg"
      footer={(
        <>
          <button className="btn btn-outline-secondary" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit" form="product-form" disabled={busy}>{busy ? 'Saving...' : 'Save product'}</button>
        </>
      )}>
      <form id="product-form" onSubmit={submit} noValidate>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {input('name', 'Name', { required: true, maxLength: 150 })}
        <Field label="Description" htmlFor="pf-description" error={errors.description}>
          <textarea id="pf-description" className="form-control" rows={3} maxLength={2000} value={form.description} onChange={set('description')} />
        </Field>
        <div className="row">
          <div className="col-sm-4">{input('price', 'Price', { type: 'number', min: '0.01', step: '0.01', required: true })}</div>
          <div className="col-sm-4">{input('stock', 'Stock', { type: 'number', min: '0', step: '1', required: true })}</div>
          <div className="col-sm-4">
            <Field label="Category" htmlFor="pf-categoryId" error={errors.categoryId}>
              <select id="pf-categoryId" className={`form-select${errors.categoryId ? ' is-invalid' : ''}`} value={form.categoryId} onChange={set('categoryId')} required>
                <option value="">Choose...</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
          </div>
        </div>
        {input('imageUrl', 'Image URL (optional)', { placeholder: 'https://...', maxLength: 500 })}
        <div className="form-check">
          <input id="pf-active" className="form-check-input" type="checkbox" checked={form.active} onChange={set('active')} />
          <label className="form-check-label" htmlFor="pf-active">Active (visible in the shop)</label>
        </div>
      </form>
    </Modal>
  );
}
