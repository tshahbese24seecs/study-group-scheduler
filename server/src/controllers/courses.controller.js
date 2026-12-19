import Course from '../models/Course.js';

export async function list(_req, res, next) {
  try {
    const courses = await Course.find({}, 'code name').sort({ code: 1 }).lean();
    res.json({
      courses: courses.map((c) => ({ code: c.code, name: c.name }))
    });
  } catch (err) {
    next(err);
  }
}
