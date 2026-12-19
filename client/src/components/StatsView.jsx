import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import StateMessage from './StateMessage.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function StatsView({ version }) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const { user } = useAuth();

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading', data: null, error: null });
    (async () => {
      try {
        const data = await api.stats.get();
        if (!cancelled) setState({ status: 'success', data, error: null });
      } catch (err) {
        if (!cancelled) setState({ status: 'error', data: null, error: err });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [version]);

  if (state.status === 'loading') return <StateMessage variant="loading" message="Loading stats…" />;
  if (state.status === 'error') {
    return <StateMessage variant="error" message={state.error?.message || 'Failed to load stats.'} />;
  }
  const { totals, perCourse, mine } = state.data;
  if (!totals.totalSessions) {
    return <StateMessage variant="empty" message="No upcoming sessions yet. Propose one!" />;
  }

  return (
    <section className="stats-view" aria-labelledby="stats-heading">
      <h2 id="stats-heading">Stats</h2>

      <div className="stats-grid">
        <div className="stat-tile">
          <div className="stat-tile__value">{totals.totalSessions}</div>
          <div className="stat-tile__label">Upcoming sessions</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile__value">
            {totals.seatsTaken}
            <span className="stat-tile__divider">/</span>
            {totals.seats}
          </div>
          <div className="stat-tile__label">Seats filled</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile__value">{totals.fillRate}%</div>
          <div className="stat-tile__label">Average fill rate</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile__value">{totals.busiestDay || '—'}</div>
          <div className="stat-tile__label">Busiest day</div>
        </div>
      </div>

      <h3>By course</h3>
      <table className="stats-table">
        <thead>
          <tr>
            <th scope="col">Course</th>
            <th scope="col">Sessions</th>
            <th scope="col">Seats filled</th>
            <th scope="col">Waitlisted</th>
            <th scope="col">Fill</th>
          </tr>
        </thead>
        <tbody>
          {perCourse.map((c) => (
            <tr key={c.courseCode}>
              <td>
                <strong>{c.courseCode}</strong>
                {c.courseName && <div className="stats-table__sub">{c.courseName}</div>}
              </td>
              <td>{c.sessions}</td>
              <td>
                {c.seatsTaken} / {c.seats}
              </td>
              <td>{c.waitlisted}</td>
              <td>
                <div className="fill-bar" aria-label={`${c.fillRate}% full`}>
                  <div className="fill-bar__value" style={{ width: `${c.fillRate}%` }} />
                </div>
                <span className="fill-bar__text">{c.fillRate}%</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {user && mine && (
        <>
          <h3>Your activity</h3>
          <p>
            Joined: <strong>{mine.joined}</strong> · Organising:{' '}
            <strong>{mine.organizing}</strong> · On waitlist:{' '}
            <strong>{mine.waitlisted}</strong>
          </p>
        </>
      )}
    </section>
  );
}
