import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useStatus } from '../context/StatusContext.jsx';
import { api } from '../api/client.js';

export default function Footer({ onReset }) {
  const { isAdmin } = useAuth();
  const { notify } = useStatus();
  const [busy, setBusy] = useState(false);

  async function handleReset() {
    if (!window.confirm('Reset all demo data (courses and sessions) to defaults?')) return;
    setBusy(true);
    try {
      const res = await api.admin.reset();
      notify(res.message || 'Demo data restored.', 'success');
      onReset?.();
    } catch (err) {
      notify(err.message || 'Reset failed.', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <footer className="app-footer">
      <p>
        <span>&copy; Study Group Scheduler</span>
        {isAdmin && (
          <button
            type="button"
            className="btn btn-secondary btn--small"
            onClick={handleReset}
            disabled={busy}
          >
            {busy ? 'Resetting…' : 'Reset Demo Data'}
          </button>
        )}
      </p>
    </footer>
  );
}
