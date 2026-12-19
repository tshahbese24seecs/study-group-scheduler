import Session from '../models/Session.js';
import Course from '../models/Course.js';
import * as svc from '../services/session.service.js';
import { validateSessionInput } from '../validators/session.validator.js';
import { toSessionDTO } from '../utils/serialize.js';
import { badRequest, forbidden, notFoundError } from '../utils/HttpError.js';
import { canModifySession } from '../middleware/auth.js';
import { todayString } from '../utils/time.js';

async function populatedById(id) {
  return Session.findById(id)
    .populate('organizer', 'name username')
    .populate('attendees', 'name username')
    .populate('waitlist', 'name username')
    .lean();
}

async function loadCourseCodes() {
  const courses = await Course.find({}, 'code').lean();
  return new Set(courses.map((c) => c.code));
}

export async function list(req, res, next) {
  try {
    const { sessions, total, courseNames } = await svc.listSessions(req.query, req.user);
    res.json({
      sessions: sessions.map((s) => toSessionDTO(s, req.user, courseNames)),
      count: sessions.length,
      total
    });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req, res, next) {
  try {
    const s = await populatedById(req.params.id);
    if (!s) throw notFoundError('Session');
    const courseNames = await svc.getCourseNameMap();
    res.json({ session: toSessionDTO(s, req.user, courseNames) });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const courseCodes = await loadCourseCodes();
    const { value, errors } = validateSessionInput(req.body, {
      courseCodes,
      today: todayString()
    });
    if (Object.keys(errors).length) {
      return next(badRequest('Please fix the highlighted fields.', errors));
    }
    const populated = await svc.createSession(value, req.user);
    const courseNames = await svc.getCourseNameMap();
    res.status(201).json({
      message: 'Session created.',
      session: toSessionDTO(populated, req.user, courseNames)
    });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const session = await svc.getSessionOr404(req.params.id);
    // Early 403 before validation (matches the PHP version's policy).
    if (!canModifySession(req.user, session)) {
      return next(forbidden('Only the organizer can edit this session.'));
    }
    const courseCodes = await loadCourseCodes();
    const { value, errors } = validateSessionInput(req.body, {
      courseCodes,
      today: todayString()
    });
    if (Object.keys(errors).length) {
      return next(badRequest('Please fix the highlighted fields.', errors));
    }
    const { session: populated, promoted } = await svc.updateSession(session, value, req.user);
    const courseNames = await svc.getCourseNameMap();
    res.json({
      message: 'Session updated.',
      session: toSessionDTO(populated, req.user, courseNames),
      promoted: promoted.map((p) => ({ id: String(p._id), name: p.name }))
    });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const session = await svc.getSessionOr404(req.params.id);
    await svc.deleteSession(session, req.user);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

export async function join(req, res, next) {
  try {
    const populated = await svc.joinSession(req.params.id, req.user);
    const courseNames = await svc.getCourseNameMap();
    res.json({
      message: `Joined "${populated.topic}".`,
      session: toSessionDTO(populated, req.user, courseNames)
    });
  } catch (err) {
    next(err);
  }
}

export async function leave(req, res, next) {
  try {
    const { session, promoted } = await svc.leaveSession(req.params.id, req.user);
    const courseNames = await svc.getCourseNameMap();
    const promotedList = promoted.map((p) => ({ id: String(p._id), name: p.name }));
    const base = `Left "${session.topic}".`;
    const tail = promotedList.length
      ? ` ${promotedList.map((p) => p.name).join(', ')} moved off the waitlist.`
      : '';
    res.json({
      message: base + tail,
      session: toSessionDTO(session, req.user, courseNames),
      promoted: promotedList
    });
  } catch (err) {
    next(err);
  }
}

export async function joinWaitlist(req, res, next) {
  try {
    const { session, position } = await svc.joinWaitlist(req.params.id, req.user);
    const courseNames = await svc.getCourseNameMap();
    res.json({
      message: `You are #${position} on the waitlist for "${session.topic}".`,
      session: toSessionDTO(session, req.user, courseNames),
      position
    });
  } catch (err) {
    next(err);
  }
}

export async function leaveWaitlist(req, res, next) {
  try {
    const session = await svc.leaveWaitlist(req.params.id, req.user);
    const courseNames = await svc.getCourseNameMap();
    res.json({
      message: 'Removed from the waitlist.',
      session: toSessionDTO(session, req.user, courseNames)
    });
  } catch (err) {
    next(err);
  }
}
