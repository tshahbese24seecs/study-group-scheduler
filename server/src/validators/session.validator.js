import { isValidCalendarDate, toMinutes } from '../utils/time.js';

const isString = (v) => typeof v === 'string';
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateSessionInput(body, { courseCodes, today }) {
  const errors = {};
  const raw = body || {};

  const courseCode = isString(raw.courseCode) ? raw.courseCode.trim() : '';
  const topic = isString(raw.topic) ? raw.topic.trim() : '';
  const date = isString(raw.date) ? raw.date.trim() : '';
  const start = isString(raw.start) ? raw.start.trim() : '';
  const end = isString(raw.end) ? raw.end.trim() : '';
  const location = isString(raw.location) ? raw.location.trim() : '';

  // Capacity accepts number or numeric string.
  let capacity = raw.capacity;
  if (typeof capacity === 'string' && capacity.trim() !== '') {
    capacity = Number(capacity);
  }

  // Course
  if (!courseCode) {
    errors.courseCode = 'Course is required.';
  } else if (courseCodes && !courseCodes.has(courseCode)) {
    errors.courseCode = 'Invalid course.';
  }

  // Topic
  if (!topic) {
    errors.topic = 'Topic is required.';
  } else if (topic.length > 80) {
    errors.topic = 'Topic must not exceed 80 characters.';
  }

  // Date
  if (!date) {
    errors.date = 'Date is required.';
  } else if (!isValidCalendarDate(date)) {
    errors.date = 'Invalid date.';
  } else if (today && date < today) {
    errors.date = 'Date cannot be in the past.';
  }

  // Times
  if (!start) {
    errors.start = 'Start time is required.';
  } else if (!TIME_RE.test(start)) {
    errors.start = 'Invalid start time.';
  }
  if (!end) {
    errors.end = 'End time is required.';
  } else if (!TIME_RE.test(end)) {
    errors.end = 'Invalid end time.';
  }
  if (!errors.start && !errors.end && toMinutes(end) <= toMinutes(start)) {
    errors.end = 'End time must be after start time.';
  }

  // Capacity
  if (
    !Number.isFinite(capacity) ||
    !Number.isInteger(capacity) ||
    capacity < 2 ||
    capacity > 12
  ) {
    errors.capacity = 'Capacity must be a whole number between 2 and 12.';
  }

  // Location
  if (!location) {
    errors.location = 'Location is required.';
  } else if (location.length > 60) {
    errors.location = 'Location must not exceed 60 characters.';
  }

  return {
    value: { courseCode, topic, date, start, end, capacity, location },
    errors
  };
}
