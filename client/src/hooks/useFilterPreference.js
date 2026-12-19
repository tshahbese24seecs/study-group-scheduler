import { useEffect, useState } from 'react';

const STORAGE_KEY = 'sgs_filters';

const defaults = { course: '', day: '', q: '', hideFull: false };

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return { ...defaults, course: parsed.course || '', day: parsed.day || '' };
  } catch {
    return defaults;
  }
}

export function useFilterPreference() {
  const [filters, setFilters] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ course: filters.course, day: filters.day })
      );
    } catch {
      /* storage unavailable */
    }
  }, [filters.course, filters.day]);

  return [filters, setFilters];
}
