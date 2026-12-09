import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAsync } from '../utils/useAsync.js';
import { EmptyState, ErrorAlert, Loading, StatusBadge } from '../components/Ui.jsx';
import { formatDate, formatMoney } from '../utils/format.js';

export default function Orders() {
  const { data, loading, error, reload } = useAsync(() => api.get('/orders'), []);

  return (
    <div className="container py-4">
      <h1 className="h3 mb-4">My orders</h1>
      <ErrorAlert error={error} onRetry={reload} />
      {loading && <Loading label="Loading your orders" />}
      {data && data.length === 0 && (
        <EmptyState icon="bi-receipt" title="No orders yet">
          When you place an order it will appear here.
          <div className="mt-3"><Link className="btn btn-primary" to="/">Start shopping</Link></div>
        </EmptyState>
      )}
      {data && data.length > 0 && (
        <div className="se-panel se-table-wrap">
          <table className="table se-table mb-0">
            <thead><tr><th>Order</th><th>Placed</th><th>Items</th><th>Status</th><th className="text-end">Total</th><th /></tr></thead>
            <tbody>
              {data.map((o) => (
                <tr key={o.id}>
                  <td className="fw-semibold">#{o.id}</td>
                  <td>{formatDate(o.createdAt)}</td>
                  <td>{o.itemCount}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td className="text-end">{formatMoney(o.totalAmount)}</td>
                  <td className="text-end"><Link to={`/orders/${o.id}`} className="btn btn-sm btn-outline-primary">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
