# Assignment 3 Implementation Plan: Study Group Scheduler (MERN)

This is the implementation spec for Assignment 3 of CS 344. It extends the Assignment 2 PHP/SQLite app into a React + Express + MongoDB app. It keeps the same user problem, records and look, and adds real accounts, roles, a waitlist and a stats view.

---

## 0. Summary of decisions

| Topic | Decision |
|---|---|
| Stage history | Annotated tags `assignment-1` (`8ea03cb`) and `assignment-2` (`33c864c`). The work is done on branch `assignment-3`, merged into `main` and tagged `assignment-3`. |
| Old code | Removed from the working tree (index.php, index.html, app.js, styles.css, api/, includes/, db/, tests/manual-test-cases.md). It stays available through the tags. |
| Layout | `client/` (React + Vite, plain JavaScript) and `server/` (Express 5 + Mongoose 8, ES modules). A root `package.json` provides the build and start scripts. |
| Runtime | Node 24 (installed: v24.19.0). `.env` is loaded with Node's `--env-file-if-exists`, so there is no dotenv dependency. |
| Database | MongoDB Atlas, using the `MONGODB_URI` you add at the end. Tests use `mongodb-memory-server`. |
| Auth | bcryptjs password hashes. A JWT is stored in an httpOnly, `SameSite=Strict` cookie (`sgs_token`). |
| CSRF | SameSite=Strict cookie, plus a required `X-Requested-With: fetch` header on every unsafe method. There is no CORS, so a cross-site page cannot send that header. |
| Roles | `student` (default) and `admin` (seed only). An admin can edit or delete any session and reset the demo data. |
| New feature | **Waitlist** for full sessions, with automatic promotion of the first waitlisted user who has no time clash. |
| Summary view | **Stats** tab backed by a MongoDB aggregation (`GET /api/stats`). |
| Search/filter | The Assignment 1/2 filters (course, day, keyword, hide full) move to the server as query parameters. |
| Deployment | One Node service (Render) serves `/api` and the built React app from one origin, using the Atlas URI. |
| UI | The existing `styles.css` is ported (same tokens, cards and breakpoints at 768 and 1024 px). It stays minimal, with no UI library. |

---

## 1. Git and repository steps

```sh
# 1. Preserve the earlier stages
git tag -a assignment-1 8ea03cb -m "Assignment 1: client-side app"
git tag -a assignment-2 33c864c -m "Assignment 2: PHP + SQLite + Fetch"

# 2. Work branch
git checkout -b assignment-3

# 3. Remove the Assignment 2 files (they remain in the tag)
git rm -r index.php index.html app.js styles.css api includes db tests
#    (styles.css is copied into client/src/styles.css BEFORE git rm)

# 4. ... implement (section 13 gives the order), commit per phase ...

# 5. Finish
git checkout main && git merge --ff-only assignment-3
git tag -a assignment-3 -m "Assignment 3: MERN"
# Push main and the tags only once the user confirms:
# git push origin main --tags
```

`Screenshots/` is kept as a folder. Its old images are replaced with Assignment 3 screenshots, which the user takes. The old images remain in the `assignment-2` tag.

---

## 2. Final folder structure

```
.
├── package.json                 # root scripts (install:all, dev, build, start, seed, test)
├── .gitignore
├── README.md
├── plan.md                      # this file
├── Screenshots/                 # new Assignment 3 screenshots
├── client/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── styles.css
│       ├── api/
│       │   └── client.js
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   └── StatusContext.jsx
│       ├── hooks/
│       │   ├── useCourses.js
│       │   ├── useSessions.js
│       │   ├── useSessionActions.js
│       │   ├── useFilterPreference.js
│       │   └── useDebouncedValue.js
│       ├── utils/
│       │   └── format.js
│       └── components/
│           ├── Header.jsx
│           ├── Tabs.jsx
│           ├── Footer.jsx
│           ├── StatusBanner.jsx
│           ├── StateMessage.jsx
│           ├── LoginPrompt.jsx
│           ├── AuthPanel.jsx
│           ├── FilterBar.jsx
│           ├── SessionCard.jsx
│           ├── SessionList.jsx
│           ├── SessionForm.jsx
│           ├── BrowseView.jsx
│           ├── ScheduleView.jsx
│           └── StatsView.jsx
└── server/
    ├── package.json
    ├── .env.example
    ├── API.md
    ├── src/
    │   ├── server.js
    │   ├── app.js
    │   ├── config/
    │   │   ├── env.js
    │   │   └── db.js
    │   ├── models/
    │   │   ├── User.js
    │   │   ├── Course.js
    │   │   └── Session.js
    │   ├── middleware/
    │   │   ├── auth.js
    │   │   ├── csrf.js
    │   │   ├── validateObjectId.js
    │   │   └── errorHandler.js
    │   ├── validators/
    │   │   ├── auth.validator.js
    │   │   └── session.validator.js
    │   ├── services/
    │   │   ├── session.service.js
    │   │   ├── stats.service.js
    │   │   └── seed.service.js
    │   ├── controllers/
    │   │   ├── auth.controller.js
    │   │   ├── courses.controller.js
    │   │   ├── sessions.controller.js
    │   │   ├── stats.controller.js
    │   │   └── admin.controller.js
    │   ├── routes/
    │   │   ├── index.js
    │   │   ├── auth.routes.js
    │   │   ├── courses.routes.js
    │   │   ├── sessions.routes.js
    │   │   ├── stats.routes.js
    │   │   └── admin.routes.js
    │   └── utils/
    │       ├── HttpError.js
    │       ├── time.js
    │       ├── token.js
    │       └── serialize.js
    ├── seed/
    │   ├── seedData.js
    │   └── seed.js
    └── tests/
        ├── setup.js
        ├── helpers.js
        ├── auth.test.js
        ├── sessions.test.js
        ├── membership.test.js
        └── admin-stats.test.js
```

---

## 3. Configuration files

### 3.1 Root `package.json`
```json
{
  "name": "study-group-scheduler",
  "private": true,
  "scripts": {
    "install:all": "npm install --prefix server && npm install --prefix client",
    "dev:server": "npm run dev --prefix server",
    "dev:client": "npm run dev --prefix client",
    "build": "npm run install:all && npm run build --prefix client",
    "start": "npm start --prefix server",
    "seed": "npm run seed --prefix server",
    "test": "npm test --prefix server"
  },
  "engines": { "node": ">=22.9" }
}
```

### 3.2 `server/package.json`
- `"type": "module"`
- dependencies: `express@^5`, `mongoose@^8`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `helmet`
- devDependencies: `supertest`, `mongodb-memory-server`
- scripts:
  - `dev`: `node --watch --env-file-if-exists=.env src/server.js`
  - `start`: `node --env-file-if-exists=.env src/server.js`
  - `seed`: `node --env-file-if-exists=.env seed/seed.js`
  - `test`: `node --test --test-concurrency=1 --import ./tests/setup.js tests/`

