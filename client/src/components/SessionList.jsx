import SessionCard from './SessionCard.jsx';
import StateMessage from './StateMessage.jsx';

export default function SessionList({
  status,
  error,
  sessions,
  emptyMessage = 'No sessions match your filters.',
  onRetry,
  cardProps
}) {
  if (status === 'loading') {
    return <StateMessage variant="loading" message="Loading…" />;
  }
  if (status === 'error') {
    return (
      <StateMessage
        variant="error"
        message={error?.message || 'Failed to load sessions.'}
        onRetry={onRetry}
      />
    );
  }
  if (!sessions.length) {
    return <StateMessage variant="empty" message={emptyMessage} />;
  }
  return (
    <div className="session-cards">
      {sessions.map((s) => (
        <SessionCard
          key={s.id}
          session={s}
          {...cardProps}
          busy={cardProps.busyId === s.id}
        />
      ))}
    </div>
  );
}
