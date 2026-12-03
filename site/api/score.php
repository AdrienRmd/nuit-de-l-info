<?php
/* Tableau des scores partagé de l'escape game.
 *   GET  → tableau JSON [{pseudo, time, date}], trié par temps croissant.
 *   POST {"pseudo": str, "time": int ms} (Content-Type: application/json) → 201 + tableau.
 * Validation stricte, verrou flock, 200 entrées max (on garde les meilleurs temps).
 * CORS : same-origin uniquement (aucun en-tête Access-Control-*, Origin étrangère refusée). */

declare(strict_types=1);
require __DIR__ . '/../lib/store.php';

const SCORE_MAX_ENTRIES = 200;
const SCORE_MIN_MS = 1000;        // 1 s
const SCORE_MAX_MS = 86400000;    // 24 h

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply(int $code, $body): void
{
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function scores_clean($rows): array
{
    if (!is_array($rows)) {
        return [];
    }
    $out = [];
    foreach ($rows as $r) {
        if (is_array($r) && is_string($r['pseudo'] ?? null) && is_int($r['time'] ?? null)) {
            $out[] = ['pseudo' => $r['pseudo'], 'time' => $r['time'], 'date' => (int)($r['date'] ?? 0)];
        }
    }
    usort($out, fn($a, $b) => $a['time'] <=> $b['time']);
    return $out;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET' || $method === 'HEAD') {
    [$rows] = store_read('scores');
    reply(200, scores_clean($rows));
}

if ($method !== 'POST') {
    header('Allow: GET, POST');
    reply(405, ['error' => 'Méthode non autorisée']);
}

// Same-origin : si le navigateur envoie Origin, elle doit être celle du site.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $host = $_SERVER['HTTP_HOST'] ?? '';
    $oHost = parse_url($origin, PHP_URL_HOST);
    $oPort = parse_url($origin, PHP_URL_PORT);
    if (!is_string($oHost) || $oHost . ($oPort ? ":$oPort" : '') !== $host) {
        reply(403, ['error' => 'Origine refusée']);
    }
}

// JSON obligatoire : un formulaire HTML tiers ne peut pas envoyer ce Content-Type sans pré-vol CORS.
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
    reply(415, ['error' => 'Content-Type application/json attendu']);
}

$raw = file_get_contents('php://input', false, null, 0, 1025);
if ($raw === false || strlen($raw) > 1024) {
    reply(413, ['error' => 'Corps trop volumineux']);
}
try {
    $in = json_decode($raw, true, 4, JSON_THROW_ON_ERROR);
} catch (JsonException $e) {
    reply(400, ['error' => 'JSON invalide']);
}
if (!is_array($in) || array_is_list($in)) {
    reply(400, ['error' => 'Objet {pseudo, time} attendu']);
}

$pseudo = $in['pseudo'] ?? null;
if (!is_string($pseudo)) {
    reply(422, ['error' => 'pseudo manquant']);
}
$pseudo = trim(preg_replace('/\s+/u', ' ', $pseudo) ?? '');
// Lettres (accents compris), chiffres, espace, tiret, point, underscore ; 1 à 20 caractères.
if (!preg_match('/^[\p{L}\p{N}][\p{L}\p{N} ._\-]{0,19}$/u', $pseudo) || mb_strlen($pseudo) > 20) {
    reply(422, ['error' => 'pseudo invalide (1-20 caractères : lettres, chiffres, espace . _ -)']);
}

$time = $in['time'] ?? null;
if (is_float($time) && is_finite($time) && floor($time) === $time) {
    $time = (int)$time; // JSON.stringify peut produire 12345.0 côté JS : on accepte les flottants entiers
}
if (!is_int($time) || $time < SCORE_MIN_MS || $time > SCORE_MAX_MS) {
    reply(422, ['error' => 'time invalide (entier en millisecondes, entre 1 s et 24 h)']);
}

try {
    $rows = store_locked(function () use ($pseudo, $time) {
        [$rows] = store_read('scores');
        $rows = scores_clean($rows);
        $rows[] = ['pseudo' => $pseudo, 'time' => $time, 'date' => (int)round(microtime(true) * 1000)];
        usort($rows, fn($a, $b) => $a['time'] <=> $b['time']);
        $rows = array_slice($rows, 0, SCORE_MAX_ENTRIES);
        store_write_atomic('scores', $rows);
        return $rows;
    });
} catch (Throwable $e) {
    error_log('score.php: ' . $e->getMessage());
    reply(500, ['error' => 'Enregistrement impossible']);
}

reply(201, $rows);
