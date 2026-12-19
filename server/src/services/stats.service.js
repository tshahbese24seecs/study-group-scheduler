import Session from '../models/Session.js';
import { todayString, weekdayOf } from '../utils/time.js';

export async function getStats(viewer) {
  const today = todayString();
  const match = { date: { $gte: today } };

  // Per-course aggregation, joining course name via $lookup.
  const perCourse = await Session.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$courseCode',
        sessions: { $sum: 1 },
        seatsTaken: { $sum: { $size: '$attendees' } },
        seats: { $sum: '$capacity' },
        waitlisted: { $sum: { $size: '$waitlist' } }
      }
    },
    {
      $lookup: {
        from: 'courses',
        localField: '_id',
        foreignField: 'code',
        as: 'course'
      }
    },
    {
      $project: {
        _id: 0,
        courseCode: '$_id',
        courseName: { $first: '$course.name' },
        sessions: 1,
        seatsTaken: 1,
        seats: 1,
        waitlisted: 1
      }
    },
    { $sort: { sessions: -1, courseCode: 1 } }
  ]);

  for (const c of perCourse) {
    c.fillRate = c.seats ? Math.round((c.seatsTaken / c.seats) * 100) : 0;
  }

  const totalSessions = perCourse.reduce((n, c) => n + c.sessions, 0);
  const seats = perCourse.reduce((n, c) => n + c.seats, 0);
  const seatsTaken = perCourse.reduce((n, c) => n + c.seatsTaken, 0);
  const fillRate = seats ? Math.round((seatsTaken / seats) * 100) : 0;

  // Busiest day of week — scan session dates.
  const upcoming = await Session.find(match, 'date').lean();
  const dayCounts = new Map();
  for (const s of upcoming) {
    const d = weekdayOf(s.date);
    dayCounts.set(d, (dayCounts.get(d) || 0) + 1);
  }
  let busiestDay = null;
  let busiestCount = 0;
  for (const [day, count] of dayCounts) {
    if (count > busiestCount) {
      busiestDay = day;
      busiestCount = count;
    }
  }

  let mine = null;
  if (viewer) {
    const [joined, organizing, waitlisted] = await Promise.all([
      Session.countDocuments({ ...match, attendees: viewer._id }),
      Session.countDocuments({ ...match, organizer: viewer._id }),
      Session.countDocuments({ ...match, waitlist: viewer._id })
    ]);
    mine = { joined, organizing, waitlisted };
  }

  return {
    totals: { totalSessions, seats, seatsTaken, fillRate, busiestDay },
    perCourse,
    mine
  };
}
