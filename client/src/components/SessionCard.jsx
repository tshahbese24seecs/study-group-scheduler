import { formatDate, formatTime, getWeekday } from '../utils/format.js';

/**
 * props:
 *   session           — SessionDTO from the server
 *   actions           — { join, leave, joinWaitlist, leaveWaitlist, remove }
 *   busy              — true when a request involving this card is in flight
 *   onEdit(session)   — open the edit form
 *   onRequireLogin()  — called when a logged-out user clicks a join button
 *   loggedIn          — boolean
 */
export default function SessionCard({
  session,
  actions,
  busy,
  onEdit,
  onRequireLogin,
  loggedIn
}) {
  const v = session.viewer || {};

  function renderPrimary() {
    if (!loggedIn) {
      return (
        <button type="button" className="btn btn-primary" onClick={onRequireLogin}>
          Log in to join
        </button>
      );
    }
    if (v.isOrganizer) {
      return <span className="badge badge--organizer">You organise this</span>;
    }
    if (v.hasJoined) {
      return (
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => actions.leave(session)}
          disabled={busy}
          aria-label={`Leave ${session.topic}`}
        >
          Leave
        </button>
      );
    }
    if (v.onWaitlist) {
      return (
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => actions.leaveWaitlist(session)}
          disabled={busy}
          aria-label={`Leave waitlist for ${session.topic}`}
        >
          Leave waitlist (#{v.waitlistPosition})
        </button>
      );
    }
    if (session.isFull) {
      return (
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => actions.joinWaitlist(session)}
          disabled={busy}
          aria-label={`Join waitlist for ${session.topic}`}
        >
          Join waitlist
        </button>
      );
    }
    return (
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => actions.join(session)}
        disabled={busy}
        aria-label={`Join ${session.topic}`}
      >
        Join
      </button>
    );
  }

  return (
    <article className={`session-card ${session.isFull ? 'session-card--full' : ''}`}>
      <h3 className="session-card__title">{session.topic}</h3>
      <span className="session-card__badge">
        {session.courseCode}
        {session.courseName ? ` — ${session.courseName}` : ''}
      </span>
      {session.isFull && <span className="session-card__badge">Full</span>}

      <div className="session-card__meta">
        <span>
          {getWeekday(session.date)}, {formatDate(session.date)}
        </span>
        <span>
          {formatTime(session.start)} – {formatTime(session.end)}
        </span>
        <span>Location: {session.location}</span>
        <span>Organizer: {session.organizer?.name ?? 'Unknown'}</span>
        <span>
          {session.attendeeCount} of {session.capacity} spots taken
        </span>
        {session.waitlistCount > 0 && (
          <span className="badge badge--waitlist">
            {session.waitlistCount} on waitlist
          </span>
        )}
      </div>

      <div className="session-card__actions">
        {renderPrimary()}
        {v.canEdit && (
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onEdit(session)}
              disabled={busy}
              aria-label={`Edit ${session.topic}`}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => actions.remove(session)}
              disabled={busy}
              aria-label={`Delete ${session.topic}`}
            >
              Delete
            </button>
          </>
        )}
      </div>
    </article>
  );
}
