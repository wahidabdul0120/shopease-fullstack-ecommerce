import { useEffect } from 'react';
import { formatMoney, titleCase } from '../utils/format.js';

export function Loading({ label = 'Loading' }) {
  return (
    <div className="text-center py-5 text-secondary" role="status">
      <div className="spinner-border spinner-border-sm me-2" aria-hidden="true" />{label}...
    </div>
  );
}

export function ErrorAlert({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="alert alert-danger d-flex align-items-center justify-content-between gap-3" role="alert">
      <span>{error.message || String(error)}</span>
      {onRetry && <button className="btn btn-sm btn-outline-danger" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ icon = 'bi-inbox', title, children }) {
  return (
    <div className="text-center py-5 px-3">
      <i className={`bi ${icon} display-5 text-secondary`} aria-hidden="true" />
      <h2 className="h5 mt-3">{title}</h2>
      <div className="text-secondary mb-3">{children}</div>
    </div>
  );
}

export function StatusBadge({ status }) {
  return <span className={`badge badge-status status-${status}`}>{titleCase(status)}</span>;
}

export function PaymentBadge({ status }) {
  const tone = { PAID: 'success', PENDING: 'warning', REFUNDED: 'secondary' }[status] || 'secondary';
  return <span className={`badge text-bg-${tone}`}>{titleCase(status)}</span>;
}

export function Money({ value }) {
  return <>{formatMoney(value)}</>;
}

export function QuantityStepper({ value, max = 99, onChange, disabled }) {
  return (
    <div className="se-qty" role="group" aria-label="Quantity">
      <button type="button" aria-label="Decrease quantity" disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}>&minus;</button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="Increase quantity" disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

export function Pagination({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null;
  const pages = [];
  for (let i = 0; i < totalPages; i += 1) {
    if (i === 0 || i === totalPages - 1 || Math.abs(i - page) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }
  return (
    <nav aria-label="Pagination" className="mt-4">
      <ul className="pagination justify-content-center flex-wrap">
        <li className={`page-item${page === 0 ? ' disabled' : ''}`}>
          <button className="page-link" onClick={() => onPage(page - 1)} disabled={page === 0}>Previous</button>
        </li>
        {pages.map((p, idx) => (p === '…'
          ? <li key={`gap-${idx}`} className="page-item disabled"><span className="page-link">…</span></li>
          : (
            <li key={p} className={`page-item${p === page ? ' active' : ''}`}>
              <button className="page-link" onClick={() => onPage(p)} aria-current={p === page ? 'page' : undefined}>{p + 1}</button>
            </li>
          )))}
        <li className={`page-item${page >= totalPages - 1 ? ' disabled' : ''}`}>
          <button className="page-link" onClick={() => onPage(page + 1)} disabled={page >= totalPages - 1}>Next</button>
        </li>
      </ul>
    </nav>
  );
}

/** Accessible modal built from Bootstrap classes (no Bootstrap JS needed). */
export function Modal({ title, onClose, children, footer, size = '' }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('modal-open'); };
  }, [onClose]);

  return (
    <>
      <div className="modal-backdrop show" />
      <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true" aria-label={title}
        onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <div className={`modal-dialog modal-dialog-scrollable modal-dialog-centered ${size}`}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title h5">{title}</h2>
              <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </div>
        </div>
      </div>
    </>
  );
}

export function Field({ label, error, children, htmlFor, hint }) {
  return (
    <div className="mb-3">
      <label className="form-label fw-semibold" htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <div className="form-text">{hint}</div>}
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </div>
  );
}
