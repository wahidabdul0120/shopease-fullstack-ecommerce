import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAsync } from '../utils/useAsync.js';
import { ErrorAlert, Loading, StatusBadge } from '../components/Ui.jsx';
import { formatDateTime, formatMoney } from '../utils/format.js';

export default function Dashboard() {
  const { data, loading, error, reload } = useAsync(() => api.get('/admin/dashboard'), []);
  if (loading) return <Loading label="Loading dashboard" />;
  if (error) return <ErrorAlert error={error} onRetry={reload} />;

  const stats = [
    { label: 'Revenue (excluding cancelled)', value: formatMoney(data.totalRevenue), icon: 'bi-cash-coin' },
    { label: 'Orders', value: data.totalOrders, icon: 'bi-receipt' },
    { label: 'Active products', value: data.totalProducts, icon: 'bi-box-seam' },
    { label: 'Customers', value: data.totalCustomers, icon: 'bi-people' },
  ];

  return (
    <>
      <h1 className="h3 mb-4">Dashboard</h1>
      <div className="row g-3 mb-4">
        {stats.map((s) => (
          <div className="col-6 col-xl-3" key={s.label}>
            <div className="se-panel se-stat h-100">
              <i className={`bi ${s.icon} text-secondary`} aria-hidden="true" />
              <div className="value">{s.value}</div>
              <div className="label small">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-4">
        <div className="col-xl-7">
          <div className="se-panel se-panel-pad h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 mb-0">Recent orders</h2>
              <Link to="/admin/orders">View all</Link>
            </div>
            {data.recentOrders.length === 0 ? <p className="text-secondary mb-0">No orders yet.</p> : (
              <div className="se-table-wrap">
                <table className="table se-table mb-0">
                  <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th className="text-end">Total</th></tr></thead>
                  <tbody>
                    {data.recentOrders.map((o) => (
                      <tr key={o.id}>
                        <td>#{o.id}<div className="small text-secondary">{formatDateTime(o.createdAt)}</div></td>
                        <td>{o.customerName}</td>
                        <td><StatusBadge status={o.status} /></td>
                        <td className="text-end">{formatMoney(o.totalAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        <div className="col-xl-5">
          <div className="se-panel se-panel-pad mb-4">
            <h2 className="h5 mb-3">Orders by status</h2>
            <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
              {Object.entries(data.ordersByStatus).map(([status, count]) => (
                <li key={status} className="d-flex justify-content-between align-items-center">
                  <StatusBadge status={status} /><span className="fw-semibold">{count}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="se-panel se-panel-pad">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 mb-0">Low stock</h2>
              <Link to="/admin/products">Manage</Link>
            </div>
            {data.lowStockProducts.length === 0 ? <p className="text-secondary mb-0">Everything is well stocked.</p> : (
              <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
                {data.lowStockProducts.map((p) => (
                  <li key={p.id} className="d-flex justify-content-between gap-2">
                    <span>{p.name}</span>
                    <span className={p.stock === 0 ? 'se-out' : 'se-low'}>{p.stock === 0 ? 'Sold out' : `${p.stock} left`}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
