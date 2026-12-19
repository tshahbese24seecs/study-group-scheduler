import { seedDatabase } from '../services/seed.service.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/HttpError.js';

export async function reset(_req, res, next) {
  try {
    if (!env.seedPassword) {
      throw new HttpError(500, 'SEED_PASSWORD_MISSING', 'Server is missing SEED_PASSWORD.');
    }
    const counts = await seedDatabase({ fresh: false, password: env.seedPassword });
    res.json({ message: 'Demo data restored.', counts });
  } catch (err) {
    next(err);
  }
}
