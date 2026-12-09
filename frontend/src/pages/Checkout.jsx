import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Field, Loading } from '../components/Ui.jsx';
import { formatMoney } from '../utils/format.js';

const groupCard = (v) => v.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
const formatExpiry = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

export default function Checkout() {
  const { user } = useAuth();
  const { cart, loading, refresh, clearLocal } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: user?.fullName || '', phone: '', address: '', city: '', postalCode: '',
    paymentMethod: 'CARD', cardNumber: '', cardExpiry: '', cardCvv: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setFormatted = (key, fn) => (e) => setForm((f) => ({ ...f, [key]: fn(e.target.value) }));
  const field = (id, label, extra = {}) => (
    <Field label={label} htmlFor={id} error={errors[id]}>
      <input id={id} className={`form-control${errors[id] ? ' is-invalid' : ''}`} value={form[id]}
        onChange={set(id)} required {...extra} />
    </Field>
  );

  if (loading && cart.items.length === 0) return <div className="container py-4"><Loading label="Loading your cart" /></div>;
  if (!loading && cart.items.length === 0) return <Navigate to="/cart" replace />;

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setFormError('');
    setSubmitting(true);
    try {
      const payload = { ...form };
      if (form.paymentMethod !== 'CARD') Object.assign(payload, { cardNumber: null, cardExpiry: null, cardCvv: null });
      const order = await api.post('/orders/checkout', payload);
      clearLocal();
      notify('Order placed. Thank you!');
      navigate(`/orders/${order.id}`, { replace: true, state: { placed: true } });
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.message);
      await refresh();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container py-4">
      <h1 className="h3 mb-4">Checkout</h1>
      {formError && <div className="alert alert-danger" role="alert">{formError}</div>}
      <form onSubmit={submit} noValidate>
        <div className="row g-4">
          <div className="col-lg-7">
            <section className="se-panel se-panel-pad mb-4">
              <h2 className="h5 mb-3">Delivery details</h2>
              {field('fullName', 'Full name', { autoComplete: 'name' })}
              {field('phone', 'Phone', { type: 'tel', autoComplete: 'tel' })}
              {field('address', 'Address', { autoComplete: 'street-address' })}
              <div className="row">
                <div className="col-sm-7">{field('city', 'City', { autoComplete: 'address-level2' })}</div>
                <div className="col-sm-5">{field('postalCode', 'Postal code', { autoComplete: 'postal-code' })}</div>
              </div>
            </section>

            <section className="se-panel se-panel-pad">
              <h2 className="h5 mb-3">Payment</h2>
              <div className="alert alert-info py-2 small" role="note">
                This is a simulated payment for demonstration. Use any card number with 13 to 19 digits, such as
                <code> 4242 4242 4242 4242</code>. The number <code>4000 0000 0000 0002</code> is always declined.
                Nothing is charged and card details are never stored.
              </div>
              <div className="d-flex flex-column gap-2 mb-3">
                <div className="form-check">
                  <input className="form-check-input" type="radio" id="pm-card" name="pm" checked={form.paymentMethod === 'CARD'}
                    onChange={() => setForm((f) => ({ ...f, paymentMethod: 'CARD' }))} />
                  <label className="form-check-label" htmlFor="pm-card">Card (simulated)</label>
                </div>
                <div className="form-check">
                  <input className="form-check-input" type="radio" id="pm-cod" name="pm" checked={form.paymentMethod === 'CASH_ON_DELIVERY'}
                    onChange={() => setForm((f) => ({ ...f, paymentMethod: 'CASH_ON_DELIVERY' }))} />
                  <label className="form-check-label" htmlFor="pm-cod">Cash on delivery</label>
                </div>
              </div>
              {form.paymentMethod === 'CARD' && (
                <>
                  <Field label="Card number" htmlFor="cardNumber" error={errors.cardNumber}>
                    <input id="cardNumber" className="form-control" inputMode="numeric" autoComplete="cc-number"
                      placeholder="4242 4242 4242 4242" value={form.cardNumber}
                      onChange={setFormatted('cardNumber', groupCard)} />
                  </Field>
                  <div className="row">
                    <div className="col-6">
                      <Field label="Expiry (MM/YY)" htmlFor="cardExpiry" error={errors.cardExpiry}>
                        <input id="cardExpiry" className="form-control" inputMode="numeric" autoComplete="cc-exp"
                          placeholder="08/29" value={form.cardExpiry} onChange={setFormatted('cardExpiry', formatExpiry)} />
                      </Field>
                    </div>
                    <div className="col-6">
                      <Field label="Security code" htmlFor="cardCvv" error={errors.cardCvv}>
                        <input id="cardCvv" className="form-control" inputMode="numeric" autoComplete="cc-csc"
                          placeholder="123" maxLength={4} value={form.cardCvv}
                          onChange={setFormatted('cardCvv', (v) => v.replace(/\D/g, '').slice(0, 4))} />
                      </Field>
                    </div>
                  </div>
                </>
              )}
            </section>
          </div>

          <div className="col-lg-5">
            <aside className="se-panel se-panel-pad position-sticky" style={{ top: 16 }}>
              <h2 className="h5">Your order</h2>
              <ul className="list-unstyled mt-3">
                {cart.items.map((i) => (
                  <li key={i.id} className="d-flex justify-content-between gap-3 mb-2">
                    <span>{i.name} <span className="text-secondary">× {i.quantity}</span></span>
                    <span>{formatMoney(i.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <hr />
              <div className="d-flex justify-content-between"><span>Delivery</span><span>Free</span></div>
              <div className="d-flex justify-content-between fs-5 fw-bold mt-2"><span>Total</span><span>{formatMoney(cart.subtotal)}</span></div>
              <button className="btn btn-primary btn-lg w-100 mt-3" type="submit" disabled={submitting}>
                {submitting ? 'Placing order...' : form.paymentMethod === 'CARD' ? `Pay ${formatMoney(cart.subtotal)}` : 'Place order'}
              </button>
              <Link to="/cart" className="btn btn-link w-100 mt-1">Back to cart</Link>
            </aside>
          </div>
        </div>
      </form>
    </div>
  );
}
