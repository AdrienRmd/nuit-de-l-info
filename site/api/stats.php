<?php
/* Mesure d'audience maison — LECTURE PUBLIQUE (attendu « Conforme by design » :
 * accès en lecture aux statistiques).
 *   GET  → JSON : totaux par page, par jour (plus récent d'abord), aujourd'hui.
 *   HEAD → en-têtes seuls.
 * Ne contient que des agrégats (jour × page) : rien sur aucun visiteur.
 * Rendu lisible : stats.html (même source). */

declare(strict_types=1);
require __DIR__ . '/../lib/audience.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Access-Control-Allow-Origin: *'); // données publiques, sans cookie : lisibles depuis n'importe où

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'HEAD') {
    exit;
}
if ($method !== 'GET') {
    header('Allow: GET, HEAD');
    http_response_code(405);
    echo json_encode(['error' => 'Lecture seule (GET)'], JSON_UNESCAPED_UNICODE);
    exit;
}
echo json_encode(audience_stats(), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
