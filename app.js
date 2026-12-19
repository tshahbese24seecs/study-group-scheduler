'use strict';

/* ==========================================================================
   1.  Configuration and State
   ========================================================================== */
const API = 'api/sessions.php';

const state = {
  sessions: [],       // All sessions from the server
  currentUser: '',    // Name from PHP session
  editId: null        // Session id being edited (null = create mode)
};

let statusTimer = null;

/* ==========================================================================
   2.  Pure Helpers (kept from Assignment 1)
   ========================================================================== */
// Converts "HH:MM" to minutes since midnight.
function toMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

// Formats "HH:MM" into 12-hour display like "6:00 PM".
function formatTime(t) {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

// Formats "YYYY-MM-DD" into "Wed, 18 Nov".
function formatDate(d) {
  const [y, mo, da] = d.split('-').map(Number);
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const dt = new Date(y, mo - 1, da);
  return `${days[dt.getDay()]}, ${da} ${months[mo - 1]}`;
}

// Returns full weekday name from "YYYY-MM-DD" (timezone-safe).
function getWeekday(d) {
  const [y, m, da] = d.split('-').map(Number);
  return ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date(y, m - 1, da).getDay()];
}

// Looks up course label from the filter-course <select> options.
function getCourseLabel(code) {
  const opt = document.querySelector(`#filter-course option[value="${CSS.escape(code)}"]`);
  return opt ? opt.textContent : code;
}

// True when attendees.length >= capacity.
function isFull(s) { return s.attendee_count >= s.capacity; }

// True when trimmed name is in the attendees array.
function hasJoined(s, name) {
  if (!name) return false;
  const n = name.trim().toLowerCase();
  return s.attendees.some(a => a.trim().toLowerCase() === n);
}

/* ==========================================================================
   3.  CSRF Token
   ========================================================================== */
function getCsrfToken() {
  return document.querySelector('meta[name="csrf-token"]')?.content || '';
}

/* ==========================================================================
   4.  API Layer  (fetch + async/await)
   ========================================================================== */
// Fetches all sessions from the server.
async function loadSessions() {
  const res = await fetch(API);
  if (!res.ok) throw new Error('Failed to load sessions');
  const data = await res.json();
  state.sessions = data.sessions;
  state.currentUser = data.currentUser;
  return data;
}

// Sends a POST action to the API with CSRF protection.
async function apiPost(action, payload = {}) {
  const res = await fetch(API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-TOKEN': getCsrfToken()
    },
    body: JSON.stringify({ action, ...payload })
  });
  let json;
  try {
    json = await res.json();
  } catch {
    throw new Error('The server returned an invalid response.');
  }
  if (!res.ok) {
    if (json.errors) {
      const err = new Error('Validation failed');
      err.fieldErrors = json.errors;
      throw err;
    }
    throw new Error(json.error || 'Request failed');
  }
  return json;
}

/* ==========================================================================
   5.  Status Feedback
   ========================================================================== */
// Displays a timed status message in the aria-live region.
function showStatus(message, type) {
  const el = document.getElementById('status-region');
  if (!el) return;
  if (statusTimer) { clearTimeout(statusTimer); statusTimer = null; }
  el.textContent = message;
  el.classList.remove('status--success', 'status--error');
  if (type === 'success') el.classList.add('status--success');
  else if (type === 'error') el.classList.add('status--error');
  statusTimer = setTimeout(() => {
    el.textContent = '';
    el.classList.remove('status--success', 'status--error');
    statusTimer = null;
  }, 5000);
}

// Shows a loading placeholder inside a container.
function showLoading(container) {
  container.textContent = '';
  const p = document.createElement('p');
  p.className = 'empty-schedule-message';
  p.textContent = 'Loading…';
  container.appendChild(p);
}

/* ==========================================================================
   6.  Session Card Rendering
   ========================================================================== */