### 3.3 `server/.env.example` (committed; the real `.env` is ignored)
```
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/study_group_scheduler?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-long-random-string
JWT_EXPIRES_IN=7d
SEED_PASSWORD=choose-a-demo-password
APP_TIMEZONE=Asia/Karachi
```

### 3.4 `client/package.json`
- dependencies: `react@^19`, `react-dom@^19`
- devDependencies: `vite`, `@vitejs/plugin-react`
- scripts: `dev`: `vite`, `build`: `vite build`, `preview`: `vite preview`

### 3.5 `client/vite.config.js`
```js
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:5000' } }
});
```

### 3.6 `.gitignore`
```
node_modules/
client/dist/
.env
*.log
.DS_Store
```

---

## 4. Data model and the mapping from PHP to MongoDB

### 4.1 Mapping (this table goes into the README)

| PHP / SQLite (Assignment 2) | MongoDB (Assignment 3) | Notes |
|---|---|---|
| none (a typed name in `$_SESSION['current_user']`) | `users` | Real accounts with `passwordHash` and `role`. |
| `courses(code PK, name)` | `courses { code (unique), name }` | Same fields. |
| `sessions(id, course_code FK, topic, session_date, start_time, end_time, capacity, location, organizer TEXT, created_at)` | `sessions { courseCode, topic, date, start, end, capacity, location, organizer: ObjectId→users, attendees, waitlist, createdAt, updatedAt }` | `id` becomes `_id`. The organizer is now a reference, not free text. |
| `attendees(session_id FK, user_name, UNIQUE)` join table | `sessions.attendees: [ObjectId→users]` (embedded array) | The set is small and bounded (capacity ≤ 12), so embedding fits. Uniqueness is enforced with `$ne` in an atomic update. |
| none | `sessions.waitlist: [ObjectId→users]` (ordered) | New feature. |
| `CHECK(capacity BETWEEN 2 AND 12)` | Mongoose `min: 2, max: 12` plus the validator | |
| `ON DELETE CASCADE` on attendees | Implicit: deleting the session document removes its arrays | |

### 4.2 `server/src/models/User.js`
```js
const userSchema = new Schema({
  name:         { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
  username:     { type: String, required: true, unique: true, lowercase: true, trim: true,
                  minlength: 3, maxlength: 20, match: /^[a-z0-9_]+$/ },
  passwordHash: { type: String, required: true, select: false },
  role:         { type: String, enum: ['student', 'admin'], default: 'student' }
}, { timestamps: true });

userSchema.methods.verifyPassword = function (plain) { return bcrypt.compare(plain, this.passwordHash); };
userSchema.statics.hashPassword = (plain) => bcrypt.hash(plain, 10);
export default model('User', userSchema);
```

### 4.3 `server/src/models/Course.js`
```js
const courseSchema = new Schema({
  code: { type: String, required: true, unique: true, trim: true, maxlength: 12 },
  name: { type: String, required: true, trim: true, maxlength: 80 }
});
```

### 4.4 `server/src/models/Session.js`
```js
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const sessionSchema = new Schema({
  courseCode: { type: String, required: true, trim: true },
  topic:      { type: String, required: true, trim: true, maxlength: 80 },
  date:       { type: String, required: true, match: DATE_RE },   // 'YYYY-MM-DD'
  start:      { type: String, required: true, match: TIME_RE },   // 'HH:MM' (24h)
  end:        { type: String, required: true, match: TIME_RE },
  capacity:   { type: Number, required: true, min: 2, max: 12,
                validate: { validator: Number.isInteger, message: 'Capacity must be a whole number.' } },
  location:   { type: String, required: true, trim: true, maxlength: 60 },
  organizer:  { type: Schema.Types.ObjectId, ref: 'User', required: true },
  attendees:  [{ type: Schema.Types.ObjectId, ref: 'User' }],
  waitlist:   [{ type: Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

sessionSchema.index({ date: 1, start: 1 });
sessionSchema.index({ attendees: 1, date: 1 });
```
Dates and times stay as zero-padded strings, just as in Assignment 2. This means plain string comparison works for both sorting and the clash check.

---

## 5. Server: module by module

### 5.1 `src/config/env.js`
```js
export const env = {
  nodeEnv, isProduction, isTest,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  seedPassword: process.env.SEED_PASSWORD,
  timezone: process.env.APP_TIMEZONE || 'Asia/Karachi'
};
export function assertEnv(keys)   // throws Error listing any missing keys
```
`server.js` calls `assertEnv(['MONGODB_URI','JWT_SECRET'])`. The seed and the admin reset also require `SEED_PASSWORD`.

### 5.2 `src/config/db.js`
```js
export async function connectDb(uri)    // mongoose.connect(uri); log the host (never the URI)
export async function disconnectDb()
```

### 5.3 `src/app.js`
```js
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());
  app.use(loadUser);                    // attaches req.user or null
  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api', requireCsrfHeader, apiRouter);
  app.use('/api', notFound);            // unknown /api/* → 404 JSON
  serveClient(app);                     // only if ../client/dist exists
  app.use(errorHandler);
  return app;
}
function serveClient(app)   // express.static(dist) + app.get('/{*splat}', send index.html)
```

