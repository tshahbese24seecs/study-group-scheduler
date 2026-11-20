// 1. Available course listings
const COURSES = [
  { code: "PHY-102", name: "Applied Physics" },
  { code: "MATH-101", name: "Calculus and Analytical Geometry" },
  { code: "MATH-121", name: "Linear Algebra and ODEs" },
  { code: "CS-212", name: "OOP" },
  { code: "CS-252", name: "DSA" },
  { code: "CS-344", name: "Web Engineering" }
];

// 2. Initial seed session records
const SEED_SESSIONS = [
  {
    id: "1",
    course: "PHY-102",
    topic: "Electromagnetism",
    date: "2026-11-18",
    start: "18:00",
    end: "20:00",
    capacity: 5,
    location: "C2",
    organizer: "Ali",
    attendees: ["Ali", "Ahmed", "Asad", "Arsalan", "Adil"]
  },
  {
    id: "2",
    course: "MATH-101",
    topic: "Differentiability",
    date: "2026-11-18",
    start: "20:00",
    end: "21:00",
    capacity: 8,
    location: "C2",
    organizer: "Fatima",
    attendees: ["Fatima", "Anam", "Noor", "Sadia", "Khadija"]
  },
  {
    id: "3",
    course: "MATH-121",
    topic: "Vector Spaces",
    date: "2026-11-25",
    start: "17:00",
    end: "19:00",
    capacity: 4,
    location: "Retro",
    organizer: "Abdullah",
    attendees: ["Abdullah", "Haroon", "Hamza", "Hashim"]
  },
  {
    id: "4",
    course: "CS-212",
    topic: "Implicit Constructors",
    date: "2026-11-22",
    start: "09:00",
    end: "12:00",
    capacity: 6,
    location: "Library",
    organizer: "Zainab",
    attendees: ["Zainab", "Bilal", "Hira"]
  },
  {
    id: "5",
    course: "MATH-101",
    topic: "Rules of Differentiation",
    date: "2026-11-21",
    start: "12:00",
    end: "14:00",
    capacity: 2,
    location: "Library",
    organizer: "Usman",
    attendees: ["Usman"]
  },
  {
    id: "6",
    course: "CS-252",
    topic: "AVL Trees",
    date: "2026-11-21",
    start: "17:00",
    end: "18:00",
    capacity: 4,
    location: "Computing Lab 3",
    organizer: "Hassan",
    attendees: ["Hassan", "Maryam"]
  },
  {
    id: "7",
    course: "CS-344",
    topic: "Node.js",
    date: "2026-11-25",
    start: "16:00",
    end: "18:00",
    capacity: 3,
    location: "Retro",
    organizer: "Daniyal",
    attendees: ["Daniyal", "Sadiqa"]
  }
];

// 3. Storage keys for persisting data in localStorage
const STORAGE_KEY_SESSIONS = "study_group_sessions";
const STORAGE_KEY_USER = "study_group_user";

// 4. Central runtime application state
const state = {
  sessions: [],
  currentUser: ""
};

// 5. Storage functions with fallback protection
// Loads sessions from storage, falling back to a deep copy of seed sessions if absent or invalid.
function loadSessions() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_SESSIONS);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {}
  const seedCopy = JSON.parse(JSON.stringify(SEED_SESSIONS));
  saveSessions(seedCopy);
  return seedCopy;
}

// Writes the sessions array (defaulting to state.sessions) to localStorage.
function saveSessions(sessions = state.sessions) {
  try {
    localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(sessions));
  } catch (err) {}
}

// Restores state.sessions to a fresh deep copy of the seed sessions and saves it.
function resetSessions() {
  state.sessions = JSON.parse(JSON.stringify(SEED_SESSIONS));
  saveSessions();
  return state.sessions;
}

// Reads the current user's name from localStorage, returning an empty string if unset.
function loadCurrentUser() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_USER);
    return stored !== null ? stored : "";
  } catch (err) {
    return "";
  }
}

// Updates the current user's name in state and persists it to localStorage.
function saveCurrentUser(name) {
  state.currentUser = typeof name === "string" ? name : "";
  try {
    localStorage.setItem(STORAGE_KEY_USER, state.currentUser);
  } catch (err) {}
}

// 6. Pure helper functions
// Converts an "HH:MM" 24-hour time string to total minutes since midnight.
function toMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