// Builds a session card article element from server data.
function createSessionCard(session) {
  const card = document.createElement('article');
  card.className = 'session-card' + (isFull(session) ? ' session-card--full' : '');

  const title = document.createElement('h3');
  title.className = 'session-card__title';
  title.textContent = session.topic;
  card.appendChild(title);

  const badge = document.createElement('span');
  badge.className = 'session-card__badge';
  badge.textContent = getCourseLabel(session.course_code);
  card.appendChild(badge);

  if (isFull(session)) {
    const fb = document.createElement('span');
    fb.className = 'session-card__badge';
    fb.textContent = 'Full';
    card.appendChild(fb);
  }

  const meta = document.createElement('div');
  meta.className = 'session-card__meta';
  const lines = [
    `${getWeekday(session.session_date)}, ${formatDate(session.session_date)}`,
    `${formatTime(session.start_time)} – ${formatTime(session.end_time)}`,
    `Location: ${session.location}`,
    `Organizer: ${session.organizer}`,
    `${session.attendee_count} of ${session.capacity} spots taken`
  ];
  lines.forEach(text => {
    const span = document.createElement('span');
    span.textContent = text;
    meta.appendChild(span);
  });
  card.appendChild(meta);

  // Action buttons
  const actions = document.createElement('div');
  actions.className = 'session-card__actions';
  const isOrganizer = state.currentUser &&
    session.organizer.trim().toLowerCase() === state.currentUser.trim().toLowerCase();
  const joined = hasJoined(session, state.currentUser);
  const full = isFull(session);

  if (joined) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-secondary';
    btn.textContent = 'Leave';
    btn.dataset.id = session.id;
    btn.dataset.action = 'leave';
    btn.setAttribute('aria-label', `Leave ${session.topic}`);
    if (isOrganizer) btn.disabled = true;
    actions.appendChild(btn);
  } else {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary';
    btn.dataset.id = session.id;
    btn.dataset.action = 'join';
    btn.setAttribute('aria-label', `Join ${session.topic}`);
    if (full) { btn.textContent = 'Full'; btn.disabled = true; }
    else { btn.textContent = 'Join'; }
    actions.appendChild(btn);
  }

  // Organizer-only: Edit and Delete
  if (isOrganizer) {
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-secondary';
    editBtn.textContent = 'Edit';
    editBtn.dataset.id = session.id;
    editBtn.dataset.action = 'edit';
    editBtn.setAttribute('aria-label', `Edit ${session.topic}`);
    actions.appendChild(editBtn);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-secondary';
    delBtn.textContent = 'Delete';
    delBtn.dataset.id = session.id;
    delBtn.dataset.action = 'delete';
    delBtn.setAttribute('aria-label', `Delete ${session.topic}`);
    delBtn.style.color = 'var(--color-danger)';
    delBtn.style.borderColor = 'var(--color-danger)';
    actions.appendChild(delBtn);
  }

  card.appendChild(actions);
  return card;
}

/* ==========================================================================
   7.  Browse Panel — Filter + Render
   ========================================================================== */
// Reads filter control values from the DOM.
function getFilters() {
  return {
    course:   document.getElementById('filter-course')?.value || '',
    day:      document.getElementById('filter-day')?.value || '',
    keyword:  document.getElementById('filter-keyword')?.value || '',
    hideFull: document.getElementById('filter-hide-full')?.checked || false
  };
}

// Client-side filter logic (matches all active criteria).
function filterSessions(sessions, f) {
  const kw = (f.keyword || '').trim().toLowerCase();
  return sessions.filter(s => {
    if (f.course && s.course_code !== f.course) return false;
    if (f.day && getWeekday(s.session_date) !== f.day) return false;
    if (f.hideFull && isFull(s)) return false;
    if (kw) {
      const label = getCourseLabel(s.course_code).toLowerCase();
      if (![s.topic, s.location, s.organizer].some(v => v.toLowerCase().includes(kw))
          && !label.includes(kw)) return false;
    }
    return true;
  });
}

// Sorts sessions by date then start time.
function sortSessions(list) {
  return [...list].sort((a, b) =>
    a.session_date !== b.session_date
      ? a.session_date.localeCompare(b.session_date)
      : toMinutes(a.start_time) - toMinutes(b.start_time));
}

