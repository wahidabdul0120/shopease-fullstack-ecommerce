import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAsync } from '../utils/useAsync.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { ErrorAlert, Loading, QuantityStepper } from '../components/Ui.jsx';
import { formatMoney } from '../utils/format.js';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const { data: p, loading, error, reload } = useAsync(() => api.get(`/products/${id}`), [id]);

  async function add() {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    setBusy(true);
    try {
      await addItem(p.id, qty);
      notify(`${qty} × ${p.name} added to your cart`);
    } catch (err) {
      notify(err.message, 'danger');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="container py-4"><Loading label="Loading product" /></div>;
  if (error) {
    return (
      <div className="container py-4">
        <ErrorAlert error={error.status === 404 ? { message: 'This product could not be found. It may have been removed.' } : error}
          onRetry={error.status === 404 ? undefined : reload} />
        <Link to="/" className="btn btn-primary">Back to the shop</Link>
      </div>
    );
  }

  const soldOut = p.stock <= 0;
  return (
    <div className="container py-4">
      <nav aria-label="Breadcrumb" className="mb-3 small">
        <Link to="/">Shop</Link> / <Link to={`/?category=${p.categoryId}`}>{p.categoryName}</Link> / <span className="text-secondary">{p.name}</span>
      </nav>
      <div className="row g-4">
        <div className="col-md-6">
          <div className="se-panel overflow-hidden">
            <ProductImage name={p.name} categoryName={p.categoryName} imageUrl={p.imageUrl} rounded />
          </div>
        </div>
        <div className="col-md-6">
          <h1 className="h2">{p.name}</h1>
          <div className="se-price fs-3 my-2">{formatMoney(p.price)}</div>
          {soldOut && <p className="se-out">Sold out</p>}
          {!soldOut && p.stock <= 5 && <p className="se-low">Only {p.stock} left in stock</p>}
          {!soldOut && p.stock > 5 && <p className="text-success fw-semibold">In stock</p>}
          <p className="mt-3" style={{ maxWidth: '60ch' }}>{p.description || 'No description available.'}</p>
          <div className="d-flex align-items-center gap-3 mt-4">
            <QuantityStepper value={qty} max={Math.min(p.stock, 99) || 1} onChange={setQty} disabled={soldOut} />
            <button className="btn btn-primary btn-lg" onClick={add} disabled={soldOut || busy}>
              <i className="bi bi-bag-plus me-2" aria-hidden="true" />{soldOut ? 'Sold out' : 'Add to cart'}
            </button>
          </div>
          <ul className="list-unstyled text-secondary mt-4 small">
            <li><i className="bi bi-truck me-2" aria-hidden="true" />Free delivery on every order</li>
            <li><i className="bi bi-arrow-repeat me-2" aria-hidden="true" />Cancel any time before the order is processed</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
