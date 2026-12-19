import { forbidden } from '../utils/HttpError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF protection via a custom request header. Browsers do not add
 * X-Requested-With across sites without the author's cooperation, so a
 * cross-site <form> or image cannot hit our unsafe endpoints. Combined with
 * SameSite=Strict on the auth cookie, this blocks CSRF without a token.
 */
export function requireCsrfHeader(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const header = req.get('X-Requested-With');
  if (header !== 'fetch') {
    return next(
      forbidden('Missing or invalid CSRF header.', 'CSRF_HEADER_MISSING')
    );
  }
  next();
}
