import Session from '../models/Session.js';
import Course from '../models/Course.js';
import User from '../models/User.js';
import { canModifySession } from '../middleware/auth.js';
import { badRequest, conflict, forbidden, notFoundError } from '../utils/HttpError.js';
import { fmtTime, todayString, weekdayOf } from '../utils/time.js';

/** Find a session that user `userId` attends which overlaps the given slot. */
export async function findConflict({ userId, date, start, end, excludeId }) {
  const query = {
    attendees: userId,
    date,
    start: { $lt: end },
    end: { $gt: start }
  };
  if (excludeId) query._id = { $ne: excludeId };
  return Session.findOne(query).lean();
}

export async function getSessionOr404(id) {
  const session = await Session.findById(id);
  if (!session) throw notFoundError('Session');
  return session;
}

async function populateSession(id) {
  return Session.findById(id)
    .populate('organizer', 'name username')
    .populate('attendees', 'name username')
    .populate('waitlist', 'name username')
    .lean();
}

export async function getCourseNameMap() {
  const list = await Course.find({}, 'code name').lean();
  return new Map(list.map((c) => [c.code, c.name]));
}

/** Build a clash-error object, keyed to the form's `start` field. */
function clashError(conflictDoc) {
  return {
    start: `Schedule conflict with "${conflictDoc.topic}" (${fmtTime(conflictDoc.start)} – ${fmtTime(conflictDoc.end)}).`
  };
}

