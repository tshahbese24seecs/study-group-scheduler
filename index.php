<?php
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/db.php';

$db          = getDb();
$csrfToken   = csrfToken();
$currentUser = currentUser();
$courses     = $db->query("SELECT code, name FROM courses ORDER BY code")->fetchAll();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="csrf-token" content="<?= h($csrfToken) ?>">
  <title>Study Group Scheduler</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>

  <header class="app-header">
    <h1 class="app-title">Study Group Scheduler</h1>
    <div class="user-container">
      <label for="user-name">Current User Name:</label>
      <input type="text" id="user-name" name="userName" value="<?= h($currentUser) ?>">
    </div>
  </header>

  <nav class="app-nav" role="tablist" aria-label="Main Navigation">
    <button type="button" id="tab-browse" class="tab-button" role="tab" aria-controls="browse-section">Browse</button>
    <button type="button" id="tab-propose" class="tab-button" role="tab" aria-controls="propose-section">Propose</button>
    <button type="button" id="tab-schedule" class="tab-button" role="tab" aria-controls="schedule-section">My Schedule</button>
  </nav>

  <main class="app-main">

    <div id="status-region" class="status-region visually-hidden" aria-live="polite" role="status"></div>

    <!-- Browse Section -->
    <section id="browse-section" class="tab-panel" role="tabpanel" aria-labelledby="browse-heading">
      <h2 id="browse-heading">Browse</h2>

      <div class="filter-area" id="filter-area">
        <div class="filter-field">
          <label for="filter-course">Course:</label>
          <select id="filter-course" name="filterCourse">
            <option value="">All Courses</option>
            <?php foreach ($courses as $c): ?>
            <option value="<?= h($c['code']) ?>"><?= h($c['code'] . ' - ' . $c['name']) ?></option>
            <?php endforeach; ?>
          </select>
        </div>

        <div class="filter-field">
          <label for="filter-day">Day of Week:</label>
          <select id="filter-day" name="filterDay">
            <option value="">All Days</option>
            <option value="Monday">Monday</option>
            <option value="Tuesday">Tuesday</option>
            <option value="Wednesday">Wednesday</option>
            <option value="Thursday">Thursday</option>
            <option value="Friday">Friday</option>
            <option value="Saturday">Saturday</option>
            <option value="Sunday">Sunday</option>
          </select>
        </div>

        <div class="filter-field">
          <label for="filter-keyword">Keyword Search:</label>
          <input type="search" id="filter-keyword" name="filterKeyword">
        </div>

        <div class="filter-field filter-checkbox">
          <input type="checkbox" id="filter-hide-full" name="filterHideFull">
          <label for="filter-hide-full">Hide full groups</label>
        </div>
      </div>

      <p id="results-count" class="results-count"></p>
      <div id="session-cards" class="session-cards"></div>
    </section>

    <!-- Propose / Edit Section -->
    <section id="propose-section" class="tab-panel" role="tabpanel" aria-labelledby="propose-heading">
      <h2 id="propose-heading">Propose a Study Session</h2>

      <form id="propose-form" class="propose-form" novalidate>
        <input type="hidden" id="propose-session-id" name="session_id" value="">

        <div class="form-group">
          <label for="propose-course">Course:</label>
          <select id="propose-course" name="course" required>
            <option value="">Select a course</option>
            <?php foreach ($courses as $c): ?>
            <option value="<?= h($c['code']) ?>"><?= h($c['code'] . ' - ' . $c['name']) ?></option>
            <?php endforeach; ?>
          </select>
          <span id="course-error" class="error-message"></span>
        </div>

        <div class="form-group">
          <label for="propose-topic">Topic:</label>
          <input type="text" id="propose-topic" name="topic" maxlength="80" required>
          <span id="topic-error" class="error-message"></span>
        </div>

        <div class="form-group">
          <label for="propose-date">Date:</label>
          <input type="date" id="propose-date" name="date" min="<?= h(todayString()) ?>" required>
          <span id="date-error" class="error-message"></span>
        </div>

        <div class="form-group">
          <label for="propose-start-time">Start Time:</label>
          <input type="time" id="propose-start-time" name="startTime" required>
          <span id="start-time-error" class="error-message"></span>
        </div>

        <div class="form-group">
          <label for="propose-end-time">End Time:</label>
          <input type="time" id="propose-end-time" name="endTime" required>
          <span id="end-time-error" class="error-message"></span>
        </div>

        <div class="form-group">
          <label for="propose-capacity">Capacity:</label>
          <input type="number" id="propose-capacity" name="capacity" min="2" max="12" required>
          <span id="capacity-error" class="error-message"></span>
        </div>

        <div class="form-group">
          <label for="propose-location">Location:</label>
          <input type="text" id="propose-location" name="location" required>
          <span id="location-error" class="error-message"></span>
        </div>

        <button type="submit" id="propose-submit" class="submit-btn">Propose Study Group</button>
      </form>
    </section>

    <!-- My Schedule Section -->
    <section id="schedule-section" class="tab-panel" role="tabpanel" aria-labelledby="schedule-heading">
      <h2 id="schedule-heading">My Schedule</h2>
      <p id="schedule-empty-message" class="empty-schedule-message">You have not joined any study groups yet.</p>
      <div id="joined-sessions" class="joined-sessions"></div>
    </section>

  </main>

  <footer class="app-footer">
    <p>&copy; Study Group Scheduler
      <span style="margin-left:1rem">
        <button type="button" id="reset-demo-btn" class="btn btn-secondary"
                style="font-size:.75rem;min-height:auto;padding:.25rem .75rem">
          Reset Demo Data
        </button>
      </span>
    </p>
  </footer>

  <script src="app.js"></script>
</body>
</html>