### 5.4 `src/server.js`
```js
assertEnv(['MONGODB_URI', 'JWT_SECRET']);
await connectDb(env.mongoUri);
createApp().listen(env.port, () => console.log(`API on http://localhost:${env.port}`));
```

### 5.5 `src/utils/HttpError.js`
```js
export class HttpError extends Error {
  constructor(status, code, message, fields)   // fields: { [field]: message } | undefined
}
export const badRequest   = (message, fields) => new HttpError(400, 'VALIDATION_ERROR', message, fields);
export const unauthorized = (message = 'Please log in to continue.', code = 'UNAUTHENTICATED') => new HttpError(401, code, message);
export const forbidden    = (message = 'You are not allowed to do that.') => new HttpError(403, 'FORBIDDEN', message);
export const notFound     = (what = 'Resource') => new HttpError(404, 'NOT_FOUND', `${what} not found.`);
export const conflict     = (code, message, extra) => new HttpError(409, code, message, extra);
```

### 5.6 `src/utils/time.js` (pure functions, ported from Assignment 2)
```js
export function todayString(timeZone = env.timezone)   // Intl.DateTimeFormat('en-CA', { timeZone }) → 'YYYY-MM-DD'
export function addDays(dateStr, n)                    // 'YYYY-MM-DD' ± n days (UTC math)
export function isValidCalendarDate(dateStr)           // rejects 2026-02-30
export function toMinutes(hhmm)                        // '18:30' → 1110
export function overlaps(aStart, aEnd, bStart, bEnd)   // aStart < bEnd && bStart < aEnd
export function weekdayOf(dateStr)                     // 'Monday' … 'Sunday'
export function fmtTime(hhmm)                          // '18:00' → '6:00 PM'
```

### 5.7 `src/utils/token.js`
```js
export const COOKIE_NAME = 'sgs_token';
export function signToken(user)            // jwt.sign({ sub: user.id, role: user.role }, secret, { expiresIn })
export function verifyToken(token)         // returns payload or null (never throws)
export function setAuthCookie(res, token)  // httpOnly, sameSite 'strict', secure: env.isProduction, path '/', maxAge 7d
export function clearAuthCookie(res)
```

### 5.8 `src/utils/serialize.js`
```js
export function toUserDTO(user)            // { id, name, username, role }
export function toSessionDTO(s, viewer, courseNames)
```
`toSessionDTO` returns this shape (`s` is a lean document with `organizer` and `attendees` populated as `{ _id, name, username }`):
```js
{
  id, courseCode, courseName, topic, date, start, end, capacity, location,
  organizer:     { id, name },
  attendees:     [{ id, name }],
  attendeeCount, isFull, waitlistCount,
  viewer: {                       // null when logged out
    isOrganizer, hasJoined, onWaitlist,
    waitlistPosition,             // 1-based or null
    canEdit                       // organizer || admin
  },
  createdAt, updatedAt
}
```

### 5.9 `src/middleware/auth.js`
```js
export async function loadUser(req, res, next)   // read cookie → verifyToken → User.findById → req.user (doc) | null
export function requireAuth(req, res, next)      // !req.user → 401 UNAUTHENTICATED
export const requireRole = (...roles) => (req, res, next)  // role not in roles → 403 FORBIDDEN
export function canModifySession(user, session)  // organizer.equals(user._id) || user.role === 'admin'
```
`loadUser` loads the user from the database on every request, so a deleted account or a changed role takes effect immediately. A bad token is treated the same as no token.

### 5.10 `src/middleware/csrf.js`
```js
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);
export function requireCsrfHeader(req, res, next)
// unsafe method and req.get('X-Requested-With') !== 'fetch' → 403 CSRF_HEADER_MISSING
```

### 5.11 `src/middleware/validateObjectId.js`
```js
export const validateObjectId = (param = 'id') => (req, res, next)
// !mongoose.isValidObjectId(req.params[param]) → 400 INVALID_ID
```

### 5.12 `src/middleware/errorHandler.js`
```js
export function notFound(req, res)          // 404 { error: { code: 'NOT_FOUND', message: 'Route not found.' } }
export function errorHandler(err, req, res, next)
```
`errorHandler` maps errors to responses as follows:

| Error | Response |
|---|---|
| `HttpError` | `err.status` with `{ error: { code, message, fields? } }` |
| `err.type === 'entity.parse.failed'` | 400 `INVALID_JSON` |
| `mongoose.Error.ValidationError` | 400 `VALIDATION_ERROR`, with `fields` built from `err.errors` |
| `mongoose.Error.CastError` | 400 `INVALID_ID` |
| `err.code === 11000` | 409 `DUPLICATE` |
| anything else | 500 `SERVER_ERROR` with message "Something went wrong." (logged with `console.error`; stack hidden in production) |

Express 5 sends errors thrown in async handlers here automatically, so no asyncHandler wrapper is needed.

### 5.13 `src/validators/auth.validator.js`
```js
export function validateRegister(body)   // → { value: { name, username, password }, errors }
export function validateLogin(body)      // → { value: { username, password }, errors }
```
Rules:
- Every field must be `typeof 'string'`; anything else counts as invalid. This blocks `{ "$gt": "" }`-style operator injection.
- `name`: trimmed, 2–40 characters.
- `username`: trimmed and lowercased, 3–20 characters, `^[a-z0-9_]+$`.
- `password`: 8–72 characters (bcrypt's input limit).
- `role` in the request body is ignored.

### 5.14 `src/validators/session.validator.js`
```js
export function validateSessionInput(body, { courseCodes, today })
// → { value: { courseCode, topic, date, start, end, capacity, location }, errors }
```
Field rules. The error keys match the client form fields:

| Field | Rule | Message |
|---|---|---|
| `courseCode` | required, in `courseCodes` | "Course is required." / "Invalid course." |
| `topic` | required, ≤ 80 | "Topic is required." / "Topic must not exceed 80 characters." |
| `date` | required, `YYYY-MM-DD`, real date, ≥ `today` | "Date is required." / "Invalid date." / "Date cannot be in the past." |
| `start` | required, `HH:MM` | "Start time is required." |
| `end` | required, `HH:MM`, > start | "End time is required." / "End time must be after start time." |
| `capacity` | integer 2–12 (number or numeric string) | "Capacity must be a whole number between 2 and 12." |
| `location` | required, ≤ 60 | "Location is required." |

### 5.15 `src/services/session.service.js` (business logic)
```js
export async function findConflict({ userId, date, start, end, excludeId })
// Session.findOne({ attendees: userId, date, start: { $lt: end }, end: { $gt: start },
//                   ...(excludeId && { _id: { $ne: excludeId } }) }).lean()
// Back-to-back sessions (end === start) do NOT conflict. Waitlisted sessions are ignored.

export async function getSessionOr404(id)          // Session.findById or throw notFound('Session')

export async function listSessions({ course, day, q, hideFull, mine, includePast }, viewer)
// 1. base   = includePast ? {} : { date: { $gte: todayString() } }
// 2. total  = countDocuments(base)
// 3. query  = { ...base, ...(course && { courseCode: course }),
//               ...(mine && { $or: [{ attendees: viewer._id }, { waitlist: viewer._id }] }) }
// 4. docs   = find(query).sort({ date: 1, start: 1 }).populate('organizer attendees', 'name username').lean()
// 5. In JS: day → weekdayOf(date) === day; hideFull → attendees.length < capacity;
//    q → case-insensitive includes on topic, location, courseCode, courseName, organizer.name
// 6. return { sessions: docs.map(toSessionDTO), count, total }

export async function createSession(value, user)
// organizer clash: findConflict(user, value) → throw badRequest('…', { start: 'Schedule conflict with "X" (6:00 PM – 8:00 PM).' })
// Session.create({ ...value, organizer: user._id, attendees: [user._id], waitlist: [] })

export async function updateSession(session, value, user)
// canModifySession, else 403
// value.capacity < session.attendees.length → badRequest({ capacity: 'Cannot reduce below N current attendees.' })
// organizer clash check with excludeId = session._id (checked against the ORGANIZER's schedule)
// Object.assign + save → then promoteFromWaitlist(session._id) (capacity may have grown)
// returns { session, promoted }

export async function deleteSession(session, user)   // canModifySession, else 403; deleteOne

