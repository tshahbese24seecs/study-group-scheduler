import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const StatusContext = createContext(null);

export function StatusProvider({ children }) {
  const [state, setState] = useState({ message: '', type: 'info' });
  const timerRef = useRef(null);

  const clear = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setState({ message: '', type: 'info' });
  }, []);

  const notify = useCallback((message, type = 'info') => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setState({ message, type });
    timerRef.current = setTimeout(() => {
      setState({ message: '', type: 'info' });
      timerRef.current = null;
    }, 5000);
  }, []);

  useEffect(() => () => timerRef.current && clearTimeout(timerRef.current), []);

  return (
    <StatusContext.Provider value={{ status: state, notify, clear }}>
      {children}
    </StatusContext.Provider>
  );
}

export function useStatus() {
  const ctx = useContext(StatusContext);
  if (!ctx) throw new Error('useStatus must be inside StatusProvider');
  return ctx;
}
