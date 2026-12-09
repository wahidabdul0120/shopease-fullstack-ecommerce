import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Field } from '../components/Ui.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u = await login(email, password);
      navigate(from === '/' && u.role === 'ADMIN' ? '/admin' : from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container py-5" style={{ maxWidth: 460 }}>
      <h1 className="h3 mb-4">Sign in</h1>
      <form className="se-panel se-panel-pad" onSubmit={submit}>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <Field label="Email" htmlFor="email">
          <input id="email" type="email" className="form-control" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </Field>
        <Field label="Password" htmlFor="password">
          <input id="password" type="password" className="form-control" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <button className="btn btn-primary w-100" type="submit" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
        <div className="small text-secondary mt-3">
          Local demo accounts: <code>admin@shopease.local</code> / <code>Admin@12345</code> and{' '}
          <code>user@shopease.local</code> / <code>User@12345</code>
          <div className="mt-2">
            <button type="button" className="btn btn-sm btn-outline-secondary me-2"
              onClick={() => { setEmail('user@shopease.local'); setPassword('User@12345'); }}>Fill customer</button>
            <button type="button" className="btn btn-sm btn-outline-secondary"
              onClick={() => { setEmail('admin@shopease.local'); setPassword('Admin@12345'); }}>Fill admin</button>
          </div>
        </div>
      </form>
      <p className="mt-3 text-center">New here? <Link to="/register" state={{ from }}>Create an account</Link></p>
    </div>
  );
}