// Converts an "HH:MM" 24-hour time string into a 12-hour formatted string like "3:30 PM".
function formatTime(timeStr) {
  const [h, m] = timeStr.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  const minutesFormatted = String(m).padStart(2, "0");
  return `${hour12}:${minutesFormatted} ${period}`;
}

// Converts a "YYYY-MM-DD" date string into a readable date string like "Mon, 16 Nov".
function formatDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const date = new Date(y, m - 1, d);
  return `${weekdays[date.getDay()]}, ${d} ${months[m - 1]}`;
}

// Calculates the full weekday name for a "YYYY-MM-DD" string without timezone offset bugs.
function getWeekday(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return days[date.getDay()];
}

// Looks up a course code and returns "CODE - Name", or returns the raw code if not found.
function getCourseLabel(code) {
  const course = COURSES.find(c => c.code === code);
  return course ? `${course.code} - ${course.name}` : code;
}

// 7. Data initialization
// Populates application state with sessions and the current user from storage.
function initData() {
  state.sessions = loadSessions();
  state.currentUser = loadCurrentUser();
}


// 8. Session state and sorting helpers
// Returns true if a session has reached maximum attendee capacity.
function isFull(session) {
  return session.attendees.length >= session.capacity;
}

// Checks if a trimmed, case-insensitive user name is present in attendees.
function hasJoined(session, name) {
  if (!name || typeof name !== "string") return false;
  const trimmed = name.trim().toLowerCase();
  if (!trimmed) return false;
  return session.attendees.some(att => att.trim().toLowerCase() === trimmed);
}

// Returns a new array of sessions sorted chronologically by date and start time.
function sortSessions(list) {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) {
      return a.date.localeCompare(b.date);
    }
    return toMinutes(a.start) - toMinutes(b.start);
  });
}

// 9. Filter management
// Retrieves current values from all browse filter inputs.
function getFilters() {
  const courseEl = document.getElementById("filter-course");
  const dayEl = document.getElementById("filter-day");
  const keywordEl = document.getElementById("filter-keyword");
  const hideFullEl = document.getElementById("filter-hide-full");
  return {
    course: courseEl ? courseEl.value : "",
    day: dayEl ? dayEl.value : "",
    keyword: keywordEl ? keywordEl.value : "",
    hideFull: hideFullEl ? hideFullEl.checked : false
  };
}

// Filters sessions matching all active course, weekday, keyword, and capacity criteria.
function filterSessions(sessions, filters) {
  const kw = (filters.keyword || "").trim().toLowerCase();
  return sessions.filter(session => {
    if (filters.course && session.course !== filters.course) {
      return false;
    }
    if (filters.day && getWeekday(session.date) !== filters.day) {
      return false;
    }
    if (filters.hideFull && isFull(session)) {
      return false;
    }
    if (kw) {
      const courseLabel = getCourseLabel(session.course).toLowerCase();
      const match =
        session.topic.toLowerCase().includes(kw) ||
        session.location.toLowerCase().includes(kw) ||
        session.organizer.toLowerCase().includes(kw) ||
        courseLabel.includes(kw);
      if (!match) return false;
    }
    return true;
  });
}

// Populates course options into the filter select element from COURSES.
function populateFilterOptions() {
  const courseSelect = document.getElementById("filter-course");
  if (courseSelect && courseSelect.options.length <= 1) {
    COURSES.forEach(course => {
      const opt = document.createElement("option");
      opt.value = course.code;
      opt.textContent = getCourseLabel(course.code);
      courseSelect.appendChild(opt);
    });
  }
  const daySelect = document.getElementById("filter-day");
  if (daySelect && daySelect.options.length <= 1) {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    days.forEach(day => {
      const opt = document.createElement("option");
      opt.value = day;
      opt.textContent = day;
      daySelect.appendChild(opt);
    });
  }
}

