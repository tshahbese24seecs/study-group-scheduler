import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import supertest from 'supertest';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Session from '../src/models/Session.js';
import { courses as seedCourses } from '../seed/seedData.js';
import { addDays, todayString } from '../src/utils/time.js';

let mongod = null;

export async function startDb() {
  mongod = await MongoMemoryServer.create();
  await connectDb(mongod.getUri());
}

export async function stopDb() {
  await disconnectDb();
  if (mongod) await mongod.stop();
  mongod = null;
}

export async function clearDb() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export function makeApp() {
  return createApp();
}

export async function seedCoursesOnly() {
  await Course.insertMany(seedCourses);
}

export async function createUser({ name, username, password = 'password123', role = 'student' }) {
  const passwordHash = await User.hashPassword(password);
  return User.create({ name, username, role, passwordHash });
}

/** Log a user in and return a supertest agent that remembers the cookie. */
export async function agentFor(app, username, password = 'password123') {
  const agent = supertest.agent(app);
  const res = await agent
    .post('/api/auth/login')
    .set('X-Requested-With', 'fetch')
    .send({ username, password });
  if (res.status !== 200) {
    throw new Error(`login failed for ${username}: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return agent;
}

export function futureDate(days = 3) {
  return addDays(todayString(), days);
}

export const validSession = (overrides = {}) => ({
  courseCode: 'CS-344',
  topic: 'Express',
  date: futureDate(),
  start: '10:00',
  end: '11:00',
  capacity: 3,
  location: 'Lab 1',
  ...overrides
});

// Convenience: supertest wrappers that pre-set the CSRF header.
export function withCsrf(req) {
  return req.set('X-Requested-With', 'fetch');
}

/** Clear every collection AND reseed courses. Call at the top of each test. */
export async function resetDb() {
  await clearDb();
  await seedCoursesOnly();
}

export { Session, User, Course };
