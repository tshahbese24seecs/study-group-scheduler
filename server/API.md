# Study Group Scheduler — API

Base URL: `/api`. All bodies and responses are JSON.

**CSRF.** Every unsafe method (POST, PUT, DELETE) must include the request header `X-Requested-With: fetch`. Browsers do not add that header cross-site, so combined with the `SameSite=Strict` auth cookie it blocks CSRF.

**Authentication.** `POST /api/auth/login` and `POST /api/auth/register` set an httpOnly cookie named `sgs_token` (a signed JWT). `POST /api/auth/logout` clears it. The cookie is never readable by JavaScript.

**Errors** have this shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Please fix the highlighted fields.",
             "fields": { "end": "End time must be after start time." } } }
```

Status codes used: 200, 201, 204, 400, 401, 403, 404, 409, 500.

---

## Authentication

| Method | Path | Auth | Request body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/register` | — | `{ name, username, password }` | 201 `{ user }` + cookie | 400 VALIDATION_ERROR, 409 USERNAME_TAKEN |
| POST | `/auth/login` | — | `{ username, password }` | 200 `{ user }` + cookie | 400, 401 INVALID_CREDENTIALS |
| POST | `/auth/logout` | — | — | 204 | — |
| GET  | `/auth/me` | user | — | 200 `{ user }` | 401 |

`user` = `{ id, name, username, role }`. `role` is `student` or `admin`. The client cannot create an admin (any `role` in the request body is ignored).

## Courses

| Method | Path | Success |
|---|---|---|
| GET | `/courses` | 200 `{ courses: [{ code, name }] }` |

## Sessions

Query string (all optional):

| Parameter | Meaning |
|---|---|
| `course` | course code (exact match) |
| `day` | Monday … Sunday |
| `q` | case-insensitive keyword over topic, location, course code/name, organizer |
| `hideFull` | `true` to hide full sessions |
| `mine` | `true` to list only the viewer's sessions (joined or waitlisted); requires login |
| `includePast` | `true` to include past sessions (default: only today and later) |

| Method | Path | Auth | Body / notes | Success | Errors |
|---|---|---|---|---|---|
| GET | `/sessions` | optional | query above | 200 `{ sessions, count, total }` | 400 if `mine` and not logged in |
| GET | `/sessions/:id` | optional | | 200 `{ session }` | 400 INVALID_ID, 404 |
| POST | `/sessions` | user | session fields | 201 `{ message, session }` | 400, 401 |
| PUT | `/sessions/:id` | organizer or admin | session fields | 200 `{ message, session, promoted }` | 400, 401, 403, 404 |
| DELETE | `/sessions/:id` | organizer or admin | | 204 | 401, 403, 404 |
| POST | `/sessions/:id/join` | user | | 200 `{ message, session }` | 409 ALREADY_JOINED / ALREADY_WAITLISTED / SCHEDULE_CONFLICT / SESSION_FULL |
| POST | `/sessions/:id/leave` | user | | 200 `{ message, session, promoted }` | 409 ORGANIZER_CANNOT_LEAVE / NOT_A_MEMBER |
| POST | `/sessions/:id/waitlist` | user | | 200 `{ message, session, position }` | 409 ALREADY_JOINED / ALREADY_WAITLISTED / SEATS_AVAILABLE |
| DELETE | `/sessions/:id/waitlist` | user | | 200 `{ message, session }` | 409 NOT_ON_WAITLIST |

Session fields:

```json
{
  "courseCode": "CS-344",
  "topic": "Node.js",
  "date": "2026-12-25",
  "start": "16:00",
  "end":   "18:00",
  "capacity": 3,
  "location": "Retro"
}
```

Session DTO:

```json
{
  "id": "…",
  "courseCode": "CS-344", "courseName": "Web Engineering",
  "topic": "Node.js", "date": "2026-12-25",
  "start": "16:00", "end": "18:00",
  "capacity": 3, "location": "Retro",
  "organizer": { "id": "…", "name": "Daniyal" },
  "attendees": [{ "id": "…", "name": "Daniyal" }],
  "attendeeCount": 1, "isFull": false, "waitlistCount": 0,
  "viewer": {
    "isOrganizer": true, "hasJoined": true, "onWaitlist": false,
    "waitlistPosition": null, "canEdit": true
  },
  "createdAt": "…", "updatedAt": "…"
}
```

`viewer` is `null` when nobody is logged in.

## Stats

| Method | Path | Success |
|---|---|---|
| GET | `/stats` | 200 `{ totals, perCourse, mine }` |

```json
{
  "totals": {
    "totalSessions": 7, "seats": 32, "seatsTaken": 19, "fillRate": 59,
    "busiestDay": "Friday"
  },
  "perCourse": [
    { "courseCode": "MATH-101", "courseName": "Calculus and Analytical Geometry",
      "sessions": 2, "seats": 10, "seatsTaken": 6, "waitlisted": 0, "fillRate": 60 }
  ],
  "mine": { "joined": 2, "organizing": 1, "waitlisted": 0 }
}
```

`mine` is `null` when the request is unauthenticated.

## Admin

| Method | Path | Auth | Success |
|---|---|---|---|
| POST | `/admin/reset` | admin | 200 `{ message, counts }` — restores the demo courses and sessions; keeps every registered user |

## Health

| Method | Path | Success |
|---|---|---|
| GET | `/health` | 200 `{ ok: true }` |

---

## Error codes (summary)

| Code | Status | When |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Field-level validation failed (`fields` object attached) |
| `INVALID_JSON` | 400 | Request body was not parseable JSON |
| `INVALID_ID` | 400 | A path id is not a valid Mongo ObjectId |
| `UNAUTHENTICATED` | 401 | Login required |
| `INVALID_CREDENTIALS` | 401 | Login failed |
| `FORBIDDEN` | 403 | Role or ownership check failed |
| `CSRF_HEADER_MISSING` | 403 | Unsafe request without `X-Requested-With: fetch` |
| `NOT_FOUND` | 404 | Resource or route missing |
| `ALREADY_JOINED` | 409 | Join requested but you're already in |
| `ALREADY_WAITLISTED` | 409 | Waitlist requested but you're already on it |
| `SCHEDULE_CONFLICT` | 409 | You have another session that overlaps |
| `SESSION_FULL` | 409 | No seat available; waitlist is possible |
| `SEATS_AVAILABLE` | 409 | Waitlist refused because seats are available |
| `ORGANIZER_CANNOT_LEAVE` | 409 | Organizer tried to leave their own session |
| `NOT_A_MEMBER` | 409 | Leaving a session you weren't in |
| `NOT_ON_WAITLIST` | 409 | Leaving a waitlist you weren't on |
| `USERNAME_TAKEN` | 409 | Register with a taken username |
| `DUPLICATE` | 409 | Any other unique-index collision |
| `SERVER_ERROR` | 500 | Unexpected failure (details logged server-side only) |