export async function joinSession(sessionId, user)
// 1. s = getSessionOr404
// 2. attendees includes user → 409 ALREADY_JOINED "You have already joined this session."
// 3. waitlist includes user  → 409 ALREADY_WAITLISTED
// 4. findConflict(user, s, excludeId: s._id) → 409 SCHEDULE_CONFLICT 'Schedule conflict with "X" (…).'
// 5. atomic:
//    Session.findOneAndUpdate(
//      { _id: s._id, attendees: { $ne: user._id },
//        $expr: { $lt: [{ $size: '$attendees' }, '$capacity'] } },
//      { $push: { attendees: user._id }, $pull: { waitlist: user._id } },
//      { new: true })
//    null → 409 SESSION_FULL '"Topic" is full. You can join the waitlist.' with { canWaitlist: true }
// returns the updated session

export async function leaveSession(sessionId, user)
// organizer → 409 ORGANIZER_CANNOT_LEAVE "Organizers cannot leave their own session."
// $pull attendees; modifiedCount 0 → 409 NOT_A_MEMBER "You are not in this session."
// promoted = await promoteFromWaitlist(sessionId)
// returns { session, promoted }

export async function joinWaitlist(sessionId, user)
// already attendee → 409 ALREADY_JOINED; already waitlisted → 409 ALREADY_WAITLISTED
// not full → 409 SEATS_AVAILABLE "Seats are available. Join the session directly."
// atomic $push to waitlist with guard { waitlist: { $ne: user._id } }
// returns { session, position }

export async function leaveWaitlist(sessionId, user)
// $pull waitlist; modifiedCount 0 → 409 NOT_ON_WAITLIST

export async function promoteFromWaitlist(sessionId)
// loop:
//   s = findById(sessionId).lean(); stop if !s || waitlist empty || attendees.length >= capacity
//   for candidate of s.waitlist (in order):
//     if findConflict(candidate, s, excludeId) → skip (they stay on the waitlist)
//     else atomic { _id, waitlist: candidate, $expr size(attendees) < capacity }
//          → { $pull: { waitlist: candidate }, $push: { attendees: candidate } }
//          on success push candidate and continue the outer loop
//   no eligible candidate → stop
// returns an array of promoted user ids (the controller resolves names for the message)
```

### 5.16 `src/services/stats.service.js`
```js
export async function getStats(viewer)
```
- Aggregation over upcoming sessions:
```js
Session.aggregate([
  { $match: { date: { $gte: today } } },
  { $group: { _id: '$courseCode',
              sessions:   { $sum: 1 },
              seatsTaken: { $sum: { $size: '$attendees' } },
              seats:      { $sum: '$capacity' },
              waitlisted: { $sum: { $size: '$waitlist' } } } },
  { $lookup: { from: 'courses', localField: '_id', foreignField: 'code', as: 'course' } },
  { $project: { _id: 0, courseCode: '$_id', courseName: { $first: '$course.name' },
                sessions: 1, seatsTaken: 1, seats: 1, waitlisted: 1 } },
  { $sort: { sessions: -1, courseCode: 1 } }
])
```
- Totals: `totalSessions`, `seatsTaken`, `seats`, and `fillRate = seats ? round(seatsTaken / seats * 100) : 0`.
- `busiestDay`: count sessions per `weekdayOf(date)` from `find(match, 'date')` and take the largest, or null.
- `mine` (only when viewer is set): counts of `{ joined, organizing, waitlisted }` among upcoming sessions.
- Returns `{ totals: { totalSessions, seats, seatsTaken, fillRate, busiestDay }, perCourse: [...], mine | null }`. Each `perCourse` entry also gets a `fillRate`.

### 5.17 `src/services/seed.service.js`
```js
export async function seedDatabase({ fresh = false, password })
```
- `fresh` (CLI `npm run seed`) deletes all users, courses and sessions.
- Without `fresh` (admin reset), only courses and sessions are deleted, so registered accounts survive.
- It upserts seed users by username and only hashes `password` for users being created. It then inserts the courses and builds the sessions from `seedData` with relative dates: `date = addDays(todayString(), offset)`.
- Returns `{ users, courses, sessions }` counts.

### 5.18 Controllers (thin: validate → call service → respond)

`auth.controller.js`
```js
register(req, res)   // validateRegister → 400 if errors; username taken → 409 USERNAME_TAKEN
                     // create with hashPassword; setAuthCookie; 201 { user }
login(req, res)      // validateLogin; find with +passwordHash; missing user or bad password
                     // → 401 INVALID_CREDENTIALS "Invalid username or password." (same message for both)
                     // setAuthCookie; 200 { user }
logout(req, res)     // clearAuthCookie; 204
me(req, res)         // requireAuth upstream; 200 { user }
```
`courses.controller.js`
```js
list(req, res)       // 200 { courses: [{ code, name }] } sorted by code
```
`sessions.controller.js`
```js
list(req, res)       // parse query (strings only; mine=true needs req.user else 401); 200 { sessions, count, total }
getOne(req, res)     // 200 { session }
create(req, res)     // validate (course codes from DB, today) → 201 { message: 'Session created.', session }
update(req, res)     // 403 before validation if !canModifySession; 200 { message, session, promoted }
remove(req, res)     // 204
join(req, res)       // 200 { message: 'Joined "Topic".', session }
leave(req, res)      // 200 { message: 'Left "Topic".' (+ ' Ali was moved off the waitlist.'), session, promoted }
joinWaitlist(req, res)   // 200 { message: 'You are #2 on the waitlist for "Topic".', session, position }
leaveWaitlist(req, res)  // 200 { message: 'Removed from the waitlist.', session }
```
Every mutating handler re-reads the session with population and returns it as a `toSessionDTO(…, req.user)`.

`stats.controller.js`: `get(req, res)` → 200 `getStats(req.user)`.

`admin.controller.js`: `reset(req, res)` → `seedDatabase({ fresh: false, password: env.seedPassword })` → 200 `{ message: 'Demo data restored.', counts }`.

### 5.19 Routes
```js
// routes/index.js
router.use('/auth', authRoutes);
router.use('/courses', coursesRoutes);
router.use('/sessions', sessionsRoutes);
router.use('/stats', statsRoutes);
router.use('/admin', adminRoutes);

// auth.routes.js
POST /register            register
POST /login               login
POST /logout              logout
GET  /me                  requireAuth, me

// courses.routes.js
GET  /                    list

// sessions.routes.js
GET    /                  list
GET    /:id               validateObjectId(), getOne
POST   /                  requireAuth, create
PUT    /:id               requireAuth, validateObjectId(), update
DELETE /:id               requireAuth, validateObjectId(), remove
POST   /:id/join          requireAuth, validateObjectId(), join
POST   /:id/leave         requireAuth, validateObjectId(), leave
POST   /:id/waitlist      requireAuth, validateObjectId(), joinWaitlist
DELETE /:id/waitlist      requireAuth, validateObjectId(), leaveWaitlist

// stats.routes.js
GET  /                    get

// admin.routes.js
POST /reset               requireAuth, requireRole('admin'), reset
```

---

## 6. API contract (written up in full in `server/API.md`)

- **Base:** `/api`. Bodies are JSON.
- **Unsafe methods** must send `X-Requested-With: fetch`.
- **Authentication** uses the cookie `sgs_token`.
- **Errors** always have this shape:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Please fix the highlighted fields.", "fields": { "end": "End time must be after start time." } } }
```

