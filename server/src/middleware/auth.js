import mongoose from 'mongoose';
import User from '../models/User.js';
import { COOKIE_NAME, verifyToken } from '../utils/token.js';
import { unauthorized, forbidden } from '../utils/HttpError.js';

export async function loadUser(req, _res, next) {
  req.user = null;
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) return next();
    const payload = verifyToken(token);
    if (!payload || !mongoose.isValidObjectId(payload.sub)) return next();
    const user = await User.findById(payload.sub);
    if (user) req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req, _res, next) {
  if (!req.user) return next(unauthorized());
  next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    next();
  };
}

export function canModifySession(user, session) {
  if (!user || !session) return false;
  if (user.role === 'admin') return true;
  return String(session.organizer?._id ?? session.organizer) === String(user._id);
}