// Master render: fetches data from server then paints Browse and Schedule panels.
async function renderAll() {
  const container = document.getElementById('session-cards');
  const schedule = document.getElementById('joined-sessions');
  const countEl   = document.getElementById('results-count');
  if (!container) return;

  showLoading(container);
  if (schedule) showLoading(schedule);
  document.getElementById('schedule-empty-message')?.setAttribute('hidden', '');

  try {
    await loadSessions();
  } catch (err) {
    container.textContent = '';
    const p = document.createElement('p');
    p.className = 'empty-schedule-message';
    p.textContent = 'Failed to load sessions. Please try again.';
    container.appendChild(p);
    if (countEl) countEl.textContent = '';
    if (schedule) {
      schedule.textContent = '';
      const error = document.createElement('p');
      error.className = 'empty-schedule-message';
      error.textContent = 'Failed to load your schedule.';
      schedule.appendChild(error);
    }
    showStatus(err.message || 'Failed to load sessions.', 'error');
    return;
  }

  renderBrowse();
  renderSchedule();
}

// Renders filtered session cards (no fetch, uses state.sessions).
function renderBrowse() {
  const container = document.getElementById('session-cards');
  const countEl   = document.getElementById('results-count');
  if (!container) return;

  const filters  = getFilters();
  const filtered = filterSessions(state.sessions, filters);
  const sorted   = sortSessions(filtered);

  container.textContent = '';

  if (sorted.length === 0) {
    const p = document.createElement('p');
    p.className = 'empty-schedule-message';
    p.textContent = 'No sessions match your filters.';
    container.appendChild(p);
  } else {
    sorted.forEach(s => container.appendChild(createSessionCard(s)));
  }

  if (countEl) {
    countEl.textContent = `Showing ${sorted.length} of ${state.sessions.length} sessions`;
  }
}

// Saves current filter selections to localStorage (non-sensitive preference).
function saveFilterPref() {
  try {
    const f = getFilters();
    localStorage.setItem('sgs_filters', JSON.stringify({ course: f.course, day: f.day }));
  } catch (e) { /* storage unavailable */ }
}

// Restores filter preferences from localStorage.
function restoreFilterPref() {
  try {
    const stored = localStorage.getItem('sgs_filters');
    if (!stored) return;
    const p = JSON.parse(stored);
    if (p.course) document.getElementById('filter-course').value = p.course;
    if (p.day)    document.getElementById('filter-day').value = p.day;
  } catch (e) { /* ignore */ }
}

// Wires filter change events to re-render Browse.
function setupBrowseEvents() {
  const handler = () => { renderBrowse(); saveFilterPref(); };
  ['filter-course', 'filter-day'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', handler);
  });
  document.getElementById('filter-keyword')?.addEventListener('input', () => renderBrowse());
  document.getElementById('filter-hide-full')?.addEventListener('change', handler);
}

/* ==========================================================================
   8.  Schedule Panel
   ========================================================================== */
// Renders the user's joined sessions in the schedule panel.
function renderSchedule() {
  const container = document.getElementById('joined-sessions');
  const emptyMsg  = document.getElementById('schedule-empty-message');
  if (!container) return;

  container.textContent = '';
  const user = (state.currentUser || '').trim();

  if (!user) {
    if (emptyMsg) {
      emptyMsg.removeAttribute('hidden');
      emptyMsg.textContent = 'Please enter your name in the header to view your schedule.';
    }
    return;
  }

  const joined = sortSessions(state.sessions.filter(s => hasJoined(s, user)));

  if (joined.length === 0) {
    if (emptyMsg) {
      emptyMsg.removeAttribute('hidden');
      emptyMsg.textContent = 'You have not joined any sessions yet.';
    }
  } else {
    if (emptyMsg) emptyMsg.setAttribute('hidden', '');
    joined.forEach(s => container.appendChild(createSessionCard(s)));
  }
}

/* ==========================================================================
   9.  Join / Leave / Delete / Edit Actions
   ========================================================================== */
// Joins the current user to a session via the API.
async function joinSession(id) {
  if (!state.currentUser.trim()) {
    showStatus('Please enter your name first.', 'error');
    document.getElementById('user-name')?.focus();
    return;
  }
  try {
    await syncCurrentUser();
    const res = await apiPost('join', { id: Number(id) });
    showStatus(res.message, 'success');
    await renderAll();
  } catch (err) {
    showStatus(err.message, 'error');
  }
}