| Method & path | Auth | Body / query | Success | Errors |
|---|---|---|---|---|
| POST `/auth/register` | none | `{ name, username, password }` | 201 `{ user }` + cookie | 400, 409 USERNAME_TAKEN |
| POST `/auth/login` | none | `{ username, password }` | 200 `{ user }` + cookie | 400, 401 INVALID_CREDENTIALS |
| POST `/auth/logout` | none | | 204 | |
| GET `/auth/me` | user | | 200 `{ user }` | 401 |
| GET `/courses` | none | | 200 `{ courses }` | |
| GET `/sessions` | optional | `?course=&day=&q=&hideFull=true&mine=true&includePast=true` | 200 `{ sessions, count, total }` | 401 (mine without login) |
| GET `/sessions/:id` | optional | | 200 `{ session }` | 400 INVALID_ID, 404 |
| POST `/sessions` | user | session fields | 201 `{ message, session }` | 400, 401, 403 CSRF |
| PUT `/sessions/:id` | organizer/admin | session fields | 200 `{ message, session, promoted }` | 400, 401, 403, 404 |
| DELETE `/sessions/:id` | organizer/admin | | 204 | 401, 403, 404 |
| POST `/sessions/:id/join` | user | | 200 `{ message, session }` | 409 ALREADY_JOINED / ALREADY_WAITLISTED / SCHEDULE_CONFLICT / SESSION_FULL |
| POST `/sessions/:id/leave` | user | | 200 `{ message, session, promoted }` | 409 ORGANIZER_CANNOT_LEAVE / NOT_A_MEMBER |
| POST `/sessions/:id/waitlist` | user | | 200 `{ message, session, position }` | 409 ALREADY_JOINED / ALREADY_WAITLISTED / SEATS_AVAILABLE |
| DELETE `/sessions/:id/waitlist` | user | | 200 `{ message, session }` | 409 NOT_ON_WAITLIST |
| GET `/stats` | optional | | 200 `{ totals, perCourse, mine }` | |
| POST `/admin/reset` | admin | | 200 `{ message, counts }` | 401, 403 |
| GET `/health` | none | | 200 `{ ok: true }` | |

Session fields: `{ courseCode, topic, date: 'YYYY-MM-DD', start: 'HH:MM', end: 'HH:MM', capacity: 2-12, location }`.

---

## 7. Seed data (`server/seed/seedData.js`)

These are the seven Assignment 2 sessions. The fixed November dates become offsets from today, keeping the original spacing.

```js
export const courses = [
  { code: 'PHY-102',  name: 'Applied Physics' },
  { code: 'MATH-101', name: 'Calculus and Analytical Geometry' },
  { code: 'MATH-121', name: 'Linear Algebra and ODEs' },
  { code: 'CS-212',   name: 'OOP' },
  { code: 'CS-252',   name: 'DSA' },
  { code: 'CS-344',   name: 'Web Engineering' }
];

// username = name.toLowerCase(); all share SEED_PASSWORD
export const users = [
  { name: 'Admin', username: 'admin', role: 'admin' },
  'Ali','Ahmed','Asad','Arsalan','Adil','Fatima','Anam','Noor','Sadia','Khadija',
  'Abdullah','Haroon','Hamza','Hashim','Zainab','Bilal','Hira','Usman','Hassan',
  'Maryam','Daniyal','Sadiqa'
];

export const sessions = [
  { courseCode: 'PHY-102',  topic: 'Electromagnetism',         offset: 1, start: '18:00', end: '20:00', capacity: 5, location: 'C2',              organizer: 'ali',      attendees: ['ali','ahmed','asad','arsalan','adil'], waitlist: ['maryam'] }, // full, so it demos the waitlist
  { courseCode: 'MATH-101', topic: 'Differentiability',        offset: 1, start: '20:00', end: '21:00', capacity: 8, location: 'C2',              organizer: 'fatima',   attendees: ['fatima','anam','noor','sadia','khadija'] },
  { courseCode: 'MATH-121', topic: 'Vector Spaces',            offset: 8, start: '17:00', end: '19:00', capacity: 4, location: 'Retro',           organizer: 'abdullah', attendees: ['abdullah','haroon','hamza','hashim'] },
  { courseCode: 'CS-212',   topic: 'Implicit Constructors',    offset: 5, start: '09:00', end: '12:00', capacity: 6, location: 'Library',         organizer: 'zainab',   attendees: ['zainab','bilal','hira'] },
  { courseCode: 'MATH-101', topic: 'Rules of Differentiation', offset: 4, start: '12:00', end: '14:00', capacity: 2, location: 'Library',         organizer: 'usman',    attendees: ['usman'] },
  { courseCode: 'CS-252',   topic: 'AVL Trees',                offset: 4, start: '17:00', end: '18:00', capacity: 4, location: 'Computing Lab 3', organizer: 'hassan',   attendees: ['hassan','maryam'] },
  { courseCode: 'CS-344',   topic: 'Node.js',                  offset: 8, start: '16:00', end: '18:00', capacity: 3, location: 'Retro',           organizer: 'daniyal',  attendees: ['daniyal','sadiqa'] }
];
```
`seed/seed.js` follows these steps: `assertEnv(['MONGODB_URI','SEED_PASSWORD'])` → `connectDb` → `seedDatabase({ fresh: true, password })` → log the counts → `disconnectDb`.

---

## 8. Client: module by module

### 8.1 `src/api/client.js`
```js
export class ApiError extends Error { constructor(status, code, message, fields) }

async function request(method, path, body)
// fetch('/api' + path, { method, credentials: 'same-origin',
//   headers: { 'X-Requested-With': 'fetch', ...(body && { 'Content-Type': 'application/json' }) },
//   body: body && JSON.stringify(body) })
// 204 → null; JSON parse failure → ApiError(status, 'BAD_RESPONSE', 'The server returned an invalid response.')
// network failure → ApiError(0, 'NETWORK', 'Cannot reach the server.')
// !ok → throw ApiError(status, error.code, error.message, error.fields)

export const api = {
  auth: {
    me:       () => request('GET', '/auth/me'),
    login:    (username, password) => request('POST', '/auth/login', { username, password }),
    register: (name, username, password) => request('POST', '/auth/register', { name, username, password }),
    logout:   () => request('POST', '/auth/logout')
  },
  courses:  { list: () => request('GET', '/courses') },
  sessions: {
    list:          (params) => request('GET', '/sessions' + toQuery(params)),
    create:        (data) => request('POST', '/sessions', data),
    update:        (id, data) => request('PUT', `/sessions/${id}`, data),
    remove:        (id) => request('DELETE', `/sessions/${id}`),
    join:          (id) => request('POST', `/sessions/${id}/join`),
    leave:         (id) => request('POST', `/sessions/${id}/leave`),
    joinWaitlist:  (id) => request('POST', `/sessions/${id}/waitlist`),
    leaveWaitlist: (id) => request('DELETE', `/sessions/${id}/waitlist`)
  },
  stats: { get: () => request('GET', '/stats') },
  admin: { reset: () => request('POST', '/admin/reset') }
};
function toQuery(params)   // drops empty/false values → '?course=CS-344&hideFull=true'
```

