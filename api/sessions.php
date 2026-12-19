<?php
require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/helpers.php';

$db     = getDb();
$method = $_SERVER['REQUEST_METHOD'];

/* ================================================================
   GET  — Return all sessions as JSON (client does filtering)
   ================================================================ */
if ($method === 'GET') {
    $rows = $db->query(
        "SELECT s.*, c.name AS course_name
         FROM sessions s
         JOIN courses c ON s.course_code = c.code
         ORDER BY s.session_date, s.start_time"
    )->fetchAll();

    $attStmt = $db->prepare(
        "SELECT user_name FROM attendees WHERE session_id = ? ORDER BY id"
    );
    foreach ($rows as &$r) {
        $attStmt->execute([$r['id']]);
        $r['attendees']      = $attStmt->fetchAll(PDO::FETCH_COLUMN);
        $r['attendee_count'] = count($r['attendees']);
    }
    unset($r);

    jsonResponse([
        'sessions'    => $rows,
        'total'       => count($rows),
        'currentUser' => currentUser()
    ]);
}

/* ================================================================
   POST — All mutations (CSRF-protected)
   ================================================================ */
if ($method !== 'POST') {
    jsonError('Method not allowed', 405);
}
if (!verifyCsrf()) {
    jsonError('Invalid or missing CSRF token.', 403);
}

$input  = json_decode(file_get_contents('php://input'), true) ?? [];
$action = trim($input['action'] ?? '');

/* ---------- set-user ---------- */
if ($action === 'set-user') {
    $name = trim($input['name'] ?? '');
    setCurrentUser($name);
    jsonResponse(['currentUser' => currentUser()]);
}

/* ---------- helper: require logged-in user ---------- */
$user = currentUser();
if ($user === '' && $action !== 'set-user') {
    jsonError('Please set your name first.', 401);
}

/* ---------- create ---------- */
if ($action === 'create') {
    $errors = validateSessionInput($input, $db);
    if ($errors) jsonResponse(['errors' => $errors], 400);

    $stmt = $db->prepare(
        "INSERT INTO sessions (course_code,topic,session_date,start_time,end_time,capacity,location,organizer)
         VALUES (?,?,?,?,?,?,?,?)"
    );
    $stmt->execute([
        trim($input['course']),
        trim($input['topic']),
        trim($input['date']),
        trim($input['start']),
        trim($input['end']),
        (int) $input['capacity'],
        trim($input['location']),
        $user
    ]);
    $newId = (int) $db->lastInsertId();

    $db->prepare("INSERT INTO attendees (session_id,user_name) VALUES (?,?)")
       ->execute([$newId, $user]);

    jsonResponse(['message' => 'Session created.', 'id' => $newId], 201);
}

/* ---------- update ---------- */
if ($action === 'update') {
    $id = (int) ($input['id'] ?? 0);
    $session = fetchSession($db, $id);
    if (!$session) jsonError('Session not found.', 404);
    if (strcasecmp(trim($session['organizer']), $user) !== 0) {
        jsonError('Only the organizer can edit this session.', 403);
    }

    $errors = validateSessionInput($input, $db, $id);
    if ($errors) jsonResponse(['errors' => $errors], 400);

    // Capacity must not be below current attendee count
    $attCount = (int) $db->query(
        "SELECT COUNT(*) FROM attendees WHERE session_id = $id"
    )->fetchColumn();
    if ((int) $input['capacity'] < $attCount) {
        jsonResponse(['errors' => ['capacity' => "Cannot reduce below $attCount current attendees."]], 400);
    }

    $stmt = $db->prepare(
        "UPDATE sessions SET course_code=?,topic=?,session_date=?,start_time=?,end_time=?,capacity=?,location=?
         WHERE id=?"
    );
    $stmt->execute([
        trim($input['course']),
        trim($input['topic']),
        trim($input['date']),
        trim($input['start']),
        trim($input['end']),
        (int) $input['capacity'],
        trim($input['location']),
        $id
    ]);
    jsonResponse(['message' => 'Session updated.']);
}

/* ---------- delete ---------- */
if ($action === 'delete') {
    $id = (int) ($input['id'] ?? 0);
    $session = fetchSession($db, $id);
    if (!$session) jsonError('Session not found.', 404);
    if (strcasecmp(trim($session['organizer']), $user) !== 0) {
        jsonError('Only the organizer can delete this session.', 403);
    }
    $db->prepare("DELETE FROM sessions WHERE id = ?")->execute([$id]);
    jsonResponse(['message' => 'Session deleted.']);
}