export async function listSessions(params, viewer) {
  const today = todayString();
  const includePast = params.includePast === true || params.includePast === 'true';
  const hideFull = params.hideFull === true || params.hideFull === 'true';
  const mineOnly = params.mine === true || params.mine === 'true';
  const course = typeof params.course === 'string' && params.course.trim() ? params.course.trim() : null;
  const day = typeof params.day === 'string' && params.day.trim() ? params.day.trim() : null;
  const q = typeof params.q === 'string' && params.q.trim() ? params.q.trim().toLowerCase() : null;

  const base = includePast ? {} : { date: { $gte: today } };
  const total = await Session.countDocuments(base);

  const query = { ...base };
  if (course) query.courseCode = course;
  if (mineOnly) {
    if (!viewer) throw badRequest('Login required for your schedule.');
    query.$or = [{ attendees: viewer._id }, { waitlist: viewer._id }];
  }

  const docs = await Session.find(query)
    .sort({ date: 1, start: 1 })
    .populate('organizer', 'name username')
    .populate('attendees', 'name username')
    .populate('waitlist', 'name username')
    .lean();

  const courseNames = await getCourseNameMap();

  const filtered = docs.filter((s) => {
    if (day && weekdayOf(s.date) !== day) return false;
    if (hideFull && (s.attendees?.length ?? 0) >= s.capacity) return false;
    if (q) {
      const courseName = (courseNames.get(s.courseCode) || '').toLowerCase();
      const organizer = (s.organizer?.name || '').toLowerCase();
      const hay = `${s.topic.toLowerCase()} ${s.location.toLowerCase()} ${s.courseCode.toLowerCase()} ${courseName} ${organizer}`;
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return { sessions: filtered, total, courseNames };
}

export async function createSession(value, user) {
  const clash = await findConflict({
    userId: user._id,
    date: value.date,
    start: value.start,
    end: value.end
  });
  if (clash) throw badRequest('Please fix the highlighted fields.', clashError(clash));

  const doc = await Session.create({
    ...value,
    organizer: user._id,
    attendees: [user._id],
    waitlist: []
  });
  return populateSession(doc._id);
}

export async function updateSession(session, value, user) {
  if (!canModifySession(user, session)) {
    throw forbidden('Only the organizer can edit this session.');
  }

  const attendeeCount = session.attendees.length;
  if (value.capacity < attendeeCount) {
    throw badRequest('Please fix the highlighted fields.', {
      capacity: `Cannot reduce below ${attendeeCount} current attendees.`
    });
  }

  // Clash check against the organizer (not the viewer, which may be an admin).
  const clash = await findConflict({
    userId: session.organizer,
    date: value.date,
    start: value.start,
    end: value.end,
    excludeId: session._id
  });
  if (clash) throw badRequest('Please fix the highlighted fields.', clashError(clash));

  Object.assign(session, value);
  await session.save();

  const promoted = await promoteFromWaitlist(session._id);
  const populated = await populateSession(session._id);
  return { session: populated, promoted };
}

export async function deleteSession(session, user) {
  if (!canModifySession(user, session)) {
    throw forbidden('Only the organizer can delete this session.');
  }
  await session.deleteOne();
}

export async function joinSession(sessionId, user) {
  const s = await getSessionOr404(sessionId);
  const userIdStr = String(user._id);

  if (s.attendees.some((a) => String(a) === userIdStr)) {
    throw conflict('ALREADY_JOINED', 'You have already joined this session.');
  }
  if (s.waitlist.some((w) => String(w) === userIdStr)) {
    throw conflict('ALREADY_WAITLISTED', 'You are already on the waitlist for this session.');
  }
  const clash = await findConflict({
    userId: user._id,
    date: s.date,
    start: s.start,
    end: s.end,
    excludeId: s._id
  });
  if (clash) {
    throw conflict(
      'SCHEDULE_CONFLICT',
      `Schedule conflict with "${clash.topic}" (${fmtTime(clash.start)} – ${fmtTime(clash.end)}).`
    );
  }

  const updated = await Session.findOneAndUpdate(
    {
      _id: s._id,
      attendees: { $ne: user._id },
      $expr: { $lt: [{ $size: '$attendees' }, '$capacity'] }
    },
    {
      $push: { attendees: user._id },
      $pull: { waitlist: user._id }
    },
    { new: true }
  );
  if (!updated) {
    const err = conflict('SESSION_FULL', `"${s.topic}" is already full. You can join the waitlist.`);
    err.fields = { canWaitlist: true };
    throw err;
  }

  return populateSession(updated._id);
}

export async function leaveSession(sessionId, user) {
  const s = await getSessionOr404(sessionId);
  if (String(s.organizer) === String(user._id)) {
    throw conflict('ORGANIZER_CANNOT_LEAVE', 'Organizers cannot leave their own session.');
  }
  const result = await Session.updateOne(
    { _id: s._id, attendees: user._id },
    { $pull: { attendees: user._id } }
  );
  if (result.modifiedCount === 0) {
    throw conflict('NOT_A_MEMBER', 'You are not in this session.');
  }

  const promoted = await promoteFromWaitlist(s._id);
  const populated = await populateSession(s._id);
  return { session: populated, promoted };
}

export async function joinWaitlist(sessionId, user) {
  const s = await getSessionOr404(sessionId);
  const userIdStr = String(user._id);

  if (s.attendees.some((a) => String(a) === userIdStr)) {
    throw conflict('ALREADY_JOINED', 'You have already joined this session.');
  }
  if (s.waitlist.some((w) => String(w) === userIdStr)) {
    throw conflict('ALREADY_WAITLISTED', 'You are already on the waitlist.');
  }
  if (s.attendees.length < s.capacity) {
    throw conflict('SEATS_AVAILABLE', 'Seats are available. Join the session directly.');
  }

  const updated = await Session.findOneAndUpdate(
    { _id: s._id, waitlist: { $ne: user._id }, attendees: { $ne: user._id } },
    { $push: { waitlist: user._id } },
    { new: true }
  );
  if (!updated) {
    throw conflict('ALREADY_WAITLISTED', 'You are already on the waitlist.');
  }

  const position = updated.waitlist.findIndex((w) => String(w) === userIdStr) + 1;
  const populated = await populateSession(updated._id);
  return { session: populated, position };
}

export async function leaveWaitlist(sessionId, user) {
  const s = await getSessionOr404(sessionId);
  const result = await Session.updateOne(
    { _id: s._id, waitlist: user._id },
    { $pull: { waitlist: user._id } }
  );
  if (result.modifiedCount === 0) {
    throw conflict('NOT_ON_WAITLIST', 'You are not on the waitlist.');
  }
  return populateSession(s._id);
}

/**
 * Walk the waitlist in order; for each candidate, try an atomic "attendees size
 * below capacity" push. Skip anyone with a time clash (they stay on the
 * waitlist). Returns the user docs of everyone promoted, so the caller can
 * include their names in a message.
 */
export async function promoteFromWaitlist(sessionId) {
  const promoted = [];
  // Loop until no eligible candidate can be moved.
  // The "for ... of" over waitlist scans fresh each iteration.
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const s = await Session.findById(sessionId).lean();
    if (!s) break;
    if (!s.waitlist?.length) break;
    if (s.attendees.length >= s.capacity) break;

    let moved = false;
    for (const candidateId of s.waitlist) {
      const clash = await findConflict({
        userId: candidateId,
        date: s.date,
        start: s.start,
        end: s.end,
        excludeId: s._id
      });
      if (clash) continue;
      const updated = await Session.findOneAndUpdate(
        {
          _id: s._id,
          waitlist: candidateId,
          attendees: { $ne: candidateId },
          $expr: { $lt: [{ $size: '$attendees' }, '$capacity'] }
        },
        {
          $push: { attendees: candidateId },
          $pull: { waitlist: candidateId }
        },
        { new: true }
      );
      if (updated) {
        const user = await User.findById(candidateId, 'name username').lean();
        if (user) promoted.push(user);
        moved = true;
        break; // Re-scan from the top of the (now shorter) waitlist.
      }
    }
    if (!moved) break;
  }
  return promoted;
}
