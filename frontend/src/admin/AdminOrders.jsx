import { useState } from 'react';
import { api } from '../api/client.js';
import { useAsync } from '../utils/useAsync.js';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, ErrorAlert, Loading, Modal, PaymentBadge, Pagination, StatusBadge } from '../components/Ui.jsx';
import { formatDateTime, formatMoney, titleCase } from '../utils/format.js';

const STATUSES = ['PLACED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default function AdminOrders() {
  const { notify } = useToast();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const orders = useAsync(() => api.get('/admin/orders', { status, page, size: 10 }), [status, page]);

  async function move(order, next) {
    setBusy(true);
    try {
      const updated = await api.put(`/admin/orders/${order.id}/status`, { status: next });
      notify(`Order #${order.id} is now ${titleCase(next)}`);
      setSelected(updated);
      orders.reload();
    } catch (err) {
      notify(err.message, 'danger');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap align-items-center gap-3 mb-4">
        <h1 className="h3 mb-0">Orders</h1>
        <div className="ms-md-auto">
          <label htmlFor="status-filter" className="visually-hidden">Filter by status</label>
          <select id="status-filter" className="form-select" value={status} onChange={(e) => { setPage(0); setStatus(e.target.value); }}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
          </select>
        </div>
      </div>

      <ErrorAlert error={orders.error} onRetry={orders.reload} />
      {orders.loading && !orders.data && <Loading label="Loading orders" />}
      {orders.data && (orders.data.content.length === 0 ? (
        <EmptyState icon="bi-receipt" title="No orders found">Orders matching this filter will appear here.</EmptyState>
      ) : (
        <div className="se-panel se-table-wrap">
          <table className="table se-table mb-0">
            <thead><tr><th>Order</th><th>Customer</th><th>Placed</th><th>Payment</th><th>Status</th><th className="text-end">Total</th><th /></tr></thead>
            <tbody>
              {orders.data.content.map((o) => (
                <tr key={o.id}>
                  <td className="fw-semibold">#{o.id}</td>
                  <td>{o.customerName}<div className="small text-secondary">{o.customerEmail}</div></td>
                  <td>{formatDateTime(o.createdAt)}</td>
                  <td><PaymentBadge status={o.paymentStatus} /></td>
                  <td><StatusBadge status={o.status} /></td>
                  <td className="text-end">{formatMoney(o.totalAmount)}</td>
                  <td className="text-end"><button className="btn btn-sm btn-outline-primary" onClick={() => setSelected(o)}>Manage</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {orders.data && <Pagination page={orders.data.page} totalPages={orders.data.totalPages} onPage={setPage} />}

      {selected && (
        <Modal title={`Order #${selected.id}`} size="modal-lg" onClose={() => setSelected(null)}
          footer={<button className="btn btn-outline-secondary" onClick={() => setSelected(null)}>Close</button>}>
          <div className="d-flex flex-wrap gap-3 align-items-center mb-3">
            <StatusBadge status={selected.status} /><PaymentBadge status={selected.paymentStatus} />
            <span className="text-secondary">{titleCase(selected.paymentMethod)}{selected.paymentReference ? ` · ${selected.paymentReference}` : ''}</span>
          </div>
          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <h3 className="h6">Customer</h3>
              <div>{selected.customerName}</div><div className="text-secondary">{selected.customerEmail}</div>
            </div>
            <div className="col-md-6">
              <h3 className="h6">Deliver to</h3>
              <address className="mb-0 text-secondary">{selected.shippingFullName}<br />{selected.shippingAddress}<br />
                {selected.shippingCity} {selected.shippingPostalCode}<br />{selected.shippingPhone}</address>
            </div>
          </div>
          <table className="table se-table">
            <thead><tr><th>Item</th><th className="text-end">Price</th><th className="text-end">Qty</th><th className="text-end">Total</th></tr></thead>
            <tbody>
              {selected.items.map((i) => (
                <tr key={i.id}><td>{i.name}</td><td className="text-end">{formatMoney(i.unitPrice)}</td><td className="text-end">{i.quantity}</td><td className="text-end">{formatMoney(i.lineTotal)}</td></tr>
              ))}
              <tr><td colSpan="3" className="text-end fw-bold">Order total</td><td className="text-end fw-bold">{formatMoney(selected.totalAmount)}</td></tr>
            </tbody>
          </table>
          <h3 className="h6">Update status</h3>
          {selected.nextStatuses.length === 0 ? (
            <p className="text-secondary mb-0">This order is {titleCase(selected.status)} and cannot change further.</p>
          ) : (
            <div className="d-flex flex-wrap gap-2">
              {selected.nextStatuses.map((s) => (
                <button key={s} disabled={busy} onClick={() => move(selected, s)}
                  className={`btn ${s === 'CANCELLED' ? 'btn-outline-danger' : 'btn-primary'}`}>
                  {s === 'CANCELLED' ? 'Cancel order' : `Mark as ${titleCase(s).toLowerCase()}`}
                </button>
              ))}
            </div>
          )}
          <div className="small text-secondary mt-3">Placed {formatDateTime(selected.createdAt)}</div>
        </Modal>
      )}
    </>
  );
}