/* ---------- join ---------- */
if ($action === 'join') {
    $id = (int) ($input['id'] ?? 0);
    $session = fetchSession($db, $id);
    if (!$session) jsonError('Session not found.', 404);

    // Already joined?
    $already = $db->prepare(
        "SELECT 1 FROM attendees WHERE session_id=? AND user_name=? COLLATE NOCASE"
    );
    $already->execute([$id, $user]);
    if ($already->fetch()) jsonError('You have already joined this session.');

    // Full?
    $count = (int) $db->query(
        "SELECT COUNT(*) FROM attendees WHERE session_id = $id"
    )->fetchColumn();
    if ($count >= (int) $session['capacity']) {
        jsonError('"' . $session['topic'] . '" is already full.');
    }

    // Time conflict?
    $conflict = findConflict($db, $user, $session['session_date'],
                             $session['start_time'], $session['end_time'], $id);
    if ($conflict) {
        jsonError('Schedule conflict with "' . $conflict['topic']
                  . '" (' . fmtTime($conflict['start_time'])
                  . ' – ' . fmtTime($conflict['end_time']) . ').');
    }

    $db->prepare("INSERT INTO attendees (session_id,user_name) VALUES (?,?)")
       ->execute([$id, $user]);
    jsonResponse(['message' => 'Joined "' . $session['topic'] . '".']);
}

/* ---------- leave ---------- */
if ($action === 'leave') {
    $id = (int) ($input['id'] ?? 0);
    $session = fetchSession($db, $id);
    if (!$session) jsonError('Session not found.', 404);

    if (strcasecmp(trim($session['organizer']), $user) === 0) {
        jsonError('Organizers cannot leave their own session.');
    }

    $del = $db->prepare(
        "DELETE FROM attendees WHERE session_id=? AND user_name=? COLLATE NOCASE"
    );
    $del->execute([$id, $user]);
    if ($del->rowCount() === 0) jsonError('You are not in this session.');
    jsonResponse(['message' => 'Left "' . $session['topic'] . '".']);
}

/* ---------- reset (demo helper) ---------- */
if ($action === 'reset') {
    $db->exec('DELETE FROM attendees');
    $db->exec('DELETE FROM sessions');
    $db->exec("DELETE FROM sqlite_sequence WHERE name IN ('sessions','attendees')");
    $db->exec(file_get_contents(__DIR__ . '/../db/seed.sql'));
    jsonResponse(['message' => 'Data reset to defaults.']);
}

jsonError('Unknown action.', 400);

/* ================================================================
   Internal helpers
   ================================================================ */
function fetchSession(PDO $db, int $id): ?array {
    $stmt = $db->prepare("SELECT * FROM sessions WHERE id = ?");
    $stmt->execute([$id]);
    return $stmt->fetch() ?: null;
}

function validateSessionInput(array $data, PDO $db, ?int $excludeId = null): array {
    $errors = [];
    $user = currentUser();

    $course   = trim($data['course']   ?? '');
    $topic    = trim($data['topic']    ?? '');
    $date     = trim($data['date']     ?? '');
    $start    = trim($data['start']    ?? '');
    $end      = trim($data['end']      ?? '');
    $capacity = $data['capacity']      ?? '';
    $location = trim($data['location'] ?? '');

    if ($course === '') {
        $errors['course'] = 'Course is required.';
    } else {
        $chk = $db->prepare("SELECT 1 FROM courses WHERE code = ?");
        $chk->execute([$course]);
        if (!$chk->fetch()) $errors['course'] = 'Invalid course.';
    }

    if ($topic === '')            $errors['topic'] = 'Topic is required.';
    elseif (mb_strlen($topic) > 80) $errors['topic'] = 'Topic must not exceed 80 characters.';

    if ($location === '') $errors['location'] = 'Location is required.';

    if ($date === '') {
        $errors['date'] = 'Date is required.';
    } elseif ($date < todayString()) {
        $errors['date'] = 'Date cannot be in the past.';
    }

    if ($start === '') $errors['start'] = 'Start time is required.';
    if ($end   === '') $errors['end']   = 'End time is required.';

    if ($start !== '' && $end !== '') {
        [$sh,$sm] = array_map('intval', explode(':', $start));
        [$eh,$em] = array_map('intval', explode(':', $end));
        if (($eh * 60 + $em) <= ($sh * 60 + $sm)) {
            $errors['end'] = 'End time must be after start time.';
        }
    }

    $cap = filter_var($capacity, FILTER_VALIDATE_INT);
    if ($cap === false || $cap < 2 || $cap > 12) {
        $errors['capacity'] = 'Capacity must be a whole number between 2 and 12.';
    }

    // Organizer schedule conflict
    if (empty($errors['start']) && empty($errors['end']) && empty($errors['date'])) {
        $conflict = findConflict($db, $user, $date, $start, $end, $excludeId);
        if ($conflict) {
            $errors['start'] = 'Schedule conflict with "' . $conflict['topic']
                             . '" (' . fmtTime($conflict['start_time'])
                             . ' – ' . fmtTime($conflict['end_time']) . ').';
        }
    }

    return $errors;
}
