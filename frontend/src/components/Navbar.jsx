import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { cart, clearLocal } = useCart();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false); };
    const esc = (e) => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, []);

  function signOut() {
    setMenu(false);
    logout();
    clearLocal();
    navigate('/');
  }

  return (
    <header className="se-nav">
      <nav className="container d-flex align-items-center flex-wrap py-2" aria-label="Main">
        <Link to="/" className="brand me-4"><i className="bi bi-bag-heart-fill me-2" aria-hidden="true" />ShopEase</Link>

        <button className="btn btn-outline-light d-md-none ms-auto" type="button" aria-expanded={open}
          aria-label="Toggle navigation" onClick={() => setOpen((v) => !v)}>
          <i className={`bi ${open ? 'bi-x-lg' : 'bi-list'}`} aria-hidden="true" />
        </button>

        <div className={`${open ? 'd-flex' : 'd-none'} d-md-flex flex-column flex-md-row align-items-md-center flex-grow-1 gap-1 w-100 w-md-auto mt-2 mt-md-0`}
          onClick={() => setOpen(false)}>
          <NavLink to="/" end className="nav-link">Shop</NavLink>
          {user && <NavLink to="/orders" className="nav-link">My orders</NavLink>}
          {isAdmin && <NavLink to="/admin" className="nav-link">Admin</NavLink>}

          <div className="ms-md-auto d-flex align-items-center gap-2 mt-2 mt-md-0">
            {user && (
              <Link to="/cart" className="nav-link position-relative" aria-label={`Cart, ${cart.totalItems} items`}>
                <i className="bi bi-bag fs-5" aria-hidden="true" />
                {cart.totalItems > 0 && <span className="se-cart-badge">{cart.totalItems}</span>}
              </Link>
            )}
            {user ? (
              <div className="position-relative" ref={menuRef} onClick={(e) => e.stopPropagation()}>
                <button type="button" className="btn btn-outline-light btn-sm" aria-expanded={menu}
                  onClick={() => setMenu((v) => !v)}>
                  <i className="bi bi-person-circle me-2" aria-hidden="true" />{user.fullName.split(' ')[0]}
                </button>
                {menu && (
                  <div className="se-menu" role="menu">
                    <div className="px-2 py-1 small text-secondary">{user.email}</div>
                    <Link to="/orders" role="menuitem" onClick={() => setMenu(false)}><i className="bi bi-receipt" />My orders</Link>
                    {isAdmin && <Link to="/admin" role="menuitem" onClick={() => setMenu(false)}><i className="bi bi-speedometer2" />Admin dashboard</Link>}
                    <button type="button" role="menuitem" onClick={signOut}><i className="bi bi-box-arrow-right" />Sign out</button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-light btn-sm">Sign in</Link>
                <Link to="/register" className="btn btn-accent btn-sm">Create account</Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
