import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAsync } from '../utils/useAsync.js';
import ProductCard from '../components/ProductCard.jsx';
import { EmptyState, ErrorAlert, Loading, Pagination } from '../components/Ui.jsx';
import { iconFor } from '../utils/format.js';

const PAGE_SIZE = 12;

export default function Home() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const min = params.get('min') || '';
  const max = params.get('max') || '';
  const page = Number(params.get('page') || 0);

  const [search, setSearch] = useState(q);
  const [minInput, setMinInput] = useState(min);
  const [maxInput, setMaxInput] = useState(max);
  useEffect(() => setSearch(q), [q]);
  useEffect(() => { setMinInput(min); setMaxInput(max); }, [min, max]);

  function update(patch) {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...patch }).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined || (k === 'sort' && v === 'newest')) next.delete(k);
      else next.set(k, v);
    });
    setParams(next);
  }

  const categories = useAsync(() => api.get('/categories'), []);
  const products = useAsync(
    () => api.get('/products', {
      q, categoryId: category, sort, minPrice: min, maxPrice: max, page, size: PAGE_SIZE,
    }),
    [q, category, sort, min, max, page],
  );

  const filtered = Boolean(q || category || min || max);
  const totalAll = (categories.data || []).reduce((n, c) => n + c.productCount, 0);

  return (
    <>
      <section className="se-hero">
        <div className="container">
          <h1>Everyday things for home, desk and trail</h1>
          <p className="fs-5 mt-3">Search the catalogue or browse by category. Delivery is free on every order.</p>
          <form className="se-search d-flex mt-4" role="search"
            onSubmit={(e) => { e.preventDefault(); update({ q: search.trim() }); }}>
            <label htmlFor="hero-search" className="visually-hidden">Search products</label>
            <input id="hero-search" className="form-control" type="search" value={search}
              placeholder="Try &quot;keyboard&quot;, &quot;yoga&quot; or &quot;coffee&quot;"
              onChange={(e) => setSearch(e.target.value)} />
            <button className="btn btn-accent" type="submit"><i className="bi bi-search me-2" aria-hidden="true" />Search</button>
          </form>
        </div>
      </section>

      <div className="container py-4">
        <div className="se-rail mb-3" role="group" aria-label="Categories">
          <button type="button" className={`se-chip${category === '' ? ' active' : ''}`} onClick={() => update({ category: '' })}>
            All products {categories.data && <small>{totalAll}</small>}
          </button>
          {(categories.data || []).map((c) => (
            <button type="button" key={c.id} className={`se-chip${String(c.id) === category ? ' active' : ''}`}
              onClick={() => update({ category: String(c.id) })}>
              <i className={`bi ${iconFor(c.name)}`} aria-hidden="true" />{c.name} <small>{c.productCount}</small>
            </button>
          ))}
        </div>

        <div className="d-flex flex-wrap align-items-end gap-3 mb-4">
          <form className="d-flex align-items-end gap-2"
            onSubmit={(e) => { e.preventDefault(); update({ min: minInput, max: maxInput }); }}>
            <div>
              <label className="form-label small mb-1" htmlFor="min-price">Min price</label>
              <input id="min-price" className="form-control form-control-sm" style={{ width: 96 }} type="number"
                min="0" step="1" value={minInput} onChange={(e) => setMinInput(e.target.value)} />
            </div>
            <div>
              <label className="form-label small mb-1" htmlFor="max-price">Max price</label>
              <input id="max-price" className="form-control form-control-sm" style={{ width: 96 }} type="number"
                min="0" step="1" value={maxInput} onChange={(e) => setMaxInput(e.target.value)} />
            </div>
            <button className="btn btn-outline-primary btn-sm" type="submit">Apply</button>
          </form>
          <div className="ms-auto d-flex align-items-end gap-3">
            {filtered && (
              <button className="btn btn-link btn-sm" onClick={() => setParams(new URLSearchParams())}>Clear filters</button>
            )}
            <div>
              <label className="form-label small mb-1" htmlFor="sort">Sort by</label>
              <select id="sort" className="form-select form-select-sm" value={sort} onChange={(e) => update({ sort: e.target.value })}>
                <option value="newest">Newest</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="name">Name</option>
              </select>
            </div>
          </div>
        </div>

        <ErrorAlert error={products.error} onRetry={products.reload} />
        {products.loading && !products.data && <Loading label="Loading products" />}

        {products.data && (
          <>
            <p className="text-secondary mb-3" aria-live="polite">
              {products.data.totalElements} {products.data.totalElements === 1 ? 'product' : 'products'}
              {q && <> matching &ldquo;{q}&rdquo;</>}
            </p>
            {products.data.content.length === 0 ? (
              <EmptyState icon="bi-search" title="Nothing matches those filters">
                Try a different word, widen the price range or clear the filters.
                <div className="mt-3"><button className="btn btn-primary" onClick={() => setParams(new URLSearchParams())}>Clear filters</button></div>
              </EmptyState>
            ) : (
              <div className="row g-3 g-lg-4 row-cols-2 row-cols-md-3 row-cols-xl-4" style={{ opacity: products.loading ? 0.6 : 1 }}>
                {products.data.content.map((p) => <div className="col" key={p.id}><ProductCard product={p} /></div>)}
              </div>
            )}
            <Pagination page={products.data.page} totalPages={products.data.totalPages} onPage={(p) => update({ page: String(p) })} />
          </>
        )}
      </div>
    </>
  );
}
