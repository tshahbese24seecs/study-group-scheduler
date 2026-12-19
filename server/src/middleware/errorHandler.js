import mongoose from 'mongoose';
import { HttpError } from '../utils/HttpError.js';
import { env } from '../config/env.js';

export function notFound(req, res) {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'Route not found.' }
  });
}

export function errorHandler(err, req, res, _next) {
  // Known HTTP errors
  if (err instanceof HttpError) {
    const body = { error: { code: err.code, message: err.message } };
    if (err.fields) body.error.fields = err.fields;
    return res.status(err.status).json(body);
  }

  // Body-parser malformed JSON
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON.' }
    });
  }

  // Mongoose validation
  if (err instanceof mongoose.Error.ValidationError) {
    const fields = {};
    for (const [key, val] of Object.entries(err.errors)) {
      fields[key] = val.message;
    }
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please fix the highlighted fields.',
        fields
      }
    });
  }

  // Mongoose cast (bad id in query)
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      error: { code: 'INVALID_ID', message: 'The id is not valid.' }
    });
  }

  // Duplicate key
  if (err && err.code === 11000) {
    return res.status(409).json({
      error: { code: 'DUPLICATE', message: 'That value is already taken.' }
    });
  }

  // Unknown — log server-side, send generic message to client
  console.error('[error]', err);
  const body = { error: { code: 'SERVER_ERROR', message: 'Something went wrong.' } };
  if (!env.isProduction && err && err.message) body.error.detail = err.message;
  res.status(500).json(body);
}
