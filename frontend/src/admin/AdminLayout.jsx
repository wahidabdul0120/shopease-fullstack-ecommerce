import { NavLink, Outlet } from 'react-router-dom';

const LINKS = [
  { to: '/admin', label: 'Dashboard', icon: 'bi-speedometer2', end: true },
  { to: '/admin/products', label: 'Products', icon: 'bi-box-seam' },
  { to: '/admin/categories', label: 'Categories', icon: 'bi-tags' },
  { to: '/admin/orders', label: 'Orders', icon: 'bi-receipt' },
];

export default function AdminLayout() {
  return (
    <div className="container py-4">
      <div className="row g-4">
        <div className="col-lg-3 col-xl-2">
          <nav className="se-panel p-2 se-admin-nav d-flex flex-lg-column gap-1 overflow-auto" aria-label="Admin">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}>
                <i className={`bi ${l.icon}`} aria-hidden="true" />{l.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="col-lg-9 col-xl-10"><Outlet /></div>
      </div>
    </div>
  );
}
