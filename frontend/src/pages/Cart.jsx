import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { EmptyState, Loading, QuantityStepper } from '../components/Ui.jsx';
import { formatMoney } from '../utils/format.js';

export default function Cart() {
  const { cart, loading, updateItem, removeItem } = useCart();
  const { notify } = useToast();
  const [busyId, setBusyId] = useState(null);

  async function run(id, action) {
    setBusyId(id);
    try { await action(); } catch (err) { notify(err.message, 'danger'); } finally { setBusyId(null); }
  }

  if (loading && cart.items.length === 0) return <div className="container py-4"><Loading label="Loading your cart" /></div>;
  if (cart.items.length === 0) {
    return (
      <div className="container py-4">
        <EmptyState icon="bi-bag" title="Your cart is empty">
          Add a few things and they will show up here.
          <div className="mt-3"><Link className="btn btn-primary" to="/">Browse products</Link></div>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <h1 className="h3 mb-4">Your cart <span className="text-secondary fs-6">({cart.totalItems} items)</span></h1>
      <div className="row g-4">
        <div className="col-lg-8">
          <ul className="list-unstyled se-panel mb-0">
            {cart.items.map((i) => (
              <li key={i.id} className="d-flex gap-3 p-3 border-bottom align-items-center">
                <div style={{ width: 96, flex: '0 0 96px' }}>
                  <ProductImage name={i.name} categoryName={i.categoryName} imageUrl={i.imageUrl} rounded />
                </div>
                <div className="flex-grow-1">
                  <Link to={`/products/${i.productId}`} className="fw-semibold text-decoration-none">{i.name}</Link>
                  <div className="text-secondary small">{formatMoney(i.unitPrice)} each</div>
                  <div className="d-flex align-items-center gap-3 mt-2 flex-wrap">
                    <QuantityStepper value={i.quantity} max={Math.min(i.stock, 99)} disabled={busyId === i.id}
                      onChange={(q) => run(i.id, () => updateItem(i.id, q))} />
                    <button className="btn btn-link btn-sm text-danger p-0" disabled={busyId === i.id}
                      onClick={() => run(i.id, () => removeItem(i.id))}>
                      <i className="bi bi-trash me-1" aria-hidden="true" />Remove
                    </button>
                  </div>
                  {i.quantity >= i.stock && <div className="se-low mt-1">Maximum available quantity</div>}
                </div>
                <div className="fw-bold text-end">{formatMoney(i.lineTotal)}</div>
              </li>
            ))}
          </ul>
        </div>
        <div className="col-lg-4">
          <div className="se-panel se-panel-pad">
            <h2 className="h5">Order summary</h2>
            <dl className="d-flex justify-content-between mb-1 mt-3"><dt className="fw-normal">Subtotal</dt><dd className="mb-0">{formatMoney(cart.subtotal)}</dd></dl>
            <dl className="d-flex justify-content-between mb-1"><dt className="fw-normal">Delivery</dt><dd className="mb-0">Free</dd></dl>
            <hr />
            <dl className="d-flex justify-content-between fs-5 fw-bold"><dt>Total</dt><dd className="mb-0">{formatMoney(cart.subtotal)}</dd></dl>
            <Link to="/checkout" className="btn btn-primary w-100 btn-lg">Continue to checkout</Link>
            <Link to="/" className="btn btn-link w-100 mt-1">Keep shopping</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
