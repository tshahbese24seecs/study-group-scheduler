import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../api/client.js';
import { useStatus } from '../context/StatusContext.jsx';
import { todayString, toMinutes } from '../utils/format.js';

const empty = {
  courseCode: '',
  topic: '',
  date: '',
  start: '',
  end: '',
  capacity: 4,
  location: ''
};

export default function SessionForm({ courses, session, onSaved, onCancel }) {
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const firstInvalidRef = useRef(null);
  const { notify } = useStatus();

  const isEdit = Boolean(session);

  useEffect(() => {
    if (session) {
      setValues({
        courseCode: session.courseCode,
        topic: session.topic,
        date: session.date,
        start: session.start,
        end: session.end,
        capacity: session.capacity,
        location: session.location
      });
    } else {
      setValues(empty);
    }
    setErrors({});
    setFormError('');
  }, [session]);

  function set(field, value) {
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) {
      setErrors((e) => {
        const n = { ...e };
        delete n[field];
        return n;
      });
    }
  }

  function clientValidate() {
    const e = {};
    if (!values.courseCode) e.courseCode = 'Course is required.';
    if (!values.topic.trim()) e.topic = 'Topic is required.';
    if (!values.date) e.date = 'Date is required.';
    if (!values.start) e.start = 'Start time is required.';
    if (!values.end) e.end = 'End time is required.';
    if (values.start && values.end && toMinutes(values.end) <= toMinutes(values.start)) {
      e.end = 'End time must be after start time.';
    }
    const cap = Number(values.capacity);
    if (!Number.isInteger(cap) || cap < 2 || cap > 12) {
      e.capacity = 'Capacity must be a whole number between 2 and 12.';
    }
    if (!values.location.trim()) e.location = 'Location is required.';
    return e;
  }

  async function onSubmit(ev) {
    ev.preventDefault();
    setFormError('');
    const localErrors = clientValidate();
    if (Object.keys(localErrors).length) {
      setErrors(localErrors);
      focusFirst(localErrors);
      return;
    }

    setBusy(true);
    try {
      const payload = { ...values, capacity: Number(values.capacity) };
      const res = isEdit
        ? await api.sessions.update(session.id, payload)
        : await api.sessions.create(payload);
      notify(res.message, 'success');
      onSaved?.(res.session);
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        setErrors(err.fields);
        focusFirst(err.fields);
      }
      setFormError(err.message || 'Please fix the errors above.');
    } finally {
      setBusy(false);
    }
  }

  function focusFirst(errs) {
    const order = ['courseCode', 'topic', 'date', 'start', 'end', 'capacity', 'location'];
    const first = order.find((k) => errs[k]);
    if (first && firstInvalidRef.current?.[first]) {
      firstInvalidRef.current[first].focus();
    }
  }

  const refs = {};
  firstInvalidRef.current = refs;

  return (
    <section className="propose-section">
      <h2>{isEdit ? 'Edit session' : 'Propose a study session'}</h2>

      <form className="propose-form" onSubmit={onSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="pf-course">Course</label>
          <select
            id="pf-course"
            ref={(el) => (refs.courseCode = el)}
            value={values.courseCode}
            onChange={(e) => set('courseCode', e.target.value)}
            className={errors.courseCode ? 'invalid' : ''}
            aria-invalid={!!errors.courseCode}
            required
          >
            <option value="">Select a course</option>
            {courses.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
          {errors.courseCode && <span className="error-message">{errors.courseCode}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="pf-topic">Topic</label>
          <input
            id="pf-topic"
            ref={(el) => (refs.topic = el)}
            type="text"
            maxLength={80}
            value={values.topic}
            onChange={(e) => set('topic', e.target.value)}
            className={errors.topic ? 'invalid' : ''}
            aria-invalid={!!errors.topic}
            required
          />
          {errors.topic && <span className="error-message">{errors.topic}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="pf-date">Date</label>
          <input
            id="pf-date"
            ref={(el) => (refs.date = el)}
            type="date"
            min={todayString()}
            value={values.date}
            onChange={(e) => set('date', e.target.value)}
            className={errors.date ? 'invalid' : ''}
            aria-invalid={!!errors.date}
            required
          />
          {errors.date && <span className="error-message">{errors.date}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="pf-start">Start time</label>
          <input
            id="pf-start"
            ref={(el) => (refs.start = el)}
            type="time"
            value={values.start}
            onChange={(e) => set('start', e.target.value)}
            className={errors.start ? 'invalid' : ''}
            aria-invalid={!!errors.start}
            required
          />
          {errors.start && <span className="error-message">{errors.start}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="pf-end">End time</label>
          <input
            id="pf-end"
            ref={(el) => (refs.end = el)}
            type="time"
            value={values.end}
            onChange={(e) => set('end', e.target.value)}
            className={errors.end ? 'invalid' : ''}
            aria-invalid={!!errors.end}
            required
          />
          {errors.end && <span className="error-message">{errors.end}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="pf-capacity">Capacity</label>
          <input
            id="pf-capacity"
            ref={(el) => (refs.capacity = el)}
            type="number"
            min={2}
            max={12}
            value={values.capacity}
            onChange={(e) => set('capacity', e.target.value)}
            className={errors.capacity ? 'invalid' : ''}
            aria-invalid={!!errors.capacity}
            required
          />
          {errors.capacity && <span className="error-message">{errors.capacity}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="pf-location">Location</label>
          <input
            id="pf-location"
            ref={(el) => (refs.location = el)}
            type="text"
            maxLength={60}
            value={values.location}
            onChange={(e) => set('location', e.target.value)}
            className={errors.location ? 'invalid' : ''}
            aria-invalid={!!errors.location}
            required
          />
          {errors.location && <span className="error-message">{errors.location}</span>}
        </div>

        {formError && <p className="form-error">{formError}</p>}

        <div className="form-actions">
          <button type="submit" className="submit-btn" disabled={busy}>
            {busy ? 'Saving…' : isEdit ? 'Update session' : 'Propose session'}
          </button>
          {isEdit && (
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
