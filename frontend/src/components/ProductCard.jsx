import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import ProductImage from './ProductImage.jsx';
import { formatMoney } from '../utils/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { addItem } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const soldOut = product.stock <= 0;

  async function add() {
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    setBusy(true);
    try {
      await addItem(product.id, 1);
      notify(`${product.name} added to your cart`);
    } catch (err) {
      notify(err.message, 'danger');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="se-card">
      <ProductImage name={product.name} categoryName={product.categoryName} imageUrl={product.imageUrl} />
      <div className="se-card-body">
        <span className="text-secondary small">{product.categoryName}</span>
        <Link to={`/products/${product.id}`} className="name">{product.name}</Link>
        <div className="mt-auto pt-2 d-flex align-items-end justify-content-between gap-2">
          <div>
            <div className="se-price">{formatMoney(product.price)}</div>
            {soldOut && <div className="se-out">Sold out</div>}
            {!soldOut && product.stock <= 5 && <div className="se-low">Only {product.stock} left</div>}
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={add} disabled={soldOut || busy}
            aria-label={`Add ${product.name} to cart`}>
            <i className="bi bi-bag-plus me-1" aria-hidden="true" />Add
          </button>
        </div>
      </div>
    </article>
  );
}
