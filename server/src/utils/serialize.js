export function toUserDTO(user) {
  if (!user) return null;
  return {
    id: String(user._id ?? user.id),
    name: user.name,
    username: user.username,
    role: user.role
  };
}

/**
 * Turn a populated session (lean or document) into the shape the client reads.
 * `viewer` is the request's User doc or null.
 * `courseNames` is a Map<code, name>.
 */
export function toSessionDTO(s, viewer, courseNames) {
  const attendees = (s.attendees || []).map((a) => ({
    id: String(a._id ?? a.id ?? a),
    name: a.name ?? null
  }));
  const organizer = s.organizer
    ? {
        id: String(s.organizer._id ?? s.organizer.id ?? s.organizer),
        name: s.organizer.name ?? null
      }
    : null;
  const waitlistIds = (s.waitlist || []).map((w) => String(w._id ?? w.id ?? w));
  const attendeeCount = attendees.length;
  const isFull = attendeeCount >= s.capacity;

  let viewerInfo = null;
  if (viewer) {
    const vid = String(viewer._id);
    const hasJoined = attendees.some((a) => a.id === vid);
    const onWaitlist = waitlistIds.includes(vid);
    const isOrganizer = organizer ? organizer.id === vid : false;
    viewerInfo = {
      isOrganizer,
      hasJoined,
      onWaitlist,
      waitlistPosition: onWaitlist ? waitlistIds.indexOf(vid) + 1 : null,
      canEdit: isOrganizer || viewer.role === 'admin'
    };
  }

  return {
    id: String(s._id ?? s.id),
    courseCode: s.courseCode,
    courseName: courseNames?.get(s.courseCode) ?? null,
    topic: s.topic,
    date: s.date,
    start: s.start,
    end: s.end,
    capacity: s.capacity,
    location: s.location,
    organizer,
    attendees,
    attendeeCount,
    isFull,
    waitlistCount: waitlistIds.length,
    viewer: viewerInfo,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt
  };
}
