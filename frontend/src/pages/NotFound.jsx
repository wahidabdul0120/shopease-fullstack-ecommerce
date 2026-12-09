import { Link } from 'react-router-dom';
import { EmptyState } from '../components/Ui.jsx';

export default function NotFound() {
  return (
    <div className="container py-5">
      <EmptyState icon="bi-compass" title="That page does not exist">
        The link may be out of date.
        <div className="mt-3"><Link className="btn btn-primary" to="/">Go to the shop</Link></div>
      </EmptyState>
    </div>
  );
}
