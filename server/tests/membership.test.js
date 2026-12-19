import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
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

async function seedSession(agent, overrides = {}) {
  const res = await withCsrf(agent.post('/api/sessions')).send(validSession(overrides));
  return res.body.session;
}

test('join once → 200; joining twice → 409 ALREADY_JOINED', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  await createUser({ name: 'Bob', username: 'bob' });
  const alice = await agentFor(app, 'alice');
  const bob = await agentFor(app, 'bob');
  const s = await seedSession(alice);

  const first = await withCsrf(bob.post(`/api/sessions/${s.id}/join`));
  assert.equal(first.status, 200);
  const second = await withCsrf(bob.post(`/api/sessions/${s.id}/join`));
  assert.equal(second.status, 409);
  assert.equal(second.body.error.code, 'ALREADY_JOINED');
});

test('join a full session → 409 SESSION_FULL (and canWaitlist flag)', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  await createUser({ name: 'Bob', username: 'bob' });
  await createUser({ name: 'Carol', username: 'carol' });
  const alice = await agentFor(app, 'alice');
  const bob = await agentFor(app, 'bob');
  const carol = await agentFor(app, 'carol');

  const s = await seedSession(alice, { capacity: 2 });
  const okBob = await withCsrf(bob.post(`/api/sessions/${s.id}/join`));
  assert.equal(okBob.status, 200);

  const full = await withCsrf(carol.post(`/api/sessions/${s.id}/join`));
  assert.equal(full.status, 409);
  assert.equal(full.body.error.code, 'SESSION_FULL');
  assert.equal(full.body.error.fields.canWaitlist, true);
});

test('overlap on the same date → 409; back-to-back → 200', async () => {
  // Three separate organizers so Alice's "create" clash guard doesn't trip.
  await createUser({ name: 'Orga', username: 'orga' });
  await createUser({ name: 'Orgb', username: 'orgb' });
  await createUser({ name: 'Orgc', username: 'orgc' });
  await createUser({ name: 'Bob', username: 'bob' });

  const a = await agentFor(app, 'orga');
  const b = await agentFor(app, 'orgb');
  const c = await agentFor(app, 'orgc');
  const bob = await agentFor(app, 'bob');

  const date = futureDate(2);
  const s1 = await seedSession(a, { date, start: '10:00', end: '12:00' });
  const s2 = await seedSession(b, {
    date,
    start: '11:00',
    end: '13:00',
    topic: 'Overlap'
  });
  const s3 = await seedSession(c, {
    date,
    start: '13:00',
    end: '14:00',
    topic: 'Backtoback'
  });

  // Bob joins s1 first.
  await withCsrf(bob.post(`/api/sessions/${s1.id}/join`));
  // Overlapping join
  const conflict = await withCsrf(bob.post(`/api/sessions/${s2.id}/join`));
  assert.equal(conflict.status, 409);
  assert.equal(conflict.body.error.code, 'SCHEDULE_CONFLICT');
  // Back-to-back join
  const ok = await withCsrf(bob.post(`/api/sessions/${s3.id}/join`));
  assert.equal(ok.status, 200);
});

test('organizer leave → 409; leaving a session you are not in → 409', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  await createUser({ name: 'Bob', username: 'bob' });
  const alice = await agentFor(app, 'alice');
  const bob = await agentFor(app, 'bob');

  const s = await seedSession(alice);
  const org = await withCsrf(alice.post(`/api/sessions/${s.id}/leave`));
  assert.equal(org.status, 409);
  assert.equal(org.body.error.code, 'ORGANIZER_CANNOT_LEAVE');

  const notMember = await withCsrf(bob.post(`/api/sessions/${s.id}/leave`));
  assert.equal(notMember.status, 409);
  assert.equal(notMember.body.error.code, 'NOT_A_MEMBER');
});

test('waitlist: 409 when seats are available; 200 with positions when full', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  await createUser({ name: 'Bob', username: 'bob' });
  await createUser({ name: 'Carol', username: 'carol' });
  await createUser({ name: 'Dan', username: 'dan' });

  const alice = await agentFor(app, 'alice');
  const bob = await agentFor(app, 'bob');
  const carol = await agentFor(app, 'carol');
  const dan = await agentFor(app, 'dan');

  const s = await seedSession(alice, { capacity: 2 });

  // Bob tries to waitlist while a seat is open → 409 SEATS_AVAILABLE
  const early = await withCsrf(bob.post(`/api/sessions/${s.id}/waitlist`));
  assert.equal(early.status, 409);
  assert.equal(early.body.error.code, 'SEATS_AVAILABLE');

  // Fill the session
  await withCsrf(bob.post(`/api/sessions/${s.id}/join`));

  const carolRes = await withCsrf(carol.post(`/api/sessions/${s.id}/waitlist`));
  assert.equal(carolRes.status, 200);
  assert.equal(carolRes.body.position, 1);

  const danRes = await withCsrf(dan.post(`/api/sessions/${s.id}/waitlist`));
  assert.equal(danRes.status, 200);
  assert.equal(danRes.body.position, 2);
});