// 10. Card creation and rendering
// Creates a safe DOM card element representing a single session.
function createSessionCard(session) {
  const card = document.createElement("article");
  card.className = "session-card" + (isFull(session) ? " session-card--full" : "");

  const title = document.createElement("h3");
  title.className = "session-card__title";
  title.textContent = session.topic;
  card.appendChild(title);

  const courseBadge = document.createElement("span");
  courseBadge.className = "session-card__badge";
  courseBadge.textContent = getCourseLabel(session.course);
  card.appendChild(courseBadge);

  if (isFull(session)) {
    const fullBadge = document.createElement("span");
    fullBadge.className = "session-card__badge";
    fullBadge.textContent = "Full";
    card.appendChild(fullBadge);
  }

  const meta = document.createElement("div");
  meta.className = "session-card__meta";

  const dateLine = document.createElement("span");
  dateLine.textContent = `${getWeekday(session.date)}, ${formatDate(session.date)}`;
  meta.appendChild(dateLine);

  const timeLine = document.createElement("span");
  timeLine.textContent = `${formatTime(session.start)} - ${formatTime(session.end)}`;
  meta.appendChild(timeLine);

  const locLine = document.createElement("span");
  locLine.textContent = `Location: ${session.location}`;
  meta.appendChild(locLine);

  const orgLine = document.createElement("span");
  orgLine.textContent = `Organizer: ${session.organizer}`;
  meta.appendChild(orgLine);

  const spotsLine = document.createElement("span");
  spotsLine.textContent = `${session.attendees.length} of ${session.capacity} spots taken`;
  meta.appendChild(spotsLine);

  card.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "session-card__actions";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.dataset.id = session.id;

  const joined = hasJoined(session, state.currentUser);
  const full = isFull(session);

  if (joined) {
    btn.textContent = "Leave";
    btn.dataset.action = "leave";
    btn.className = "btn btn-secondary";
    btn.setAttribute("aria-label", `Leave ${session.topic}`);
  } else {
    btn.dataset.action = "join";
    btn.className = "btn btn-primary";
    btn.setAttribute("aria-label", `Join ${session.topic}`);
    if (full) {
      btn.textContent = "Full";
      btn.disabled = true;
    } else {
      btn.textContent = "Join";
    }
  }

  actions.appendChild(btn);
  card.appendChild(actions);

  return card;
}

// Renders session cards and updates result counts according to active filters.
function renderSessions() {
  const container = document.getElementById("session-cards");
  const countEl = document.getElementById("results-count");
  if (!container) return;

  const filters = getFilters();
  const filtered = filterSessions(state.sessions, filters);
  const sorted = sortSessions(filtered);

  container.textContent = "";

  if (sorted.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "empty-schedule-message";
    emptyMsg.textContent = "No sessions match your filters.";
    container.appendChild(emptyMsg);
    if (countEl) {
      countEl.textContent = `Showing 0 of ${state.sessions.length} sessions`;
    }
  } else {
    if (countEl) {
      countEl.textContent = `Showing ${sorted.length} of ${state.sessions.length} sessions`;
    }

    sorted.forEach(session => {
      container.appendChild(createSessionCard(session));
    });
  }

  renderSchedule();
}

// 11. Event wiring and bootstrapping
// Attaches event listeners for filter inputs and user name updates.
function setupBrowseEvents() {
  const keywordEl = document.getElementById("filter-keyword");
  if (keywordEl) {
    keywordEl.addEventListener("input", renderSessions);
  }

  const courseEl = document.getElementById("filter-course");
  if (courseEl) {
    courseEl.addEventListener("change", renderSessions);
  }

  const dayEl = document.getElementById("filter-day");
  if (dayEl) {
    dayEl.addEventListener("change", renderSessions);
  }

  const hideFullEl = document.getElementById("filter-hide-full");
  if (hideFullEl) {
    hideFullEl.addEventListener("change", renderSessions);
  }

  const userEl = document.getElementById("user-name");
  if (userEl) {
    userEl.addEventListener("input", (e) => {
      saveCurrentUser(e.target.value);
      renderSessions();
    });
  }
}

// Bootstraps application data, initializes user name, and performs initial render.
function startApp() {
  initData();
  const userEl = document.getElementById("user-name");
  if (userEl) {
    userEl.value = state.currentUser;
  }
  populateFilterOptions();
  setupBrowseEvents();
  setupJoinEvents();
  setupTabs();
  setupScheduleEvents();
  populateProposeOptions();
  setupProposeForm();
  renderSessions();
}

// 12. Status feedback, conflict detection, and session membership
let statusTimer = null;