### 8.2 `src/context/AuthContext.jsx`
```js
export function AuthProvider({ children })
// state: user (null | UserDTO), status: 'loading' | 'ready'
// on mount: api.auth.me() → setUser; a 401 → null (not an error)
// login(username, password), register(name, username, password), logout() → each updates user
export function useAuth()   // { user, status, isAdmin, login, register, logout }
```

### 8.3 `src/context/StatusContext.jsx` (the global aria-live message, ported from `showStatus`)
```js
export function StatusProvider({ children })   // state { message, type: 'success'|'error'|'info' }; clears after 5 s
export function useStatus()                    // { status, notify(message, type), clear() }
```

### 8.4 Hooks
```js
// useCourses.js
export function useCourses()   // → { courses, status, error }   (fetched once)

// useSessions.js
export function useSessions(params, version)
// → { sessions, count, total, status: 'loading'|'success'|'error', error, reload }
// Re-fetches when JSON.stringify(params) or version changes. Uses AbortController to cancel stale requests.

// useSessionActions.js
export function useSessionActions(onChanged)
// → { join, leave, joinWaitlist, leaveWaitlist, remove, busyId }
// Each action: set busyId → api call → notify(res.message,'success') → onChanged()
// catch → notify(err.message,'error'). A SESSION_FULL error also says the waitlist is available.
// remove() asks window.confirm('Delete this session? This cannot be undone.') first.

// useFilterPreference.js   (localStorage key 'sgs_filters'; only course and day are stored)
export function useFilterPreference()   // → [filters, setFilters]; filters = { course, day, q, hideFull }

// useDebouncedValue.js
export function useDebouncedValue(value, delay = 300)
```

### 8.5 `src/utils/format.js` (ported from Assignment 1/2 `app.js`)
```js
export function formatTime(hhmm)     // '18:00' → '6:00 PM'
export function formatDate(ymd)      // '2026-12-20' → 'Sun, 20 Dec'
export function getWeekday(ymd)      // 'Sunday'
export function todayString()        // local 'YYYY-MM-DD', used as the date input's min
export function toMinutes(hhmm)
export const WEEKDAYS = ['Monday', …, 'Sunday'];
```

### 8.6 `src/App.jsx`
```js
const TABS = [
  { id: 'browse', label: 'Browse' },
  { id: 'propose', label: 'Propose', auth: true },
  { id: 'schedule', label: 'My Schedule', auth: true },
  { id: 'stats', label: 'Stats' }
];
export default function App()
// state: view ('browse' | 'propose' | 'schedule' | 'stats' | 'auth'), editing (SessionDTO | null),
//        version (number; bump() after every mutation)
// const { courses } = useCourses();
// handlers: startEdit(session) → setEditing + setView('propose'); requireLogin() → setView('auth')
// Leaving 'propose' clears editing (same as Assignment 2's showTab).
// Layout: <Header/> <Tabs/> <main> <StatusBanner/> {current view} </main> <Footer/>
// A protected tab while logged out → <LoginPrompt/>
```
`main.jsx` renders `<StatusProvider><AuthProvider><App/></AuthProvider></StatusProvider>` and imports `styles.css`.

### 8.7 Components (props and behaviour)

| Component | Props | Behaviour |
|---|---|---|
| `Header` | `onShowAuth` | Shows the title. Logged in: "Signed in as **Name**", an `Admin` badge if admin, and a Log out button. Logged out: a "Log in / Register" button. |
| `Tabs` | `tabs, current, onChange` | `role="tablist"`. Buttons use `role="tab"`, `aria-selected`, a roving `tabIndex` and ArrowLeft/ArrowRight keys (ported from `setupTabs`). |
| `Footer` | `onReset` | Shows "© Study Group Scheduler". The **Reset Demo Data** button is visible only to admins, and asks for confirmation before calling `api.admin.reset`. |
| `StatusBanner` | none | `<div role="status" aria-live="polite" class="status-region status--{type}">` reading `useStatus()`. |
| `StateMessage` | `variant ('loading'\|'empty'\|'error'), message, onRetry?` | `<p class="empty-schedule-message">`. The error variant shows a Retry button. |
| `LoginPrompt` | `message, onLogin` | Short text and a "Log in" button. |
| `AuthPanel` | `onDone` | Switches between Login and Register. Labelled inputs: name (register only), username (`autocomplete="username"`, `pattern`), password (`type="password"`, `minLength=8`, `autocomplete` current-/new-password) and confirm password (register only, checked on the client). Shows server field errors inline and a form-level error. `onDone()` returns to Browse. |
| `FilterBar` | `courses, filters, onChange` | Course select, day select, `type="search"` keyword and a "Hide full groups" checkbox (same markup and classes as Assignment 2). |
| `SessionCard` | `session, actions, busy, onEdit, onRequireLogin` | `<article class="session-card">` with title, course badge, Full/Organizer badges and meta lines (weekday and date, time range, location, organizer, "X of Y spots taken", "N on waitlist" if > 0). Buttons follow the table below. Every button has an `aria-label` that includes the topic. |
| `SessionList` | `status, error, sessions, emptyMessage, onRetry, cardProps` | Loading, error and empty go to `StateMessage`; otherwise it renders a grid of `SessionCard`. |
| `SessionForm` | `courses, session, onSaved, onCancel` | Create or edit mode (the heading and button text switch, as in Assignment 2). Fields: course, topic (`maxLength=80`), date (`min=todayString()`), start, end, capacity (`min=2 max=12`) and location (`maxLength=60`), all `required`. On submit: browser validation, then a client check that end > start, then `api.sessions.create/update`. Server `fields` errors map to inline messages with `aria-invalid` and `aria-describedby`, and focus moves to the first invalid field. On success: notify, reset, `onSaved()` (bump + go to Browse). Edit mode has a Cancel button. |
| `BrowseView` | `courses, version, onEdit, onRequireLogin, onChanged` | Combines `useFilterPreference`, `useDebouncedValue(q)` and `useSessions(filters, version)`. Renders `FilterBar`, "Showing {count} of {total} sessions" and `SessionList`. |
| `ScheduleView` | `version, onEdit, onChanged` | `useSessions({ mine: true }, version)`. Two sub-lists: **Joined** (`viewer.hasJoined`) and **Waitlisted** (`viewer.onWaitlist`), each with its own empty message. |
| `StatsView` | `version` | Loads `api.stats.get()`. Four `.stat-tile`s (Upcoming sessions, Seats filled `seatsTaken/seats`, Average fill %, Busiest day), a `.stats-table` per course (Course, Sessions, Seats filled, Waitlisted, Fill bar) and a "Your activity" line when logged in. Handles loading, error and empty (no upcoming sessions) states. |

