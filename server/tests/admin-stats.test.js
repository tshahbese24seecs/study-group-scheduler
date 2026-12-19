import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import {
  startDb,
  stopDb,
  clearDb,
  makeApp,
  createUser,
  agentFor,
  withCsrf
} from './helpers.js';
import { seedDatabase } from '../src/services/seed.service.js';

let app;

before(async () => {
  await startDb();
  app = makeApp();
});
after(async () => {
  await stopDb();
});
beforeEach(async () => {
  await clearDb();
});

test('POST /admin/reset — student → 403; logged out → 401', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  const alice = await agentFor(app, 'alice');

  const studentTry = await withCsrf(alice.post('/api/admin/reset'));
  assert.equal(studentTry.status, 403);

  const outTry = await withCsrf(supertest(app).post('/api/admin/reset'));
  assert.equal(outTry.status, 401);
});

test('POST /admin/reset — admin succeeds and keeps already-registered accounts', async () => {
  // First, seed the whole DB (users + courses + sessions).
  await seedDatabase({ fresh: true, password: process.env.SEED_PASSWORD });
  // Register an extra account.
  const registered = await withCsrf(supertest(app).post('/api/auth/register')).send({
    name: 'NewUser',
    username: 'newuser',
    password: 'password123'
  });
  assert.equal(registered.status, 201);

  const adm = await agentFor(app, 'admin', process.env.SEED_PASSWORD);
  const res = await withCsrf(adm.post('/api/admin/reset'));
  assert.equal(res.status, 200);
  assert.equal(res.body.counts.sessions, 7);
  assert.equal(res.body.counts.courses, 6);

  // 'newuser' should still be able to log in — the reset did not wipe users.
  await agentFor(app, 'newuser');
});

test('GET /stats — after a reset returns totals and perCourse with correct math', async () => {
  await seedDatabase({ fresh: true, password: process.env.SEED_PASSWORD });

  const anon = await supertest(app).get('/api/stats');
  assert.equal(anon.status, 200);
  assert.equal(anon.body.totals.totalSessions, 7);
  assert.equal(anon.body.mine, null);
  const math101 = anon.body.perCourse.find((c) => c.courseCode === 'MATH-101');
  assert.ok(math101, 'MATH-101 should appear in perCourse');
  assert.equal(math101.sessions, 2);
  // Fill rate check: seatsTaken / seats should match.
  for (const c of anon.body.perCourse) {
    const expected = c.seats ? Math.round((c.seatsTaken / c.seats) * 100) : 0;
    assert.equal(c.fillRate, expected);
  }

  // Logged-in viewer sees `mine`.
  const alice = await agentFor(app, 'ali', process.env.SEED_PASSWORD);
  const mineRes = await alice.get('/api/stats');
  assert.equal(mineRes.status, 200);
  assert.ok(mineRes.body.mine);
  assert.equal(typeof mineRes.body.mine.joined, 'number');
});