// Removes the current user from a session via the API.
async function leaveSession(id) {
  if (!state.currentUser.trim()) {
    showStatus('Please enter your name first.', 'error');
    document.getElementById('user-name')?.focus();
    return;
  }
  try {
    await syncCurrentUser();
    const res = await apiPost('leave', { id: Number(id) });
    showStatus(res.message, 'success');
    await renderAll();
  } catch (err) {
    showStatus(err.message, 'error');
  }
}

// Deletes a session the current user organizes.
async function deleteSession(id) {
  if (!confirm('Delete this session? This cannot be undone.')) return;
  try {
    await syncCurrentUser();
    const res = await apiPost('delete', { id: Number(id) });
    showStatus(res.message, 'success');
    await renderAll();
  } catch (err) {
    showStatus(err.message, 'error');
  }
}

// Populates the propose form with session data for editing.
function startEdit(id) {
  const session = state.sessions.find(s => String(s.id) === String(id));
  if (!session) return;

  state.editId = session.id;
  document.getElementById('propose-session-id').value = session.id;
  document.getElementById('propose-course').value     = session.course_code;
  document.getElementById('propose-topic').value      = session.topic;
  document.getElementById('propose-date').value       = session.session_date;
  document.getElementById('propose-start-time').value = session.start_time;
  document.getElementById('propose-end-time').value   = session.end_time;
  document.getElementById('propose-capacity').value   = session.capacity;
  document.getElementById('propose-location').value   = session.location;
  document.getElementById('propose-heading').textContent = 'Edit Session';
  document.getElementById('propose-submit').textContent  = 'Update Session';

  showTab('propose');
}

// Resets the propose form back to create mode.
function resetProposeForm() {
  state.editId = null;
  document.getElementById('propose-session-id').value = '';
  document.getElementById('propose-heading').textContent = 'Propose a Study Session';
  document.getElementById('propose-submit').textContent  = 'Propose Study Group';
  document.getElementById('propose-form')?.reset();
  clearAllErrors();
}

// Delegated click handler for session card action buttons.
function setupCardEvents(containerId) {
  document.getElementById(containerId)?.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;
    const { action, id } = btn.dataset;
    if (action === 'join')   await joinSession(id);
    if (action === 'leave')  await leaveSession(id);
    if (action === 'delete') await deleteSession(id);
    if (action === 'edit')   startEdit(id);
  });
}

/* ==========================================================================
   10. Propose / Edit Form
   ========================================================================== */
const FIELD_IDS = {
  course: 'propose-course',    topic:    'propose-topic',
  date:   'propose-date',      start:    'propose-start-time',
  end:    'propose-end-time',   capacity: 'propose-capacity',
  location: 'propose-location'
};

const ERROR_IDS = {
  course: 'course-error',       topic:    'topic-error',
  date:   'date-error',         start:    'start-time-error',
  end:    'end-time-error',     capacity: 'capacity-error',
  location: 'location-error'
};

// Sets an inline error message on a form field.
function setFieldError(key, message) {
  const field = document.getElementById(FIELD_IDS[key]);
  const errEl = document.getElementById(ERROR_IDS[key]);
  if (field) { field.classList.add('invalid'); field.setAttribute('aria-invalid', 'true'); }
  if (errEl) errEl.textContent = message;
}

// Clears the error state from a form field.
function clearFieldError(key) {
  const field = document.getElementById(FIELD_IDS[key]);
  const errEl = document.getElementById(ERROR_IDS[key]);
  if (field) { field.classList.remove('invalid'); field.removeAttribute('aria-invalid'); }
  if (errEl) errEl.textContent = '';
}

// Clears all field errors in the propose form.
function clearAllErrors() {
  Object.keys(FIELD_IDS).forEach(clearFieldError);
}