// Displays a feedback message in the status region and clears it after 5 seconds.
function showStatus(message, type) {
  const region = document.getElementById("status-region");
  if (!region) return;
  if (statusTimer) {
    clearTimeout(statusTimer);
    statusTimer = null;
  }
  region.textContent = message;
  region.classList.remove("status--success", "status--error");
  if (type === "success") {
    region.classList.add("status--success");
  } else if (type === "error") {
    region.classList.add("status--error");
  }
  statusTimer = setTimeout(() => {
    region.textContent = "";
    region.classList.remove("status--success", "status--error");
    statusTimer = null;
  }, 5000);
}

// Checks whether two session time windows overlap on the same date.
function timesOverlap(a, b) {
  if (a.date !== b.date) return false;
  return toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end);
}

// Finds an already joined session that conflicts in time with the given session.
function findConflict(session, name) {
  return state.sessions.find(s =>
    String(s.id) !== String(session.id) &&
    hasJoined(s, name) &&
    timesOverlap(s, session)
  ) || null;
}

// Validates requirements and registers the current user for a session.
function joinSession(id) {
  const session = state.sessions.find(s => String(s.id) === String(id));
  if (!session) return;

  const trimmedUser = (state.currentUser || "").trim();
  if (!trimmedUser) {
    showStatus("Please enter your name before joining a session.", "error");
    const userEl = document.getElementById("user-name");
    if (userEl) userEl.focus();
    return;
  }

  if (hasJoined(session, trimmedUser)) {
    showStatus(`You have already joined "${session.topic}".`, "error");
    return;
  }

  if (isFull(session)) {
    showStatus(`"${session.topic}" is already full.`, "error");
    return;
  }

  const conflict = findConflict(session, trimmedUser);
  if (conflict) {
    showStatus(`Schedule conflict with "${conflict.topic}" (${formatTime(conflict.start)} - ${formatTime(conflict.end)}).`, "error");
    return;
  }

  session.attendees.push(trimmedUser);
  saveSessions();
  renderSessions();
  showStatus(`Successfully joined "${session.topic}".`, "success");
}

// Removes the current user from a session's attendee list if they are not the organizer.
function leaveSession(id) {
  const session = state.sessions.find(s => String(s.id) === String(id));
  if (!session) return;

  const trimmedUser = (state.currentUser || "").trim().toLowerCase();
  if (!trimmedUser) return;

  if (session.organizer.trim().toLowerCase() === trimmedUser) {
    showStatus("Organizers cannot leave their own study session.", "error");
    return;
  }

  session.attendees = session.attendees.filter(att => att.trim().toLowerCase() !== trimmedUser);
  saveSessions();
  renderSessions();
  showStatus(`Successfully left "${session.topic}".`, "success");
}

// Delegates button click events on session cards to join or leave a study group.
function setupJoinEvents() {
  const container = document.getElementById("session-cards");
  if (!container) return;
  container.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn || btn.disabled) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === "join") {
      joinSession(id);
    } else if (action === "leave") {
      leaveSession(id);
    }
  });
}

// 13. Tab navigation and schedule management
// Displays the specified tab panel and updates tab button selection and keyboard focus attributes.
function showTab(tabName) {
  const tabs = ["browse", "propose", "schedule"];
  tabs.forEach(name => {
    const btn = document.getElementById(`tab-${name}`);
    const panel = document.getElementById(`${name}-section`);
    const isTarget = name === tabName;
    if (panel) {
      if (isTarget) {
        panel.removeAttribute("hidden");
      } else {
        panel.setAttribute("hidden", "");
      }
    }
    if (btn) {
      btn.setAttribute("aria-selected", isTarget ? "true" : "false");
      btn.setAttribute("tabindex", isTarget ? "0" : "-1");
    }
  });
}

// Attaches click and arrow navigation events to tab buttons and initializes the default browse tab.
function setupTabs() {
  const tabNames = ["browse", "propose", "schedule"];
  tabNames.forEach((name, index) => {
    const btn = document.getElementById(`tab-${name}`);
    if (!btn) return;
    btn.addEventListener("click", () => showTab(name));
    btn.addEventListener("keydown", (e) => {
      let targetIndex = -1;
      if (e.key === "ArrowRight") {
        targetIndex = (index + 1) % tabNames.length;
      } else if (e.key === "ArrowLeft") {
        targetIndex = (index - 1 + tabNames.length) % tabNames.length;
      }
      if (targetIndex !== -1) {
        e.preventDefault();
        const targetName = tabNames[targetIndex];
        const targetBtn = document.getElementById(`tab-${targetName}`);
        if (targetBtn) {
          targetBtn.focus();
        }
        showTab(targetName);
      }
    });
  });
  showTab("browse");
}

