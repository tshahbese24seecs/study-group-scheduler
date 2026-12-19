import { useMemo } from 'react';
import FilterBar from './FilterBar.jsx';
import SessionList from './SessionList.jsx';
import { useFilterPreference } from '../hooks/useFilterPreference.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { useSessions } from '../hooks/useSessions.js';
import { useSessionActions } from '../hooks/useSessionActions.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function BrowseView({ courses, version, onEdit, onRequireLogin, onChanged }) {
  const [filters, setFilters] = useFilterPreference();
  const debouncedQ = useDebouncedValue(filters.q, 300);

  const params = useMemo(
    () => ({
      course: filters.course,
      day: filters.day,
      q: debouncedQ,
      hideFull: filters.hideFull
    }),
    [filters.course, filters.day, debouncedQ, filters.hideFull]
  );

  const { sessions, count, total, status, error } = useSessions(params, version);
  const actions = useSessionActions(onChanged);
  const { user } = useAuth();

  return (
    <section className="browse-view" aria-labelledby="browse-heading">
      <h2 id="browse-heading">Browse</h2>
      <FilterBar courses={courses} filters={filters} onChange={setFilters} />
      {status === 'success' && (
        <p className="results-count">
          Showing {count} of {total} sessions
        </p>
      )}
      <SessionList
        status={status}
        error={error}
        sessions={sessions}
        onRetry={onChanged}
        cardProps={{
          actions,
          onEdit,
          onRequireLogin,
          loggedIn: !!user,
          busyId: actions.busyId
        }}
      />
    </section>
  );
}
