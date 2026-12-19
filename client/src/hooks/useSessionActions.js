import { useCallback, useState } from 'react';
import { api, ApiError } from '../api/client.js';
import { useStatus } from '../context/StatusContext.jsx';

export function useSessionActions(onChanged) {
  const { notify } = useStatus();
  const [busyId, setBusyId] = useState(null);

  const run = useCallback(
    async (id, fn, extraOnError) => {
      setBusyId(id);
      try {
        const res = await fn();
        if (res?.message) notify(res.message, 'success');
        onChanged?.();
        return res;
      } catch (err) {
        if (extraOnError) extraOnError(err);
        notify(err.message || 'Something went wrong.', 'error');
        throw err;
      } finally {
        setBusyId(null);
      }
    },
    [notify, onChanged]
  );

  const join = useCallback(
    async (session) => {
      try {
        return await run(session.id, () => api.sessions.join(session.id));
      } catch (err) {
        if (err instanceof ApiError && err.code === 'SESSION_FULL') {
          // Offer the waitlist in the next click.
        }
        return null;
      }
    },
    [run]
  );

  const leave = useCallback((session) => run(session.id, () => api.sessions.leave(session.id)).catch(() => null), [run]);
  const joinWaitlist = useCallback(
    (session) => run(session.id, () => api.sessions.joinWaitlist(session.id)).catch(() => null),
    [run]
  );
  const leaveWaitlist = useCallback(
    (session) => run(session.id, () => api.sessions.leaveWaitlist(session.id)).catch(() => null),
    [run]
  );

  const remove = useCallback(
    async (session) => {
      if (!window.confirm(`Delete "${session.topic}"? This cannot be undone.`)) return null;
      try {
        await run(session.id, () => api.sessions.remove(session.id));
        notify(`Deleted "${session.topic}".`, 'success');
      } catch {
        /* notified already */
      }
      return null;
    },
    [run, notify]
  );

  return { join, leave, joinWaitlist, leaveWaitlist, remove, busyId };
}
