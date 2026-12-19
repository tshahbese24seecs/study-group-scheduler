import mongoose from 'mongoose';
import { HttpError } from '../utils/HttpError.js';

export function validateObjectId(param = 'id') {
  return (req, _res, next) => {
    if (!mongoose.isValidObjectId(req.params[param])) {
      return next(new HttpError(400, 'INVALID_ID', 'The id is not valid.'));
    }
    next();
  };
}
