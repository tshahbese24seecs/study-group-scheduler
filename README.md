# Study Group Scheduler

A client-side web application for university students to browse, join, schedule, and propose peer study groups.

## Assigned Idea and Rule

Idea: Self-chosen (Study Group Scheduler). Extra rule from instructor: None.

## Live Demo

[Study Group Scheduler Live Demo](https://tshahbese24seecs.github.io/study-group-scheduler/)

## Screenshots

### Browse View (Desktop)
![Browse View Desktop](Screenshots/main_page.png)

### Browse View (Mobile)
![Browse View Mobile](Screenshots/responsive_design.png)

### Propose Session Form
![Propose Session Form](Screenshots/propose_a_schedule.png)

### My Schedule View
![My Schedule View](Screenshots/user's_schedule.png)

## Features

- **Session Filtering**: Filter study groups by course dropdown, day of the week, keyword text search (matching topic, location, organizer, or course), and a checkbox to hide full sessions.
- **Join and Leave Logic**: Enrolls or withdraws the active user from sessions with validations for non-empty user name, group capacity limits, and time overlap prevention.
- **Propose Session Form**: Allows users to propose new study groups with browser-native constraint validation and custom validation checks (non-empty fields, max 80 characters for topic, non-past date, end time after start time, capacity between 2 and 12, and organizer schedule conflict prevention).
- **My Schedule**: Lists sessions the current user has joined, updating in real time as the user joins, leaves, or proposes sessions, with dedicated empty-state feedback.
- **Data Persistence**: Stores session records and current user name in browser `localStorage`.
- **Demo Data Reset**: Includes a built-in helper function to restore seed session records.

## How to Run

1. Open `index.html` directly in any modern web browser (e.g., Chrome, Firefox, Edge, Safari). No installation, build process, bundler, or web server is required.
2. Data entered into the application is persisted across browser refreshes using `localStorage` under the keys `study_group_sessions` and `study_group_user`.
3. To reset the application data back to the default seed sessions, open the browser Developer Console (F12 or Ctrl+Shift+I) and run:
   ```javascript
   resetSessions(); location.reload();
   ```

## Design Note

### User and Problem
A SEECS undergraduate who wants to study with peers for a specific course. Study groups are arranged in scattered chats, so students miss sessions, double-book themselves, or join groups that are already full.

### Core Workflow
1. Enter your name in the current user field in the header.
2. Browse available study sessions and use the course, day, keyword, and hide-full filters to narrow down options.
3. Join an open session, subject to capacity and schedule clash verification.
4. Switch to the Propose tab to create a new session, where the organizer is automatically registered as the first attendee.
5. Switch to the My Schedule tab to review all sessions you are currently attending, with options to leave sessions when needed.

### WDLC Stages
- **Planning**: Defined project scope, functional requirements, data entities, and schedule conflict constraints for a peer study scheduler.
- **Analysis**: Determined required data attributes, validation rules, accessibility requirements, and client-side storage mechanisms.
- **Design**: Created a mobile-first single-page interface with tabbed views, responsive CSS grid/flexbox layouts, and accessible component states.
- **Development**: Implemented the semantic HTML structure, CSS custom properties and responsive rules, and modular vanilla JavaScript data, rendering, and event layers.
- **Testing**: Manually verified interface rendering, form validations, filter behavior, and layout responsiveness at 320px, 768px, and 1280px viewports.
- **Deployment**: Hosted the client-side files directly on GitHub Pages without requiring a backend runtime.
- **Maintenance**: Structured data access and storage functions with fallback error handling to support future schema updates or backend integration.

### Client versus Server
The application currently runs entirely client-side in the browser, including session filtering, form validation, time conflict detection, and `localStorage` persistence. No backend server or remote database is connected.

To support production multi-user collaboration, the following capabilities would move to a server:
- Shared database storing study sessions and attendee lists synchronized across all users in real time.
- Authentication and user accounts replacing the client-side name input.
- Server-side concurrency control to prevent race conditions when two users join the final seat simultaneously.
- Authorization checks ensuring only organizers can edit or cancel a session, and attendees can only manage their own enrollments.

### Data Model
Each session is stored as an object with the following properties:
- `id`: A unique string identifier incremented numerically (e.g., `"1"`, `"2"`).
- `course`: A string course code matching an entry in `COURSES` (e.g., `"CS-344"`).
- `topic`: A string describing the study topic (maximum 80 characters when proposed).
- `date`: A calendar date string in `"YYYY-MM-DD"` format.
- `start`: A 24-hour start time string in `"HH:MM"` format.
- `end`: A 24-hour end time string in `"HH:MM"` format.
- `capacity`: An integer number between 2 and 12 representing the maximum attendee limit.
- `location`: A string describing the physical meeting room or venue.
- `organizer`: A string containing the name of the user who created the session.
- `attendees`: An array of strings containing the names of all registered participants, always including the organizer.

### Overlap Rules
- **Same Date**: Two sessions can only conflict if their `date` properties are identical.
- **Strict Overlap**: A conflict exists if and only if `startA < endB` and `startB < endA` (calculated in minutes from midnight).
- **Back-to-Back Allowed**: If session A ends exactly when session B starts (`endA === startB`), they do not conflict.
- **Organizer Rules**: The proposing user is automatically added to `attendees` upon creation, and organizers are prohibited from leaving their own session.

## Accessibility and Responsive Notes

- **Accessible Markup**: Semantic elements (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`) are used throughout.
- **Form Association**: All inputs and selects feature explicit `<label for="...">` pairings and inline error containers.
- **Live Status Feedback**: An `#status-region` element configured with `aria-live="polite"` and `role="status"` announces join, leave, and validation outcomes.
- **Tab Navigation & Keyboard Support**: Tab buttons use `aria-selected` and `tabindex` management, with ArrowLeft and ArrowRight keyboard navigation supporting circular wraparound.
- **Focus Indicators**: Explicit `:focus-visible` outlines ensure keyboard navigation visibility across buttons, inputs, links, and selects.
- **Responsive Layout**: Designed mobile-first with exactly two min-width media queries:
  - `768px` (Tablet): Two-column card grid, multi-column filter area, paired form fields, and header row alignment.
  - `1024px` (Desktop): Expanded max-width (1140px), two-column Browse layout with a 280px sticky filter sidebar, 3-column session card grid with auto-fill fallback, and a centered Propose form.

## AI Assistance Disclosure

I used an AI assistant (Google Antigravity / Gemini) for initial code scaffolding, responsive CSS layout recommendations, time overlap constraint formulation, and drafting documentation. All code and logic were manually reviewed, tested, and verified.

## Attribution

No external libraries, frameworks, preprocessors, icon sets, fonts, or third-party templates were used. All HTML, CSS, and JavaScript files were written from scratch using standard web platform APIs.
