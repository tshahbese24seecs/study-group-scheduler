import { useCallback, useState } from 'react';
import Header from './components/Header.jsx';
import Tabs from './components/Tabs.jsx';
import Footer from './components/Footer.jsx';
import StatusBanner from './components/StatusBanner.jsx';
import AuthPanel from './components/AuthPanel.jsx';
import BrowseView from './components/BrowseView.jsx';
import SessionForm from './components/SessionForm.jsx';
import ScheduleView from './components/ScheduleView.jsx';
import StatsView from './components/StatsView.jsx';
import LoginPrompt from './components/LoginPrompt.jsx';
import StateMessage from './components/StateMessage.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { useCourses } from './hooks/useCourses.js';

const TABS = [
  { id: 'browse', label: 'Browse' },
  { id: 'propose', label: 'Propose', auth: true },
  { id: 'schedule', label: 'My Schedule', auth: true },
  { id: 'stats', label: 'Stats' }
];

export default function App() {
  const [view, setView] = useState('browse');
  const [editing, setEditing] = useState(null);
  const [version, setVersion] = useState(0);
  const { user, status: authStatus } = useAuth();
  const { courses, status: coursesStatus, error: coursesError } = useCourses();

  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const goTo = useCallback(
    (name) => {
      setView(name);
      if (name !== 'propose') setEditing(null);
    },
    [setView]
  );

  const startEdit = useCallback((session) => {
    setEditing(session);
    setView('propose');
  }, []);

  const requireLogin = useCallback(() => {
    setView('auth');
  }, []);

  if (authStatus === 'loading' || coursesStatus === 'loading') {
    return (
      <>
        <Header onShowAuth={() => setView('auth')} />
        <main className="app-main">
          <StateMessage variant="loading" message="Loading…" />
        </main>
      </>
    );
  }

  if (coursesStatus === 'error') {
    return (
      <>
        <Header onShowAuth={() => setView('auth')} />
        <main className="app-main">
          <StateMessage
            variant="error"
            message={coursesError?.message || 'Failed to load courses.'}
            onRetry={() => window.location.reload()}
          />
        </main>
      </>
    );
  }

  return (
    <>
      <Header onShowAuth={() => setView('auth')} />
      <Tabs tabs={TABS} current={view === 'auth' ? null : view} onChange={goTo} />
      <main className="app-main">
        <StatusBanner />

        {view === 'auth' && <AuthPanel onDone={() => goTo('browse')} />}

        {view === 'browse' && (
          <BrowseView
            courses={courses}
            version={version}
            onEdit={startEdit}
            onRequireLogin={requireLogin}
            onChanged={bump}
          />
        )}

        {view === 'propose' && !user && (
          <LoginPrompt
            message="Please log in to propose a session."
            onLogin={() => setView('auth')}
          />
        )}
        {view === 'propose' && user && (
          <SessionForm
            courses={courses}
            session={editing}
            onSaved={() => {
              bump();
              setEditing(null);
              goTo('browse');
            }}
            onCancel={() => {
              setEditing(null);
              goTo('browse');
            }}
          />
        )}

        {view === 'schedule' && !user && (
          <LoginPrompt
            message="Please log in to see your schedule."
            onLogin={() => setView('auth')}
          />
        )}
        {view === 'schedule' && user && (
          <ScheduleView version={version} onEdit={startEdit} onChanged={bump} />
        )}

        {view === 'stats' && <StatsView version={version} />}
      </main>
      <Footer onReset={bump} />
    </>
  );
}
