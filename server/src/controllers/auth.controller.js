import User from '../models/User.js';
import { validateLogin, validateRegister } from '../validators/auth.validator.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/token.js';
import { toUserDTO } from '../utils/serialize.js';
import { badRequest, conflict, unauthorized } from '../utils/HttpError.js';

export async function register(req, res, next) {
  try {
    const { value, errors } = validateRegister(req.body);
    if (Object.keys(errors).length) {
      return next(badRequest('Please fix the highlighted fields.', errors));
    }

    const existing = await User.findOne({ username: value.username });
    if (existing) {
      return next(conflict('USERNAME_TAKEN', 'That username is already taken.'));
    }

    const passwordHash = await User.hashPassword(value.password);
    const user = await User.create({
      name: value.name,
      username: value.username,
      passwordHash
      // role defaults to 'student'; any role in the body is ignored.
    });

    setAuthCookie(res, signToken(user));
    res.status(201).json({ user: toUserDTO(user) });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { value, errors } = validateLogin(req.body);
    if (Object.keys(errors).length) {
      return next(badRequest('Please fix the highlighted fields.', errors));
    }

    // Need the hash explicitly because it is select:false.
    const user = await User.findOne({ username: value.username }).select('+passwordHash');
    if (!user) {
      return next(unauthorized('Invalid username or password.', 'INVALID_CREDENTIALS'));
    }
    const ok = await user.verifyPassword(value.password);
    if (!ok) {
      return next(unauthorized('Invalid username or password.', 'INVALID_CREDENTIALS'));
    }

    setAuthCookie(res, signToken(user));
    res.json({ user: toUserDTO(user) });
  } catch (err) {
    next(err);
  }
}

export function logout(_req, res) {
  clearAuthCookie(res);
  res.status(204).end();
}

export function me(req, res) {
  res.json({ user: toUserDTO(req.user) });
}
