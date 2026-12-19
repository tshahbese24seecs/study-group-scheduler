# Study Group Scheduler

A PHP and SQLite web app for students to browse, join, propose, edit, and delete study sessions.

## Assigned Idea and Rule

- **Idea:** Self-chosen — Study Group Scheduler
- **Additional instructor rule:** None

## Requirements

- PHP 8.5 with PDO and the PDO SQLite extension
- A web browser

## Run Locally

1. Install PHP 8.5 and enable `pdo_sqlite`.
2. From the project directory, start PHP's built-in web server:

   ```sh
   php -S 127.0.0.1:8000
   ```

3. Open <http://127.0.0.1:8000/index.php>. On first run, the app creates `db/study_groups.sqlite` from `db/schema.sql` and `db/seed.sql`.
4. Enter a name to use the app. Session mutations use the PHP session, prepared PDO statements, server-side validation, and CSRF tokens.

The SQLite database is local runtime data and should not be committed. To reset demo records, use the **Reset Demo Data** button.

## Features

- Browse and filter sessions by course, day, keyword, and availability.
- Join or leave sessions, with server checks for capacity and schedule conflicts.
- Create, edit, and delete sessions; only the session organizer can edit or delete.
- Fetches JSON asynchronously and renders loading, empty, success, and error feedback without page reloads.
- Saves only course/day filter preferences in `localStorage`; user names and session records are stored server-side.

## Manual Test Cases

Run the app locally and follow [the test cases](tests/manual-test-cases.md). They cover missing input, successful create/update, organizer ownership, and an invalid duplicate join.

## Screenshots

### Browse View (Desktop)
![Browse View Desktop](Screenshots/main_page.png)

### Browse View (Mobile)
![Browse View Mobile](Screenshots/responsive_design.png)

### Propose Session Form
![Propose Session Form](Screenshots/propose_a_schedule.png)

### My Schedule View
![My Schedule View](Screenshots/user's_schedule.png)

## Design Notes

Study sessions belong to a course and have a date, start/end time, capacity, location, organizer, and attendees. Overlapping sessions on the same date conflict when `startA < endB` and `startB < endA`; back-to-back sessions are allowed. The organizer is added as an attendee at creation and cannot leave their own session.

Names identify users for this assignment; this demo does not implement account authentication. Ownership is checked against the PHP session's current name, and POST requests require a CSRF token.

## AI Assistance and Attribution

An AI assistant (Google Antigravity / Gemini, and Copilot) assisted with scaffolding, implementation, and documentation. The code was reviewed and tested. No external libraries, fonts, icon sets, or third-party assets are used; screenshots are from the project.