// Returns a sorted array of sessions that the specified user has joined.
function getJoinedSessions(name) {
  if (!name || typeof name !== "string" || !name.trim()) return [];
  const joined = state.sessions.filter(session => hasJoined(session, name));
  return sortSessions(joined);
}

// Renders the user's enrolled sessions in the schedule container or displays an empty-state message.
function renderSchedule() {
  const container = document.getElementById("joined-sessions");
  const emptyMsg = document.getElementById("schedule-empty-message");
  if (!container) return;

  container.textContent = "";
  const user = (state.currentUser || "").trim();
  const joined = getJoinedSessions(user);

  if (joined.length === 0) {
    if (emptyMsg) {
      emptyMsg.removeAttribute("hidden");
      if (!user) {
        emptyMsg.textContent = "Please enter your name in the header to view your schedule.";
      } else {
        emptyMsg.textContent = "You have not joined any sessions yet.";
      }
    }
  } else {
    if (emptyMsg) {
      emptyMsg.setAttribute("hidden", "");
    }
    joined.forEach(session => {
      container.appendChild(createSessionCard(session));
    });
  }
}

// Delegates click events on joined schedule cards to join or leave a study session.
function setupScheduleEvents() {
  const container = document.getElementById("joined-sessions");
  if (!container) return;
  container.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn || btn.disabled) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === "join") {
      joinSession(id);
    } else if (action === "leave") {
      leaveSession(id);
    }
  });
}

// 14. Proposal creation and form validation
const PROPOSE_ID_MAP = {
  course: "propose-course",
  topic: "propose-topic",
  date: "propose-date",
  start: "propose-start-time",
  end: "propose-end-time",
  capacity: "propose-capacity",
  location: "propose-location",
  organizer: "propose-organizer"
};

// Returns today's local calendar date formatted as a "YYYY-MM-DD" string.
function getTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Populates the propose course dropdown from COURSES and restricts propose date to today or later.
function populateProposeOptions() {
  const courseSelect = document.getElementById("propose-course");
  if (courseSelect && courseSelect.options.length <= 1) {
    COURSES.forEach(course => {
      const opt = document.createElement("option");
      opt.value = course.code;
      opt.textContent = getCourseLabel(course.code);
      courseSelect.appendChild(opt);
    });
  }
  const dateInput = document.getElementById("propose-date");
  if (dateInput) {
    dateInput.min = getTodayString();
  }
}

// Resolves a form field element from an element reference or field key.
function resolveField(field) {
  if (!field) return null;
  if (typeof field !== "string") return field;
  const id = PROPOSE_ID_MAP[field] || field;
  return document.getElementById(id) || document.getElementById(`propose-${field}`);
}

// Sets the matching inline error message and invalid accessibility attributes on a field.
function setFieldError(field, message) {
  const fieldEl = resolveField(field);
  if (!fieldEl) return;
  const base = fieldEl.id.replace(/^propose-/, "");
  const errorEl = document.getElementById(`${base}-error`);
  if (errorEl) {
    errorEl.textContent = message;
  }
  fieldEl.classList.add("invalid");
  fieldEl.setAttribute("aria-invalid", "true");
}

// Clears the inline error message and invalid styling from a form field.
function clearFieldError(field) {
  const fieldEl = resolveField(field);
  if (!fieldEl) return;
  const base = fieldEl.id.replace(/^propose-/, "");
  const errorEl = document.getElementById(`${base}-error`);
  if (errorEl) {
    errorEl.textContent = "";
  }
  fieldEl.classList.remove("invalid");
  fieldEl.removeAttribute("aria-invalid");
}

// Clears error state and messages across all propose form fields.
function clearAllErrors() {
  const form = document.getElementById("propose-form");
  if (!form) return;
  const fields = form.querySelectorAll("input, select");
  fields.forEach(field => clearFieldError(field));
}