// Sets up validation and submission logic for the propose/edit form.
function setupProposeForm() {
  const form = document.getElementById('propose-form');
  if (!form) return;

  // Clear individual errors on input
  Object.entries(FIELD_IDS).forEach(([key, id]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => clearFieldError(key));
    if (el.tagName === 'SELECT') el.addEventListener('change', () => clearFieldError(key));
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAllErrors();

    const values = {
      course:   document.getElementById('propose-course').value.trim(),
      topic:    document.getElementById('propose-topic').value.trim(),
      date:     document.getElementById('propose-date').value.trim(),
      start:    document.getElementById('propose-start-time').value.trim(),
      end:      document.getElementById('propose-end-time').value.trim(),
      capacity: document.getElementById('propose-capacity').value.trim(),
      location: document.getElementById('propose-location').value.trim()
    };

    const action = state.editId ? 'update' : 'create';
    const payload = { ...values };
    if (state.editId) payload.id = Number(state.editId);

    try {
      await syncCurrentUser();
      const res = await apiPost(action, payload);
      showStatus(res.message, 'success');
      resetProposeForm();
      await renderAll();
      showTab('browse');
    } catch (err) {
      if (err.fieldErrors) {
        Object.entries(err.fieldErrors).forEach(([k, msg]) => setFieldError(k, msg));
        const firstKey = Object.keys(err.fieldErrors)[0];
        document.getElementById(FIELD_IDS[firstKey])?.focus();
      }
      showStatus(err.message || 'Please fix the errors above.', 'error');
    }
  });

  form.addEventListener('reset', () => {
    setTimeout(() => { resetProposeForm(); }, 0);
  });
}

/* ==========================================================================
   11. Tab Navigation
   ========================================================================== */
// Shows one tab panel and updates button states.
function showTab(name) {
  ['browse', 'propose', 'schedule'].forEach(t => {
    const btn   = document.getElementById(`tab-${t}`);
    const panel = document.getElementById(`${t}-section`);
    const active = t === name;
    if (panel) { active ? panel.removeAttribute('hidden') : panel.setAttribute('hidden', ''); }
    if (btn) {
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.setAttribute('tabindex', active ? '0' : '-1');
    }
  });
  // If leaving propose, reset edit state
  if (name !== 'propose' && state.editId) resetProposeForm();
}

// Wires tab click and arrow-key navigation.
function setupTabs() {
  const names = ['browse', 'propose', 'schedule'];
  names.forEach((name, i) => {
    const btn = document.getElementById(`tab-${name}`);
    if (!btn) return;
    btn.addEventListener('click', () => showTab(name));
    btn.addEventListener('keydown', (e) => {
      let next = -1;
      if (e.key === 'ArrowRight') next = (i + 1) % names.length;
      if (e.key === 'ArrowLeft')  next = (i - 1 + names.length) % names.length;
      if (next !== -1) {
        e.preventDefault();
        showTab(names[next]);
        document.getElementById(`tab-${names[next]}`)?.focus();
      }
    });
  });
  showTab('browse');
}

/* ==========================================================================
   12. User Name Sync
   ========================================================================== */
async function syncCurrentUser() {
  const name = (document.getElementById('user-name')?.value || '').trim();
  const result = await apiPost('set-user', { name });
  state.currentUser = result.currentUser;
  return result.currentUser;
}

// Keeps the UI responsive while persisting the selected user on blur.
function setupUserInput() {
  const el = document.getElementById('user-name');
  if (!el) return;
  el.addEventListener('input', () => {
    const name = el.value.trim();
    state.currentUser = name;
    renderBrowse();
    renderSchedule();
  });
  el.addEventListener('change', async () => {
    try {
      await syncCurrentUser();
      renderBrowse();
      renderSchedule();
    } catch (err) {
      showStatus(err.message, 'error');
    }
  });
}

/* ==========================================================================
   13. Reset Demo Data
   ========================================================================== */
function setupResetButton() {
  document.getElementById('reset-demo-btn')?.addEventListener('click', async () => {
    if (!confirm('Reset all data to the original demo sessions?')) return;
    try {
      await apiPost('reset');
      showStatus('Demo data restored.', 'success');
      await renderAll();
    } catch (err) {
      showStatus(err.message, 'error');
    }
  });
}

/* ==========================================================================
   14. Bootstrap
   ========================================================================== */
async function startApp() {
  restoreFilterPref();
  setupTabs();
  setupBrowseEvents();
  setupCardEvents('session-cards');
  setupCardEvents('joined-sessions');
  setupProposeForm();
  setupUserInput();
  setupResetButton();
  await renderAll();
}

document.addEventListener('DOMContentLoaded', startApp);
