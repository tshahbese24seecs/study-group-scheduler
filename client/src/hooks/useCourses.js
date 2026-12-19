import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

export function useCourses() {
  const [courses, setCourses] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'error'
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.courses.list();
        if (!cancelled) {
          setCourses(res.courses);
          setStatus('success');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err);
          setStatus('error');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { courses, status, error };
}
