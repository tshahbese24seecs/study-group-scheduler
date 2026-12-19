import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

export function useSessions(params, version = 0) {
  const [state, setState] = useState({
    sessions: [],
    count: 0,
    total: 0,
    status: 'loading',
    error: null
  });

  const key = JSON.stringify(params || {});

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, status: 'loading', error: null }));
    (async () => {
      try {
        const res = await api.sessions.list(params);
        if (!cancelled) {
          setState({
            sessions: res.sessions,
            count: res.count,
            total: res.total,
            status: 'success',
            error: null
          });
        }
      } catch (err) {
        if (!cancelled) {
          setState((s) => ({ ...s, status: 'error', error: err }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  return state;
}
