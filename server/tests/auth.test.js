import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import {
  startDb,
  stopDb,
  resetDb,
  makeApp,
  createUser,
  withCsrf,
  User
} from './helpers.js';

let app;

before(async () => {
  await startDb();
  app = makeApp();
});

after(async () => {
  await stopDb();
});

beforeEach(async () => {
  await resetDb();
});

test('register — 201 and no passwordHash in the response; hash stored, not plain', async () => {
  const res = await withCsrf(supertest(app).post('/api/auth/register')).send({
    name: 'Alice',
    username: 'alice',
    password: 'password123'
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.username, 'alice');
  assert.equal(res.body.user.role, 'student');
  assert.equal(res.body.user.passwordHash, undefined);

  const saved = await User.findOne({ username: 'alice' }).select('+passwordHash');
  assert.ok(saved.passwordHash.startsWith('$2'));
  assert.notEqual(saved.passwordHash, 'password123');
});

test('register — duplicate username (different case) is rejected', async () => {
  await createUser({ name: 'Ali', username: 'ali' });
  const res = await withCsrf(supertest(app).post('/api/auth/register')).send({
    name: 'Someone',
    username: 'Ali',
    password: 'password123'
  });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'USERNAME_TAKEN');
});

test('register — short password and bad username → 400 with field errors', async () => {
  const res = await withCsrf(supertest(app).post('/api/auth/register')).send({
    name: 'A',
    username: 'Bad Name!',
    password: 'short'
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  assert.ok(res.body.error.fields.username);
  assert.ok(res.body.error.fields.password);
});

test('register — role in body is ignored (never becomes admin)', async () => {
  const res = await withCsrf(supertest(app).post('/api/auth/register')).send({
    name: 'Mallory',
    username: 'mallory',
    password: 'password123',
    role: 'admin'
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'student');
  const stored = await User.findOne({ username: 'mallory' });
  assert.equal(stored.role, 'student');
});

test('login — wrong password → 401; correct → cookie set', async () => {
  await createUser({ name: 'Bob', username: 'bob', password: 'password123' });

  const bad = await withCsrf(supertest(app).post('/api/auth/login')).send({
    username: 'bob',
    password: 'wrong'
  });
  assert.equal(bad.status, 401);
  assert.equal(bad.body.error.code, 'INVALID_CREDENTIALS');

  const good = await withCsrf(supertest(app).post('/api/auth/login')).send({
    username: 'bob',
    password: 'password123'
  });
  assert.equal(good.status, 200);
  const cookie = good.headers['set-cookie']?.[0] || '';
  assert.match(cookie, /sgs_token=/);
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Strict/i);
});

test('GET /auth/me — 401 without cookie, 200 with agent', async () => {
  await createUser({ name: 'Carol', username: 'carol' });

  const noCookie = await supertest(app).get('/api/auth/me');
  assert.equal(noCookie.status, 401);

  const agent = supertest.agent(app);
  await withCsrf(agent.post('/api/auth/login')).send({
    username: 'carol',
    password: 'password123'
  });
  const me = await agent.get('/api/auth/me');
  assert.equal(me.status, 200);
  assert.equal(me.body.user.username, 'carol');
});

test('login — NoSQL injection object in username is rejected', async () => {
  await createUser({ name: 'Dan', username: 'dan' });
  const res = await withCsrf(supertest(app).post('/api/auth/login')).send({
    username: { $gt: '' },
    password: 'password123'
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
});
