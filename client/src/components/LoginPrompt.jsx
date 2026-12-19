export default function LoginPrompt({ message, onLogin }) {
  return (
    <div className="state-message">
      <p className="empty-schedule-message">{message}</p>
      <button type="button" className="btn btn-primary" onClick={onLogin}>
        Log in
      </button>
    </div>
  );
}