// Validates proposal input values and returns an object mapping field names to error messages.
function validateProposal(values) {
  const errors = {};

  if (!values.topic) {
    errors.topic = "Topic cannot be empty.";
  } else if (values.topic.length > 80) {
    errors.topic = "Topic must not exceed 80 characters.";
  }

  if (!values.location) {
    errors.location = "Location cannot be empty.";
  }

  if (!values.organizer) {
    errors.organizer = "Organizer name cannot be empty.";
  }

  if (!values.date) {
    errors.date = "Date cannot be empty.";
  } else if (values.date < getTodayString()) {
    errors.date = "Date cannot be in the past.";
  }

  if (!values.start) {
    errors.start = "Start time cannot be empty.";
  }

  if (!values.end) {
    errors.end = "End time cannot be empty.";
  }

  if (values.start && values.end && toMinutes(values.end) <= toMinutes(values.start)) {
    errors.end = "End time must be strictly after start time.";
  }

  const cap = Number(values.capacity);
  if (!values.capacity || !Number.isInteger(cap) || cap < 2 || cap > 12) {
    errors.capacity = "Capacity must be a whole number between 2 and 12.";
  }

  if (values.date && values.start && values.end && values.organizer && !errors.start && !errors.end) {
    const tempSession = {
      id: "temp_proposal",
      date: values.date,
      start: values.start,
      end: values.end
    };
    const conflict = findConflict(tempSession, values.organizer);
    if (conflict) {
      errors.start = `Schedule conflict with "${conflict.topic}" (${formatTime(conflict.start)} - ${formatTime(conflict.end)}).`;
    }
  }

  return errors;
}

// Constructs a new session object with an auto-incremented string ID and initial organizer attendee.
function createSessionFromValues(values) {
  const maxId = state.sessions.reduce((max, s) => {
    const num = parseInt(s.id, 10);
    return isNaN(num) ? max : Math.max(max, num);
  }, 0);
  return {
    id: String(maxId + 1),
    course: values.course,
    topic: values.topic,
    date: values.date,
    start: values.start,
    end: values.end,
    capacity: Number(values.capacity),
    location: values.location,
    organizer: values.organizer,
    attendees: [values.organizer]
  };
}

// Sets up validation event listeners and form submission handling for the propose form.
function setupProposeForm() {
  const form = document.getElementById("propose-form");
  if (!form) return;
  form.noValidate = false;
  form.removeAttribute("novalidate");

  const fieldKeys = ["course", "topic", "date", "start", "end", "capacity", "location", "organizer"];
  fieldKeys.forEach(key => {
    const field = resolveField(key);
    if (!field) return;
    field.addEventListener("invalid", (e) => {
      e.preventDefault();
      setFieldError(field, field.validationMessage);
    });
    field.addEventListener("input", () => {
      clearFieldError(field);
    });
    if (field.tagName === "SELECT") {
      field.addEventListener("change", () => {
        clearFieldError(field);
      });
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearAllErrors();

    const values = {
      course: (document.getElementById("propose-course")?.value || "").trim(),
      topic: (document.getElementById("propose-topic")?.value || "").trim(),
      date: (document.getElementById("propose-date")?.value || "").trim(),
      start: (document.getElementById("propose-start-time")?.value || "").trim(),
      end: (document.getElementById("propose-end-time")?.value || "").trim(),
      capacity: (document.getElementById("propose-capacity")?.value || "").trim(),
      location: (document.getElementById("propose-location")?.value || "").trim(),
      organizer: (document.getElementById("propose-organizer")?.value || "").trim()
    };

    const errors = validateProposal(values);
    const errorKeys = Object.keys(errors);

    if (errorKeys.length > 0) {
      errorKeys.forEach(key => {
        setFieldError(key, errors[key]);
      });
      const firstField = resolveField(errorKeys[0]);
      if (firstField) {
        firstField.focus();
      }
      showStatus("Please resolve all validation errors in the form.", "error");
      return;
    }

    const newSession = createSessionFromValues(values);
    state.sessions.push(newSession);
    saveSessions();
    renderSessions();
    form.reset();
    clearAllErrors();
    showStatus(`Successfully proposed "${newSession.topic}".`, "success");
    showTab("browse");
  });

  const resetBtn = form.querySelector('button[type="reset"], input[type="reset"]');
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      clearAllErrors();
    });
  }
}

// Initialize on DOM load
document.addEventListener("DOMContentLoaded", startApp);
