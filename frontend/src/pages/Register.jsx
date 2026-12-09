import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Field } from '../components/Ui.jsx';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setError('');
    setBusy(true);
    try {
      await register(form.fullName, form.email, form.password);
      navigate(from, { replace: true });
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const input = (id, label, props) => (
    <Field label={label} htmlFor={id} error={errors[id]}>
      <input id={id} className={`form-control${errors[id] ? ' is-invalid' : ''}`} value={form[id]} onChange={set(id)} required {...props} />
    </Field>
  );

  return (
    <div className="container py-5" style={{ maxWidth: 460 }}>
      <h1 className="h3 mb-4">Create your account</h1>
      <form className="se-panel se-panel-pad" onSubmit={submit} noValidate>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {input('fullName', 'Full name', { autoComplete: 'name', autoFocus: true })}
        {input('email', 'Email', { type: 'email', autoComplete: 'email' })}
        <Field label="Password" htmlFor="password" error={errors.password} hint="At least 8 characters.">
          <input id="password" type="password" className={`form-control${errors.password ? ' is-invalid' : ''}`}
            autoComplete="new-password" minLength={8} value={form.password} onChange={set('password')} required />
        </Field>
        <button className="btn btn-primary w-100" type="submit" disabled={busy}>{busy ? 'Creating account...' : 'Create account'}</button>
      </form>
      <p className="mt-3 text-center">Already registered? <Link to="/login" state={{ from }}>Sign in</Link></p>
    </div>
  );
}
