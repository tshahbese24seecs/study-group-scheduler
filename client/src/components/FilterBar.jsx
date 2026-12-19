import { WEEKDAYS } from '../utils/format.js';

export default function FilterBar({ courses, filters, onChange }) {
  function set(name, value) {
    onChange({ ...filters, [name]: value });
  }
  return (
    <div className="filter-area" id="filter-area">
      <div className="filter-field">
        <label htmlFor="filter-course">Course</label>
        <select
          id="filter-course"
          value={filters.course}
          onChange={(e) => set('course', e.target.value)}
        >
          <option value="">All Courses</option>
          {courses.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="filter-day">Day of Week</label>
        <select id="filter-day" value={filters.day} onChange={(e) => set('day', e.target.value)}>
          <option value="">All Days</option>
          {WEEKDAYS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="filter-keyword">Keyword</label>
        <input
          id="filter-keyword"
          type="search"
          value={filters.q}
          onChange={(e) => set('q', e.target.value)}
          placeholder="Topic, location, organizer…"
        />
      </div>

      <div className="filter-field filter-checkbox">
        <input
          id="filter-hide-full"
          type="checkbox"
          checked={!!filters.hideFull}
          onChange={(e) => set('hideFull', e.target.checked)}
        />
        <label htmlFor="filter-hide-full">Hide full groups</label>
      </div>
    </div>
  );
}
