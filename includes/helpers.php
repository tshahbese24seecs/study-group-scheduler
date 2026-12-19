<?php
if (session_status() === PHP_SESSION_NONE) session_start();

/* ---------- HTML escaping ---------- */
function h(string $s): string {
    return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/* ---------- CSRF ---------- */
function csrfToken(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verifyCsrf(): bool {
    $token = $_SERVER['HTTP_X_CSRF_TOKEN']
          ?? $_POST['csrf_token']
          ?? '';
    return hash_equals(csrfToken(), $token);
}

/* ---------- Current user (session-based) ---------- */
function currentUser(): string {
    return trim($_SESSION['current_user'] ?? '');
}

function setCurrentUser(string $name): void {
    $_SESSION['current_user'] = trim($name);
}

/* ---------- JSON responses ---------- */
function jsonResponse(mixed $data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function jsonError(string $message, int $status = 400): never {
    jsonResponse(['error' => $message], $status);
}

/* ---------- Conflict detection ---------- */
function findConflict(PDO $db, string $user, string $date,
                      string $start, string $end, ?int $excludeId = null): ?array {
    $sql = "SELECT s.id, s.topic, s.start_time, s.end_time
            FROM sessions s
            JOIN attendees a ON s.id = a.session_id
            WHERE a.user_name = ? COLLATE NOCASE
              AND s.session_date = ?
              AND s.start_time < ?
              AND ? < s.end_time";
    $params = [$user, $date, $end, $start];
    if ($excludeId !== null) {
        $sql .= " AND s.id != ?";
        $params[] = $excludeId;
    }
    $sql .= " LIMIT 1";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetch() ?: null;
}

/* ---------- Today string (timezone-safe) ---------- */
function todayString(): string {
    return date('Y-m-d');
}

/* ---------- Format time for messages ---------- */
function fmtTime(string $t): string {
    [$h, $m] = array_map('intval', explode(':', $t));
    $p = $h >= 12 ? 'PM' : 'AM';
    $h12 = $h % 12 ?: 12;
    return sprintf('%d:%02d %s', $h12, $m, $p);
}
