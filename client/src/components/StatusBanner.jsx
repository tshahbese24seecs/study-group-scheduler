import { useStatus } from '../context/StatusContext.jsx';

export default function StatusBanner() {
  const { status } = useStatus();
  const typeClass =
    status.type === 'success'
      ? 'status--success'
      : status.type === 'error'
        ? 'status--error'
        : '';
  return (
    <div
      className={`status-region ${typeClass}`}
      role="status"
      aria-live="polite"
    >
      {status.message}
    </div>
  );
}
