<?php
/* Mesure d'audience maison — ÉCRITURE (une vue de page).
 *   POST {"page":"jeu"}  (Content-Type application/json, même origine) → 204
 * Appelé par src/lib/audience.js UNIQUEMENT après consentement (« Accepter » du bandeau).
 * Aucune donnée personnelle lue ni stockée : ni IP, ni cookie, ni session, ni user-agent,
 * ni référent. Seul le couple (jour, page) est incrémenté — cf. lib/audience.php.
 * Lecture : api/stats.php. */

declare(strict_types=1);
require __DIR__ . '/../lib/audience.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function sortir(int $code, ?array $body = null): void
{
    http_response_code($code);
    if ($body !== null) {
        echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    header('Allow: POST');
    sortir(405, ['ok' => false, 'error' => 'POST attendu (lecture : api/stats.php)']);
}

/* Même origine uniquement (un autre site ne peut pas gonfler les compteurs depuis un navigateur). */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $oHost = parse_url($origin, PHP_URL_HOST);
    $oPort = parse_url($origin, PHP_URL_PORT);
    if (!is_string($oHost) || $oHost . ($oPort ? ":$oPort" : '') !== ($_SERVER['HTTP_HOST'] ?? '')) {
        sortir(403, ['ok' => false, 'error' => 'Origine refusée']);
    }
}
$site = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
if ($site !== '' && $site !== 'same-origin') {
    sortir(403, ['ok' => false, 'error' => 'Requête inter-sites refusée']);
}
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
    sortir(415, ['ok' => false, 'error' => 'Content-Type application/json attendu']);
}
$raw = file_get_contents('php://input', false, null, 0, 257);
if ($raw === false || strlen($raw) > 256) {
    sortir(413, ['ok' => false, 'error' => 'Corps trop volumineux']);
}
$in = json_decode($raw, true, 3);
$page = is_array($in) && is_string($in['page'] ?? null) ? $in['page'] : '';
if (!isset(AUDIENCE_PAGES[$page])) {
    sortir(400, ['ok' => false, 'error' => 'Page inconnue']);
}

try {
    audience_compter($page);
} catch (Throwable $e) {
    sortir(503, ['ok' => false, 'error' => 'Compteur indisponible']);
}
sortir(204);
