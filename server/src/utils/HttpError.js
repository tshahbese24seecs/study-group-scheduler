export class HttpError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    if (fields) this.fields = fields;
  }
}

export const badRequest = (message, fields) =>
  new HttpError(400, 'VALIDATION_ERROR', message, fields);

export const unauthorized = (message = 'Please log in to continue.', code = 'UNAUTHENTICATED') =>
  new HttpError(401, code, message);

export const forbidden = (message = 'You are not allowed to do that.', code = 'FORBIDDEN') =>
  new HttpError(403, code, message);

export const notFoundError = (what = 'Resource') =>
  new HttpError(404, 'NOT_FOUND', `${what} not found.`);

export const conflict = (code, message, fields) =>
  new HttpError(409, code, message, fields);
