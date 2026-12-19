import { getStats } from '../services/stats.service.js';

export async function get(req, res, next) {
  try {
    const stats = await getStats(req.user);
    res.json(stats);
  } catch (err) {
    next(err);
  }
}
