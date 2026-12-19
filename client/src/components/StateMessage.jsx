export default function StateMessage({ variant = 'empty', message, onRetry }) {
  return (
    <div className="state-message" data-variant={variant}>
      <p className="empty-schedule-message">{message}</p>
      {variant === 'error' && onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
