<?php
/**
 * PDO SQLite connection singleton.
 * Auto-creates the database and runs schema + seed on first access.
 */
function getDb(): PDO {
    static $pdo = null;
    if ($pdo !== null) return $pdo;

    $dbDir  = __DIR__ . '/../db';
    $dbPath = $dbDir . '/study_groups.sqlite';
    $isNew  = !file_exists($dbPath);

    $pdo = new PDO('sqlite:' . $dbPath);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->exec('PRAGMA foreign_keys = ON');
    $pdo->exec('PRAGMA journal_mode = WAL');

    if ($isNew) {
        $pdo->exec(file_get_contents($dbDir . '/schema.sql'));
        $pdo->exec(file_get_contents($dbDir . '/seed.sql'));
    }
    return $pdo;
}
