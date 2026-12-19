import User from '../models/User.js';
import Course from '../models/Course.js';
import Session from '../models/Session.js';
import { addDays, todayString } from '../utils/time.js';
import { courses, seedUsers, sessions } from '../../seed/seedData.js';

/**
 * Seed the database.
 *   fresh:true   — wipes users as well (CLI seed).
 *   fresh:false  — leaves existing users alone; only resets courses/sessions
 *                  (admin "reset demo data" button).
 */
export async function seedDatabase({ fresh = false, password }) {
  if (!password) {
    throw new Error('seedDatabase: SEED_PASSWORD is required.');
  }

  if (fresh) await User.deleteMany({});
  await Session.deleteMany({});
  await Course.deleteMany({});

  // Users
  const createdByUsername = new Map();
  for (const entry of seedUsers) {
    const { name, username, role } =
      typeof entry === 'string'
        ? { name: entry, username: entry.toLowerCase(), role: 'student' }
        : entry;
    let user = await User.findOne({ username });
    if (!user) {
      const passwordHash = await User.hashPassword(password);
      user = await User.create({ name, username, role, passwordHash });
    }
    createdByUsername.set(username, user);
  }

  // Courses
  await Course.insertMany(courses);

  // Sessions
  const today = todayString();
  const sessionDocs = sessions.map((s) => {
    const organizer = createdByUsername.get(s.organizer);
    if (!organizer) throw new Error(`Seed: unknown organizer "${s.organizer}"`);
    const attendees = (s.attendees || []).map((u) => {
      const user = createdByUsername.get(u);
      if (!user) throw new Error(`Seed: unknown attendee "${u}"`);
      return user._id;
    });
    const waitlist = (s.waitlist || []).map((u) => {
      const user = createdByUsername.get(u);
      if (!user) throw new Error(`Seed: unknown waitlist user "${u}"`);
      return user._id;
    });
    return {
      courseCode: s.courseCode,
      topic: s.topic,
      date: addDays(today, s.offset),
      start: s.start,
      end: s.end,
      capacity: s.capacity,
      location: s.location,
      organizer: organizer._id,
      attendees,
      waitlist
    };
  });
  await Session.insertMany(sessionDocs);

  return {
    users: createdByUsername.size,
    courses: courses.length,
    sessions: sessionDocs.length
  };
}