test('leave by an attendee promotes the first eligible waitlisted user', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  await createUser({ name: 'Bob', username: 'bob' });
  await createUser({ name: 'Carol', username: 'carol' });

  const alice = await agentFor(app, 'alice');
  const bob = await agentFor(app, 'bob');
  const carol = await agentFor(app, 'carol');

  const s = await seedSession(alice, { capacity: 2 });
  await withCsrf(bob.post(`/api/sessions/${s.id}/join`));
  await withCsrf(carol.post(`/api/sessions/${s.id}/waitlist`));

  const leave = await withCsrf(bob.post(`/api/sessions/${s.id}/leave`));
  assert.equal(leave.status, 200);
  assert.equal(leave.body.promoted.length, 1);
  assert.equal(leave.body.promoted[0].name, 'Carol');

  const doc = await Session.findById(s.id).lean();
  assert.equal(doc.waitlist.length, 0);
  assert.equal(doc.attendees.length, 2);
});

test('promotion skips a waitlisted user with a time clash', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  await createUser({ name: 'Blake', username: 'blake' });
  await createUser({ name: 'Bob', username: 'bob' });
  await createUser({ name: 'Carol', username: 'carol' });
  await createUser({ name: 'Dan', username: 'dan' });

  const alice = await agentFor(app, 'alice');
  const blake = await agentFor(app, 'blake');
  const bob = await agentFor(app, 'bob');
  const carol = await agentFor(app, 'carol');
  const dan = await agentFor(app, 'dan');

  const date = futureDate(2);
  const full = await seedSession(alice, { date, start: '10:00', end: '11:00', capacity: 2 });
  // Give Carol an overlapping commitment so she can't be promoted.
  // Blake organises "Other" so alice doesn't clash with herself at create time.
  const other = await seedSession(blake, {
    date,
    start: '10:30',
    end: '11:30',
    topic: 'Other',
    capacity: 3
  });
  await withCsrf(carol.post(`/api/sessions/${other.id}/join`));

  // Fill 'full' with Bob so capacity is reached.
  await withCsrf(bob.post(`/api/sessions/${full.id}/join`));
  // Carol and Dan join waitlist (Carol first).
  await withCsrf(carol.post(`/api/sessions/${full.id}/waitlist`));
  await withCsrf(dan.post(`/api/sessions/${full.id}/waitlist`));

  // Bob leaves — Carol has a clash, Dan should be promoted instead.
  const leave = await withCsrf(bob.post(`/api/sessions/${full.id}/leave`));
  assert.equal(leave.body.promoted.length, 1);
  assert.equal(leave.body.promoted[0].name, 'Dan');

  const doc = await Session.findById(full.id).lean();
  const waitlistStrs = doc.waitlist.map(String);
  // Carol is still on the waitlist.
  assert.equal(waitlistStrs.length, 1);
});

test('raising capacity promotes waitlisted users up to the new cap', async () => {
  await createUser({ name: 'Alice', username: 'alice' });
  await createUser({ name: 'Bob', username: 'bob' });
  await createUser({ name: 'Carol', username: 'carol' });
  await createUser({ name: 'Dan', username: 'dan' });

  const alice = await agentFor(app, 'alice');
  const bob = await agentFor(app, 'bob');
  const carol = await agentFor(app, 'carol');
  const dan = await agentFor(app, 'dan');

  const s = await seedSession(alice, { capacity: 2 });
  await withCsrf(bob.post(`/api/sessions/${s.id}/join`)); // fill
  await withCsrf(carol.post(`/api/sessions/${s.id}/waitlist`));
  await withCsrf(dan.post(`/api/sessions/${s.id}/waitlist`));

  const res = await withCsrf(alice.put(`/api/sessions/${s.id}`)).send(
    validSession({ capacity: 4 })
  );
  assert.equal(res.status, 200);
  assert.equal(res.body.promoted.length, 2);

  const doc = await Session.findById(s.id).lean();
  assert.equal(doc.attendees.length, 4);
  assert.equal(doc.waitlist.length, 0);
});
