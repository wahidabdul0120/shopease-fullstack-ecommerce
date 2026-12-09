import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAsync } from '../utils/useAsync.js';
import { useToast } from '../context/ToastContext.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { ErrorAlert, Loading, Modal, PaymentBadge, StatusBadge } from '../components/Ui.jsx';
import { formatDateTime, formatMoney, titleCase } from '../utils/format.js';

const FLOW = ['PLACED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export default function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();
  const { notify } = useToast();
  const { data: order, loading, error, reload } = useAsync(() => api.get(`/orders/${id}`), [id]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function cancel() {
    setBusy(true);
    try {
      await api.post(`/orders/${id}/cancel`);
      notify('Order cancelled');
      setConfirming(false);
      reload();
    } catch (err) {
      notify(err.message, 'danger');
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  }

  if (loading && !order) return <div className="container py-4"><Loading label="Loading order" /></div>;
  if (error) {
    return (
      <div className="container py-4">
        <ErrorAlert error={error} />
        <Link to="/orders" className="btn btn-primary">Back to my orders</Link>
      </div>
    );
  }

  const reached = FLOW.indexOf(order.status);
  return (
    <div className="container py-4">
      {location.state?.placed && (
        <div className="alert alert-success" role="status">
          <strong>Thank you, your order is placed.</strong> A confirmation reference is shown below.
        </div>
      )}
      <div className="d-flex flex-wrap align-items-center gap-3 mb-4">
        <h1 className="h3 mb-0">Order #{order.id}</h1>
        <StatusBadge status={order.status} />
        <span className="text-secondary">Placed {formatDateTime(order.createdAt)}</span>
        {order.status === 'PLACED' && (
          <button className="btn btn-outline-danger btn-sm ms-md-auto" onClick={() => setConfirming(true)}>Cancel order</button>
        )}
      </div>

      {order.status !== 'CANCELLED' && (
        <div className="se-panel se-panel-pad mb-4">
          <div className="se-steps" aria-label="Order progress">
            {FLOW.map((s, i) => (
              <div key={s} className={`se-step${i <= reached ? ' done' : ''}`} aria-current={i === reached ? 'step' : undefined}>{titleCase(s)}</div>
            ))}
          </div>
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-8">
          <ul className="list-unstyled se-panel mb-0">
            {order.items.map((i) => (
              <li key={i.id} className="d-flex gap-3 p-3 border-bottom align-items-center">
                <div style={{ width: 72, flex: '0 0 72px' }}><ProductImage name={i.name} imageUrl={i.imageUrl} categoryName={i.name} rounded /></div>
                <div className="flex-grow-1">
                  <Link to={`/products/${i.productId}`} className="fw-semibold text-decoration-none">{i.name}</Link>
                  <div className="text-secondary small">{formatMoney(i.unitPrice)} × {i.quantity}</div>
                </div>
                <div className="fw-bold">{formatMoney(i.lineTotal)}</div>
              </li>
            ))}
          </ul>
        </div>
        <div className="col-lg-4">
          <div className="se-panel se-panel-pad mb-3">
            <h2 className="h6">Delivery address</h2>
            <address className="mb-0 text-secondary">
              {order.shippingFullName}<br />{order.shippingAddress}<br />{order.shippingCity} {order.shippingPostalCode}<br />{order.shippingPhone}
            </address>
          </div>
          <div className="se-panel se-panel-pad">
            <h2 className="h6">Payment</h2>
            <div className="d-flex justify-content-between"><span>Method</span><span>{titleCase(order.paymentMethod)}</span></div>
            <div className="d-flex justify-content-between"><span>Status</span><PaymentBadge status={order.paymentStatus} /></div>
            {order.paymentReference && <div className="d-flex justify-content-between"><span>Reference</span><code>{order.paymentReference}</code></div>}
            <hr />
            <div className="d-flex justify-content-between fs-5 fw-bold"><span>Total</span><span>{formatMoney(order.totalAmount)}</span></div>
          </div>
        </div>
      </div>

      {confirming && (
        <Modal title="Cancel this order?" onClose={() => setConfirming(false)}
          footer={(
            <>
              <button className="btn btn-outline-secondary" onClick={() => setConfirming(false)}>Keep order</button>
              <button className="btn btn-danger" onClick={cancel} disabled={busy}>{busy ? 'Cancelling...' : 'Cancel order'}</button>
            </>
          )}>
          Items return to stock{order.paymentStatus === 'PAID' ? ' and your (simulated) payment is refunded' : ''}. This cannot be undone.
        </Modal>
      )}
    </div>
  );
}
