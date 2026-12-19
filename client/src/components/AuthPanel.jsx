import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useStatus } from '../context/StatusContext.jsx';
import { ApiError } from '../api/client.js';

export default function AuthPanel({ onDone }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const { login, register } = useAuth();
  const { notify } = useStatus();

  function switchMode(next) {
    setMode(next);
    setFieldErrors({});
    setFormError('');
  }

  async function onSubmit(e) {
    e.preventDefault();
    setFieldErrors({});
    setFormError('');

    if (mode === 'register' && password !== confirm) {
      setFieldErrors({ confirm: 'Passwords do not match.' });
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await login(username, password);
        notify('Logged in.', 'success');
      } else {
        await register(name, username, password);
        notify('Account created.', 'success');
      }
      onDone?.();
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        setFieldErrors(err.fields);
      }
      setFormError(err.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-panel">
      <h2>{mode === 'login' ? 'Log in' : 'Create an account'}</h2>

      <form className="propose-form" onSubmit={onSubmit} noValidate>
        {mode === 'register' && (
          <div className="form-group">
            <label htmlFor="auth-name">Name</label>
            <input
              id="auth-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={fieldErrors.name ? 'invalid' : ''}
              aria-invalid={!!fieldErrors.name}
              required
              minLength={2}
              maxLength={40}
              autoComplete="name"
            />
            {fieldErrors.name && <span className="error-message">{fieldErrors.name}</span>}
          </div>
        )}
        <div className="form-group">
          <label htmlFor="auth-username">Username</label>
          <input
            id="auth-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={fieldErrors.username ? 'invalid' : ''}
            aria-invalid={!!fieldErrors.username}
            required
            pattern="[a-zA-Z0-9_]{3,20}"
            autoComplete="username"
          />
          {fieldErrors.username && <span className="error-message">{fieldErrors.username}</span>}
        </div>
        <div className="form-group">
          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={fieldErrors.password ? 'invalid' : ''}
            aria-invalid={!!fieldErrors.password}
            required
            minLength={8}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
          {fieldErrors.password && <span className="error-message">{fieldErrors.password}</span>}
        </div>
        {mode === 'register' && (
          <div className="form-group">
            <label htmlFor="auth-confirm">Confirm password</label>
            <input
              id="auth-confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={fieldErrors.confirm ? 'invalid' : ''}
              aria-invalid={!!fieldErrors.confirm}
              required
              minLength={8}
              autoComplete="new-password"
            />
            {fieldErrors.confirm && <span className="error-message">{fieldErrors.confirm}</span>}
          </div>
        )}

        {formError && <p className="form-error">{formError}</p>}

        <button type="submit" className="submit-btn" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
        </button>
      </form>

      <p className="auth-switch">
        {mode === 'login' ? (
          <>
            New here?{' '}
            <button type="button" className="link-btn" onClick={() => switchMode('register')}>
              Create an account
            </button>
          </>
        ) : (
          <>
            Already have an account?{' '}
            <button type="button" className="link-btn" onClick={() => switchMode('login')}>
              Log in
            </button>
          </>
        )}
      </p>
    </section>
  );
}
