import { useAuth } from '../context/AuthContext.jsx';
import { useStatus } from '../context/StatusContext.jsx';

export default function Header({ onShowAuth }) {
  const { user, logout } = useAuth();
  const { notify } = useStatus();

  async function handleLogout() {
    await logout();
    notify('Logged out.', 'success');
  }

  return (
    <header className="app-header">
      <h1 className="app-title">Study Group Scheduler</h1>
      <div className="header-actions">
        {user ? (
          <>
            <span className="user-greeting">
              Signed in as <strong>{user.name}</strong>
              {user.role === 'admin' && <span className="badge badge--admin">Admin</span>}
            </span>
            <button type="button" className="btn btn-secondary" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onShowAuth}>
            Log in / Register
          </button>
        )}
      </div>
    </header>
  );
}
