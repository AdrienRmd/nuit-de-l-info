<?php
/* Tableau des scores partagé de l'escape game — LECTURE SEULE.
 *   GET  → tableau JSON [{pseudo, time (ms), date (ms)}], trié par temps croissant.
 *   HEAD → en-têtes seuls.
 * L'écriture passe exclusivement par api/verrou.php (action « fin ») : le temps y est mesuré
 * par le serveur et les 6 verrous doivent avoir été ouverts dans la session (R2 §4.1-4.2).
 * Un POST direct ici répond 410 : plus de « 1re place en 1 seconde » avec curl.
 * CORS : same-origin uniquement (aucun en-tête Access-Control-*). */

declare(strict_types=1);
require __DIR__ . '/../lib/store.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'HEAD') {
    exit;
}

if ($method === 'GET') {
    [$rows] = store_read('scores');
    echo json_encode(store_scores_clean($rows), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if ($method === 'POST') {
    http_response_code(410);
    echo json_encode(['error' => 'Les scores sont enregistrés par api/verrou.php (action « fin »), temps mesuré par le serveur.'], JSON_UNESCAPED_UNICODE);
    exit;
}

header('Allow: GET, HEAD');
http_response_code(405);
echo json_encode(['error' => 'Méthode non autorisée'], JSON_UNESCAPED_UNICODE);
