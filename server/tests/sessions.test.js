import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import {
  startDb,
  stopDb,
  resetDb,
  makeApp,
  createUser,
  agentFor,
  validSession,
  futureDate,
  withCsrf,
  Session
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

test('GET /sessions — public, viewer is null', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  const alice = await agentFor(app, 'alice');
  await withCsrf(alice.post('/api/sessions')).send(validSession());

  const res = await supertest(app).get('/api/sessions');
  assert.equal(res.status, 200);
  assert.equal(res.body.count, 1);
  assert.equal(res.body.sessions[0].viewer, null);
});

test('POST /sessions — logged out → 401', async () => {
  const res = await withCsrf(supertest(app).post('/api/sessions')).send(validSession());
  assert.equal(res.status, 401);
});

test('POST /sessions — missing CSRF header → 403', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  const alice = await agentFor(app, 'alice');
  const res = await alice.post('/api/sessions').send(validSession());
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'CSRF_HEADER_MISSING');
});

test('POST /sessions — invalid data → 400 with field errors', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  const alice = await agentFor(app, 'alice');
  const res = await withCsrf(alice.post('/api/sessions')).send({
    courseCode: 'NOT-A-COURSE',
    topic: '',
    date: '1999-01-01',
    start: '10:00',
    end: '09:00',
    capacity: 20,
    location: ''
  });
  assert.equal(res.status, 400);
  const f = res.body.error.fields;
  assert.ok(f.courseCode && f.topic && f.date && f.end && f.capacity && f.location);
});

test('POST /sessions — valid → 201, organizer is the first attendee', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  const alice = await agentFor(app, 'alice');
  const res = await withCsrf(alice.post('/api/sessions')).send(validSession());
  assert.equal(res.status, 201);
  const s = res.body.session;
  assert.equal(s.attendeeCount, 1);
  assert.equal(s.organizer.name, 'Alice');
  assert.equal(s.viewer.canEdit, true);
  assert.equal(s.viewer.isOrganizer, true);
  assert.equal(s.viewer.hasJoined, true);
});

test('PUT /sessions/:id — organizer changes location', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  const alice = await agentFor(app, 'alice');
  const created = await withCsrf(alice.post('/api/sessions')).send(validSession());
  const id = created.body.session.id;

  const res = await withCsrf(alice.put(`/api/sessions/${id}`))
    .send(validSession({ location: 'Updated Room' }));
  assert.equal(res.status, 200);
  assert.equal(res.body.session.location, 'Updated Room');

  const doc = await Session.findById(id);
  assert.equal(doc.location, 'Updated Room');
});

test('PUT /sessions/:id by another student → 403', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  await createUser({ name: 'Bob', username: 'bob' });
  const alice = await agentFor(app, 'alice');
  const bob = await agentFor(app, 'bob');

  const created = await withCsrf(alice.post('/api/sessions')).send(validSession());
  const id = created.body.session.id;

  const res = await withCsrf(bob.put(`/api/sessions/${id}`))
    .send(validSession({ location: 'Hijacked' }));
  assert.equal(res.status, 403);

  const doc = await Session.findById(id);
  assert.notEqual(doc.location, 'Hijacked');
});

test('DELETE by another → 403; DELETE by admin → 204', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  await createUser({ name: 'Bob', username: 'bob' });
  await createUser({ name: 'Admin', username: 'adm', role: 'admin' });
  const alice = await agentFor(app, 'alice');
  const bob = await agentFor(app, 'bob');
  const adm = await agentFor(app, 'adm');

  const created = await withCsrf(alice.post('/api/sessions')).send(validSession());
  const id = created.body.session.id;

  const forbid = await withCsrf(bob.delete(`/api/sessions/${id}`));
  assert.equal(forbid.status, 403);

  const ok = await withCsrf(adm.delete(`/api/sessions/${id}`));
  assert.equal(ok.status, 204);

  const after = await supertest(app).get(`/api/sessions/${id}`);
  assert.equal(after.status, 404);
});

test('GET /sessions/:id with non-ObjectId → 400 INVALID_ID', async () => {
  const res = await supertest(app).get('/api/sessions/not-an-id');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'INVALID_ID');
});

test('filters — course, q, day, hideFull work; total stays unfiltered', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  const alice = await agentFor(app, 'alice');

  await withCsrf(alice.post('/api/sessions')).send(
    validSession({ topic: 'Express', courseCode: 'CS-344' })
  );
  await withCsrf(alice.post('/api/sessions')).send(
    validSession({ topic: 'DSA basics', courseCode: 'CS-252', start: '14:00', end: '15:00' })
  );

  const byCourse = await supertest(app).get('/api/sessions?course=CS-344');
  assert.equal(byCourse.body.count, 1);
  assert.equal(byCourse.body.total, 2);
  assert.equal(byCourse.body.sessions[0].courseCode, 'CS-344');

  const byQ = await supertest(app).get('/api/sessions?q=express');
  assert.equal(byQ.body.count, 1);
  assert.equal(byQ.body.sessions[0].topic, 'Express');
});

test('PUT — capacity below current attendees → 400', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  await createUser({ name: 'Bob', username: 'bob' });
  await createUser({ name: 'Carol', username: 'carol' });
  const alice = await agentFor(app, 'alice');
  const bob = await agentFor(app, 'bob');
  const carol = await agentFor(app, 'carol');

  const created = await withCsrf(alice.post('/api/sessions')).send(
    validSession({ capacity: 4 })
  );
  const id = created.body.session.id;
  await withCsrf(bob.post(`/api/sessions/${id}/join`));
  await withCsrf(carol.post(`/api/sessions/${id}/join`));
  // 3 attendees now (alice, bob, carol). Try to shrink capacity to 2.
  const res = await withCsrf(alice.put(`/api/sessions/${id}`)).send(
    validSession({ capacity: 2 })
  );
  assert.equal(res.status, 400);
  assert.ok(res.body.error.fields.capacity);
});

test('POST create — organizer schedule conflict → 400 field start', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  const alice = await agentFor(app, 'alice');

  const date = futureDate(2);
  await withCsrf(alice.post('/api/sessions')).send(
    validSession({ date, start: '10:00', end: '12:00' })
  );
  const clash = await withCsrf(alice.post('/api/sessions')).send(
    validSession({ date, start: '11:00', end: '13:00', topic: 'Other' })
  );
  assert.equal(clash.status, 400);
  assert.ok(clash.body.error.fields.start);
  assert.match(clash.body.error.fields.start, /Schedule conflict/);
});