SessionCard button rules. Flags come from `session.viewer`. The server stays the source of truth.

| Viewer state | Buttons |
|---|---|
| logged out | "Log in to join" (→ `onRequireLogin`) |
| `hasJoined && !isOrganizer` | Leave |
| `isOrganizer` | Badge "You organize this". No Leave button. |
| `!hasJoined && !onWaitlist && !isFull` | Join |
| `!hasJoined && !onWaitlist && isFull` | Join waitlist |
| `onWaitlist` | "Leave waitlist (#position)" |
| `canEdit` (organizer or admin) | Edit, Delete (`btn-danger`) |

### 8.8 `src/styles.css`
- Copy the Assignment 2 `styles.css` unchanged. Keep the tokens, the base reset, `.status-region`, `.app-header`, `.app-nav`, `.tab-button`, the form styles, `.btn*`, `.session-card*`, `.empty-schedule-message`, and the `@media (min-width: 768px)` and `@media (min-width: 1024px)` breakpoints.
- Replace the id selectors (`#browse-section …`) with class selectors (`.browse-layout`, `.browse-layout__filters`, `.browse-layout__results`), because React renders one view at a time.
- **New classes** (small, using the existing tokens):
  - `.header-actions`
  - `.badge--admin`, `.badge--organizer`, `.badge--waitlist`
  - `.btn-danger` (replaces the inline danger styles)
  - `.auth-panel`, `.auth-switch`
  - `.form-error` (form-level error)
  - `.schedule-group`
  - `.stats-grid`, `.stat-tile`, `.stat-tile__value`, `.stat-tile__label`
  - `.stats-table`
  - `.fill-bar`, `.fill-bar__value` (a CSS width set from the fill percentage)
- No new colours beyond the existing variables, and no animations.

### 8.9 `client/index.html`
`<html lang="en">`, viewport meta, `<title>Study Group Scheduler</title>`, `<div id="root"></div>`, `<script type="module" src="/src/main.jsx">`.

### 8.10 Security notes for the client
- React escapes output by default; `dangerouslySetInnerHTML` is never used.
- localStorage holds only `sgs_filters` (course and day).
- The auth token is never readable by JavaScript (httpOnly cookie).

---

## 9. Tests (`server/tests`, run with `npm test`)

### 9.1 `tests/setup.js` (loaded via `--import` before any test file)
```js
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.SEED_PASSWORD = 'seed-pass-123';
process.env.APP_TIMEZONE = 'Asia/Karachi';
```

### 9.2 `tests/helpers.js`
```js
export async function startDb()     // MongoMemoryServer.create() → connectDb(uri)
export async function stopDb()      // disconnectDb + mongod.stop()
export async function clearDb()     // deleteMany on every collection
export function makeApp()           // createApp()
export async function createUser(app, { name, username, password, role })  // role 'admin' set directly via the model
export async function agentFor(app, username, password)
// supertest.agent(app) → POST /api/auth/login with X-Requested-With → returns the agent (cookie kept)
export async function seedCourses()     // inserts the seedData courses
export function futureDate(days = 3)    // addDays(todayString(), days)
export const validSession = (overrides) => ({ courseCode: 'CS-344', topic: 'Express', date: futureDate(),
                                               start: '10:00', end: '11:00', capacity: 3, location: 'Lab 1', ...overrides });
```
Every unsafe supertest request calls `.set('X-Requested-With', 'fetch')`.

### 9.3 Test cases

**`auth.test.js`**
1. Register → 201. The response has no `passwordHash`. The stored hash starts with `$2` and is not the plain password.
2. Register with an existing username in different case (`Ali` vs `ali`) → 409 `USERNAME_TAKEN`.
3. Register with a short password or a bad username → 400 with `fields.password` and `fields.username`.
4. Register with `role: 'admin'` in the body → the created user is still `student`.
5. Login with a wrong password → 401 `INVALID_CREDENTIALS`. A correct login → 200 with a `Set-Cookie` that includes `HttpOnly` and `SameSite=Strict`.
6. `GET /auth/me` without a cookie → 401. With an agent → 200 with the user.
7. Login with `{ username: { $gt: '' } }` → 400, not a successful login (injection guard).

**`sessions.test.js`**
8. `GET /sessions` while logged out → 200 with an array and `viewer: null`.
9. `POST /sessions` while logged out → 401.
10. `POST /sessions` while logged in but without `X-Requested-With` → 403 `CSRF_HEADER_MISSING`.
11. `POST` with invalid data (past date, end ≤ start, capacity 20, unknown course, empty topic) → 400 with one field error for each.
12. `POST` with valid data → 201. The organizer is in the attendees, `attendeeCount` is 1 and `viewer.canEdit` is true.
13. `PUT` by the organizer that changes the location → 200 and the update persists.
14. `PUT` by another student → 403. The document is unchanged.
15. `DELETE` by another student → 403. `DELETE` by an admin → 204, and a later `GET /sessions/:id` → 404.
16. `GET /sessions/not-an-id` → 400 `INVALID_ID`.
17. Filters: `?course=CS-344`, `?q=express`, `?day=<weekday>` and `?hideFull=true` each return only the matching sessions, and `total` stays unfiltered.
18. `PUT` with capacity below the current attendee count → 400 `fields.capacity`.
19. Creating a session that overlaps one the organizer already attends → 400 `fields.start` (schedule conflict).

**`membership.test.js`**
20. Join → 200. Joining again → 409 `ALREADY_JOINED`.
21. Joining a full session → 409 `SESSION_FULL` with `canWaitlist`.
22. Joining an overlapping session on the same date → 409 `SCHEDULE_CONFLICT`. Joining a back-to-back session → 200.
23. The organizer leaving → 409 `ORGANIZER_CANNOT_LEAVE`. Leaving a session you are not in → 409 `NOT_A_MEMBER`.
24. Joining the waitlist when seats are available → 409 `SEATS_AVAILABLE`. When full → 200 with `position: 1`. A second user gets `position: 2`.
25. An attendee leaves → the first waitlisted user is promoted (`promoted` has their id, they are in the attendees, and the waitlist shrinks).
26. Promotion skips a waitlisted user with a time clash and promotes the next eligible user. The skipped user stays on the waitlist.
27. The organizer raises the capacity → waitlisted users are promoted up to the new capacity.

**`admin-stats.test.js`**
28. `POST /admin/reset` as a student → 403. While logged out → 401.
29. `POST /admin/reset` as an admin → 200. There are now 7 sessions and 6 courses, and the account that was registered earlier still exists.
30. `GET /stats` after the reset → `totals.totalSessions === 7`, the `perCourse` entry for MATH-101 has `sessions === 2`, and `fillRate` is computed correctly. With a logged-in user, `mine` is filled in.

