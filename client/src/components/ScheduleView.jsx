import SessionList from './SessionList.jsx';
import { useSessions } from '../hooks/useSessions.js';
import { useSessionActions } from '../hooks/useSessionActions.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ScheduleView({ version, onEdit, onChanged }) {
  const { sessions, status, error } = useSessions({ mine: true }, version);
  const actions = useSessionActions(onChanged);
  const { user } = useAuth();

  const joined = sessions.filter((s) => s.viewer?.hasJoined || s.viewer?.isOrganizer);
  const waitlisted = sessions.filter((s) => s.viewer?.onWaitlist);

  return (
    <section className="schedule-view" aria-labelledby="schedule-heading">
      <h2 id="schedule-heading">My Schedule</h2>

      <div className="schedule-group">
        <h3>Joined</h3>
        <SessionList
          status={status}
          error={error}
          sessions={joined}
          emptyMessage="You haven't joined any sessions yet."
          onRetry={onChanged}
          cardProps={{
            actions,
            onEdit,
            loggedIn: !!user,
            busyId: actions.busyId
          }}
        />
      </div>

      {status === 'success' && waitlisted.length > 0 && (
        <div className="schedule-group">
          <h3>On the waitlist</h3>
          <SessionList
            status="success"
            sessions={waitlisted}
            onRetry={onChanged}
            cardProps={{
              actions,
              onEdit,
              loggedIn: !!user,
              busyId: actions.busyId
            }}
          />
        </div>
      )}
    </section>
  );
}
