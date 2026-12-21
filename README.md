# Study Group Scheduler

A full-stack MERN application for students to browse, propose, join and manage study sessions. This is **Assignment 3** of CS 344 (Web Engineering, Fall 2026), built on top of Assignments 1 (client-side) and 2 (PHP + SQLite).

> **How to run this submission:** the app runs locally. Follow [Setup](#setup) below — install, drop a MongoDB URI into `server/.env`, `npm run seed`, then `npm run build` and `npm start`, and open **http://localhost:5000**. Full step-by-step instructions are in the Setup section.

## Assigned idea and rule

- **Idea:** Self-chosen — Study Group Scheduler
- **Additional instructor rule:** None (self-chosen idea, so no extra rule was imposed)

## Project stages

| Tag | Stack | Scope |
|---|---|---|
| [`assignment-1`](../../tree/assignment-1) | HTML + CSS + vanilla JS | Static client with browse/propose/join, filters, mobile/tablet/desktop layouts. |
| [`assignment-2`](../../tree/assignment-2) | PHP 8.5 + SQLite + Fetch | Persistence, PDO CRUD, JSON endpoint, CSRF tokens, server validation. |
| [`assignment-3`](../../tree/assignment-3) | React + Express + MongoDB | Real accounts (bcrypt + JWT cookie), role-aware access, waitlist with auto-promotion, stats aggregation. |

## Tech stack (Assignment 3)

- **Client:** React 19 + Vite 6, plain JavaScript (no UI framework). Reused the Assignment 1/2 styles.
- **Server:** Express 5, Mongoose 8, bcryptjs, JWT in an httpOnly `SameSite=Strict` cookie.
- **Database:** MongoDB (Atlas or local).
- **Tests:** Node's built-in test runner + Supertest + `mongodb-memory-server` — no live DB required.

## Setup

### Requirements

- Node.js ≥ 22.9 (built on 24.19)
- A MongoDB Atlas cluster (or a local `mongod`)

### Install & configure

```sh
git clone <this repo>
cd study-group-scheduler
npm run install:all
cp server/.env.example server/.env
# Fill in MONGODB_URI, JWT_SECRET and SEED_PASSWORD in server/.env
```

### Seed the demo data

```sh
npm run seed
```

This creates 6 courses, 22 users (1 admin + 21 students) and 7 sessions. Every seeded user shares the `SEED_PASSWORD` you set.

### Run in development (two terminals)

```sh
npm run dev:server   # http://localhost:5000
npm run dev:client   # http://localhost:5173 (Vite, proxies /api → 5000)
```

### Run in production locally

```sh
npm run build        # builds the client into client/dist
npm start            # one Node service on http://localhost:5000 serves both API and client
```

### Tests

```sh
npm test             # 30 server tests, ~30 seconds (uses in-memory Mongo)
```

## Demo accounts

After `npm run seed`, the following accounts exist (they all share your `SEED_PASSWORD`):

| Username | Role |
|---|---|
| `admin` | Admin |
| `ali`, `fatima`, `abdullah`, `zainab`, `usman`, `hassan`, `daniyal` | Student (session organizers) |
| `ahmed`, `anam`, `maryam`, `noor`, … | Student |

No passwords are published; they're set from `server/.env`.

## Features

- Browse, filter and search sessions (by course, day, keyword, availability)
- Join and leave sessions with server-side capacity + schedule-clash checks
- Create, edit and delete — organizers (and admins) only
- **Waitlist** (new feature): when a session is full, users can queue; the first eligible waitlisted user is auto-promoted when a seat opens
- **Stats** summary: totals, fill rate, busiest day, per-course breakdown, your own activity
- Admin tab: **Reset Demo Data** (keeps registered accounts intact)
- Clear loading / empty / success / error states on every view
- Responsive layout (mobile, tablet, desktop breakpoints at 768 and 1024 px)

## Roles and security

- Passwords hashed with **bcryptjs** (never stored or returned in plain text)
- Auth uses a **JWT** in an **httpOnly, SameSite=Strict** cookie — never readable by client JavaScript
- **CSRF**: all unsafe requests must send `X-Requested-With: fetch`; browsers don't add it cross-site, which combined with SameSite blocks CSRF
- **Server-side validation** on every write (field validators + Mongoose schema)
- **Ownership checks** on edit/delete; **role checks** on admin-only routes
- **Secrets** live in `.env` (gitignored). Only `.env.example` is committed.
- React **escapes output** by default; no `dangerouslySetInnerHTML` is used anywhere
- Only a filter preference is persisted in `localStorage` (no sensitive data)

## API

Full reference: [`server/API.md`](server/API.md). Summary:

| Method | Path | Notes |
|---|---|---|
| POST/GET | `/api/auth/{register,login,logout,me}` | Cookie auth |
| GET | `/api/courses` | List courses |
| GET / POST / PUT / DELETE | `/api/sessions[/:id]` | CRUD; organizer-or-admin for write |
| POST | `/api/sessions/:id/{join,leave}` | Membership |
| POST / DELETE | `/api/sessions/:id/waitlist` | Waitlist |
| GET | `/api/stats` | Summary aggregation |
| POST | `/api/admin/reset` | Admin only |
| GET | `/api/health` | Liveness |

## Data model: PHP (A2) → MongoDB (A3)

| PHP / SQLite (Assignment 2) | MongoDB (Assignment 3) |
|---|---|
| none — user name was in `$_SESSION['current_user']` | `users { name, username (unique, lowercase), passwordHash, role }` |
| `courses(code PK, name)` | `courses { code (unique), name }` |
| `sessions(id, course_code, topic, session_date, start_time, end_time, capacity, location, organizer TEXT)` | `sessions { courseCode, topic, date, start, end, capacity, location, organizer: ObjectId→User, timestamps }` |
| `attendees(session_id FK, user_name, UNIQUE)` join table | `sessions.attendees: [ObjectId→User]` — small, bounded array (cap ≤ 12); uniqueness enforced atomically with `$ne` in the join update |
| none | `sessions.waitlist: [ObjectId→User]` (new, ordered) |
| `CHECK(capacity BETWEEN 2 AND 12)` | Mongoose `min: 2, max: 12` + validator |
| `ON DELETE CASCADE` on attendees | Implicit: deleting the session removes its arrays |

Dates and times are kept as `YYYY-MM-DD` / `HH:MM` strings (same as Assignment 2), so string comparison works for both sorting and the clash check.

## Tests (coverage)

`npm test` runs 30 cases across four files:

- **auth**: register hashes password; duplicate (case-insensitive) username; weak input; `role: admin` in body ignored; bad credentials → 401; cookie flags; NoSQL object injection blocked.
- **sessions**: anonymous read works; write requires auth; missing CSRF → 403; validation errors; organizer is first attendee; edit by other → 403; admin delete works; invalid id → 400; filters (course, q, day, hideFull); capacity shrink; organizer clash on create.
- **membership**: double join → 409; full session → 409 (with `canWaitlist`); overlap vs back-to-back; organizer-leave guard; waitlist 409 when seats available, positions when full; auto-promote on leave; skip waitlisted user with a clash; raise capacity promotes multiple.
- **admin-stats**: reset denied to students/anonymous; admin reset keeps registered users; stats totals and `perCourse.fillRate` math; `mine` section for logged-in viewer.

## Screenshots

All screenshots are of the running Assignment 3 app against the seeded Atlas data.

### Browse (desktop, anonymous)
Anonymous visitors can see every upcoming session and filter them, but the join button becomes "Log in to join".
![Browse — desktop](Screenshots/main_page.png)

### Browse (mobile / responsive)
The same page at a 414 px viewport — filter panel stacks, cards go to a single column.
![Browse — mobile](Screenshots/responsive_design.png)

### Log in panel
![Log in](Screenshots/login_page.png)

### Browse (logged in as a student)
Join / Leave / Join waitlist buttons replace the "Log in to join" placeholder; the full Electromagnetism session shows a "1 on waitlist" badge.
![Browse — logged in](Screenshots/browse_logged_in.png)

### Propose / Edit form
![Propose form](Screenshots/propose_a_schedule.png)

### My Schedule (with a waitlist entry)
Maryam is joined to AVL Trees and is first on the Electromagnetism waitlist — she will be auto-promoted when a seat opens.
![My Schedule](Screenshots/user's_schedule.png)

### Stats view
Aggregated totals (sessions, seats filled, average fill rate, busiest day) and a per-course breakdown with fill bars and waitlist counts.
![Stats view](Screenshots/stats_view.png)

### Admin view
Signed in as `admin` — the "Admin" badge appears next to the name and Edit/Delete buttons show on every session, not just the ones they organize.
![Admin view](Screenshots/admin_view.png)

## AI assistance and attribution

AI assistants helped with scaffolding, implementation and documentation:

- Google Antigravity (Gemini) and GitHub Copilot — Assignments 1 and 2
- Claude Code (Anthropic Opus) — Assignment 3 planning, implementation and docs

All code was reviewed, tested and run locally. No third-party UI libraries, icon sets or fonts are used; styles were ported from Assignment 1 and extended. Screenshots are from the running project.

## Future work (deliberately out of scope)

- Password reset, email verification, username change
- Rate limiting on login
- Real-time notifications for waitlist promotions (WebSockets)
- Recurring sessions, course management UI, pagination