---

## 10. README outline (rewritten)

1. **Title, one-line description and live URL** (if deployed).
2. **Assigned idea and rule.** Kept from the current README: self-chosen, Study Group Scheduler, no extra rule.
3. **Project stages.** Links to the tags `assignment-1`, `assignment-2` and `assignment-3`, with one line about what each stage added.
4. **Tech stack:** React 19 + Vite, Express 5, MongoDB Atlas + Mongoose 8, bcryptjs, JWT in an httpOnly cookie.
5. **Setup:**
   - Requirements: Node ≥ 22.9 and an Atlas cluster (or local MongoDB).
   - `npm run install:all`
   - Copy `server/.env.example` to `server/.env` and fill in `MONGODB_URI`, `JWT_SECRET` and `SEED_PASSWORD`.
   - `npm run seed`
   - Two terminals: `npm run dev:server` and `npm run dev:client`, then open http://localhost:5173.
   - Production locally: `npm run build && npm start` → http://localhost:5000.
6. **Demo accounts:** `admin` (admin role) and `ali`, `fatima`, `maryam`, … (students). The password is the `SEED_PASSWORD` you set; none is published.
7. **Features:**
   - browse and filter
   - join and leave with capacity and clash checks
   - create, edit and delete limited to the organizer or an admin
   - **waitlist** (new feature)
   - **stats** (summary view)
   - admin reset
   - loading, empty, success and error states
8. **Roles and security:**
   - hashing
   - httpOnly cookie
   - CSRF header plus SameSite
   - server validation
   - ownership and role checks
   - secrets in `.env`
   - React output escaping
   - only the filter preference in localStorage
9. **API.** A summary table with a link to `server/API.md`.
10. **Data model mapping (PHP → MongoDB).** The table from section 4.1.
11. **Tests:** `npm test`, with a list of what is covered.
12. **Screenshots:**
    - Browse on desktop and mobile
    - Login
    - Propose/Edit form with errors
    - My Schedule with the waitlist
    - Stats
    - Admin view
13. **Deployment:** the Render steps (section 11).
14. **AI assistance and attribution:** the earlier tools plus Claude Code (Anthropic) for Assignment 3 planning, implementation and documentation, with the code reviewed and tested. It states that no third-party UI assets are used.

---

## 11. Deployment (Render plus Atlas; needs the user's accounts)

1. **Atlas:**
   - Create a database user.
   - Under Network Access, allow `0.0.0.0/0`, because Render's IPs are not fixed.
   - Copy the SRV URI and add the database name `study_group_scheduler`.
2. **Render → New Web Service:**
   - Connect the GitHub repo and use the root directory.
   - Build command: `npm run build`. Start command: `npm start`.
   - Environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (long and random), `SEED_PASSWORD` and `APP_TIMEZONE=Asia/Karachi`.
   - Health check path: `/api/health`.
3. Run the seed once from your machine against the Atlas URI (`npm run seed`).
4. Put the URL in the README.

Because there is a single origin, there is no CORS configuration. The `Secure` cookie works over Render's HTTPS.

---

## 12. Requirement-to-rubric checklist

| Assignment 3 requirement / rubric line | Where it is met |
|---|---|
| Responsive React UI with reusable components (8) | §8.6–8.8. Components are reused across views (SessionCard, SessionList, StateMessage). Breakpoints at 768 and 1024 px. |
| Loading, empty, success and error states | `StateMessage`, `StatusBanner`, `useSessions.status`, the form errors |
| Documented Express REST API and HTTP behaviour (8) | §5.19 and §6, `server/API.md`, the status codes and error format |
| MongoDB schema, persistence, validation and seed data (7) | §4 models, §5.13–5.14 validators, §7 seed |
| Authentication, authorisation and safe configuration (7) | §5.7–5.10. bcrypt, JWT cookie, `requireAuth`/`requireRole`/`canModifySession`, `.env` with `.env.example` |
| Search/filter or summary view | Server-side filters (§5.15 `listSessions`) **and** Stats (§5.16) |
| One new feature beyond Assignment 2 | Waitlist with promotion (§5.15) |
| Tests for normal and unauthorised operations (5) | §9: 30 cases, including 401, 403 and 409 paths |
| Mapping from the PHP model to MongoDB | §4.1 → README |
| GitHub keeps all three stages (5) | §1 tags |
| Secrets kept out of GitHub | `.gitignore` covers `.env`. No credentials in the seed; the demo password comes from the environment. |
| Disclose AI use and cite reused code | README §14 |

---

## 13. Implementation order (one commit per phase)

1. **Repo prep:**
   - tags
   - the `assignment-3` branch
   - copy `styles.css` to `client/src/`
   - `git rm` the old files
   - the root `package.json` and `.gitignore`
2. **Server skeleton:**
   - `package.json`
   - `env.js`, `db.js`, `app.js`, `server.js`
   - `HttpError`
   - the error handler
   - the `/api/health` route
3. **Models, seed and courses:**
   - the User, Course and Session models
   - `time.js`
   - `seedData.js`, `seed.service.js` and `seed.js`
   - `GET /api/courses`
4. **Auth:**
   - `token.js`
   - the `auth` and `csrf` middleware
   - the auth validator, controller and routes
   - `auth.test.js`
5. **Sessions CRUD and filters:**
   - the session validator
   - the `listSessions`, `create`, `update`, `delete` and `findConflict` services
   - `serialize.js`
   - the routes
   - `sessions.test.js`
6. **Membership and waitlist:**
   - join and leave
   - the waitlist and promotion
   - `membership.test.js`
7. **Stats and admin reset:** the services, the routes and `admin-stats.test.js`. Write `server/API.md`.
8. **Client scaffold:**
   - Vite config
   - `main.jsx`
   - `api/client.js`
   - the Auth and Status contexts
   - `format.js`
   - App shell (Header, Tabs, Footer, StatusBanner)
9. **Client features:**
   - AuthPanel
   - BrowseView (FilterBar, SessionList, SessionCard)
   - SessionForm
   - ScheduleView
   - StatsView
   - the admin reset in Footer
10. **Styling pass:** port the class names, add the new classes, and check at 360, 768 and 1280 px widths.
11. **End-to-end check** with the Atlas URI (user-supplied):
    - seed
    - log in as a student
    - create a session, then edit it
    - try joining a full session, join its waitlist, have someone leave, and confirm the promotion
    - log in as admin, delete another user's session, and reset
12. **README, screenshots (user), deployment (user), then merge into `main` and tag `assignment-3`.**

---

## 14. Out of scope (deliberately)

- Password reset, email verification and changing a username.
- Rate limiting on login (worth a mention in the README as a production improvement).
- Real-time updates (WebSockets) and notifications when a waitlisted user is promoted (the promotion message is shown to whoever triggered it).
- Recurring sessions, editing courses in the UI, pagination (the data set is small).
- Client-side unit tests (the server tests cover the required normal and unauthorised cases).
