<?php
/* Escape game : validation CÔTÉ SERVEUR (R2 §4.2-4.3).
 * Les réponses, indices et explications ne quittent jamais le serveur avant d'être mérités :
 * ils sont dans data/.reponses.json (privé, refusé par Apache). Le temps est mesuré ici.
 *
 *   GET                                   → état de la session (reprise après rechargement)
 *   POST {"action":"start"}               → nouvelle partie : debut = time(), resolus = [], indices = 0
 *   POST {"action":"check","id","reponse"}→ {ok:true, expl} si juste, {ok:false} sinon (rien d'autre)
 *   POST {"action":"indice","id","n"}     → indice n (1, 2…) ; +120 s de pénalité au 1er affichage
 *   POST {"action":"fin","pseudo"}        → inscrit le score si les 6 verrous sont ouverts
 *   POST {"action":"reset"}               → abandonne la partie de la session
 *
 * Garde-fous : session HttpOnly + Secure (HTTPS) + SameSite=Strict ; same-origin strict ;
 * Content-Type application/json ; corps ≤ 1 Kio ; 20 check/min/session et 40 check/min/IP
 * (compteur haché data/.ratelimit.json) ; 1 fin par partie ; plancher 60 s ; 1 ligne par pseudo
 * (meilleur temps) ; HEAD sans corps. Écriture des scores via lib/store.php (flock + rename). */

declare(strict_types=1);
require __DIR__ . '/../lib/joueur.php';   // inclut lib/store.php ; crédit d'XP de l'espace joueur

const PENALITE_S = 120;         // 2 min par indice
const PLANCHER_S = 60;          // temps minimal crédible pour 6 verrous
const RL_FENETRE = 60;          // secondes
const RL_SESSION = 20;          // check par fenêtre et par session
const RL_IP = 40;               // check par fenêtre et par IP (salle partagée derrière un NAT : marge)
const MAX_REPONSE = 200;        // caractères

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Vary: Cookie');

function out(int $code, array $body): void
{
    http_response_code($code);
    $body = aube_sortie($body);   // ?lang=en : messages traduits (lib/langue.php) ; FR par défaut
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'HEAD') {
    exit;
}
if ($method !== 'GET' && $method !== 'POST') {
    header('Allow: GET, HEAD, POST');
    out(405, ['ok' => false, 'error' => 'Méthode non autorisée']);
}

/* ---------- session ---------- */
$https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
$sessDir = sys_get_temp_dir() . '/aube-sessions';
if (!is_dir($sessDir)) {
    @mkdir($sessDir, 0700, true);
}
// Dossier dédié : le nettoyage d'Ubuntu (24 min) ne s'y applique pas, une partie peut durer la nuit.
ini_set('session.save_path', $sessDir);
ini_set('session.gc_maxlifetime', '86400');
ini_set('session.gc_probability', '1');
ini_set('session.gc_divisor', '200');
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
ini_set('session.use_trans_sid', '0');
session_name('aube_jeu');
session_set_cookie_params([
    'lifetime' => 86400,
    'path' => rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/api/verrou.php')), '/') . '/',
    'secure' => $https,
    'httponly' => true,
    'samesite' => 'Strict',
]);

/* ---------- données privées ---------- */
[$rep] = store_read('reponses');
if (!is_array($rep) || !$rep) {
    out(503, ['ok' => false, 'error' => 'Jeu indisponible (réponses absentes côté serveur)']);
}
$REP = [];
foreach ($rep as $r) {
    if (is_array($r) && is_string($r['id'] ?? null)) {
        $REP[$r['id']] = aube_localiser($r);   // ?lang=en : indices + explication anglais (surcouche « en »)
    }
}
$IDS = array_keys($REP);

function nouveau_jeu(): array
{
    return ['debut' => time(), 'resolus' => [], 'indices' => 0, 'vus' => [], 'termine' => null, 'fini' => false, 'checks' => []];
}

/* État renvoyé au client : seulement ce qu'il a déjà mérité. */
function etat(?array $j, array $REP): array
{
    $totaux = [];
    foreach ($REP as $id => $r) {
        $totaux[$id] = count($r['hints'] ?? []);
    }
    if ($j === null) {
        return ['ok' => true, 'actif' => false, 'resolus' => [], 'indices' => 0, 'vus' => (object)[], 'totaux' => $totaux, 'textes' => (object)[]];
    }
    $textes = [];
    foreach ($REP as $id => $r) {
        $t = [];
        $n = (int)($j['vus'][$id] ?? 0);
        if ($n > 0) {
            $t['hints'] = array_slice($r['hints'] ?? [], 0, $n);
        }
        if (in_array($id, $j['resolus'], true)) {
            $t['expl'] = (string)($r['expl'] ?? '');
        }
        if ($t) {
            $textes[$id] = $t;
        }
    }
    $fin = $j['termine'] ?? time();
    return [
        'ok' => true,
        'actif' => true,
        'resolus' => $j['resolus'],
        'indices' => $j['indices'],
        'vus' => (object)$j['vus'],
        'totaux' => $totaux,
        'textes' => (object)$textes,
        'ecoule' => $fin - $j['debut'],                 // secondes, hors pénalités
        'penalite' => $j['indices'] * PENALITE_S,       // secondes
        'termine' => $j['termine'] !== null,            // les 6 verrous sont ouverts (chrono figé)
        'fini' => $j['fini'],                           // score déjà inscrit
    ];
}

/* ---------- GET : état (sans créer de session si le visiteur n'en a pas) ---------- */
if ($method === 'GET') {
    if (isset($_COOKIE[session_name()])) {
        session_start(['read_and_close' => true]);
    }
    out(200, etat($_SESSION['jeu'] ?? null, $REP));
}

/* ---------- POST : contrôles d'origine et de format ---------- */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $oHost = parse_url($origin, PHP_URL_HOST);
    $oPort = parse_url($origin, PHP_URL_PORT);
    if (!is_string($oHost) || $oHost . ($oPort ? ":$oPort" : '') !== ($_SERVER['HTTP_HOST'] ?? '')) {
        out(403, ['ok' => false, 'error' => 'Origine refusée']);
    }
}
$site = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
if ($site !== '' && $site !== 'same-origin' && $site !== 'none') {
    out(403, ['ok' => false, 'error' => 'Requête inter-sites refusée']);
}
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
    out(415, ['ok' => false, 'error' => 'Content-Type application/json attendu']);
}
$raw = file_get_contents('php://input', false, null, 0, 1025);
if ($raw === false || strlen($raw) > 1024) {
    out(413, ['ok' => false, 'error' => 'Corps trop volumineux (1 Kio max)']);
}
try {
    $in = json_decode($raw, true, 4, JSON_THROW_ON_ERROR);
} catch (JsonException $e) {
    out(400, ['ok' => false, 'error' => 'JSON invalide']);
}
if (!is_array($in) || array_is_list($in) || !is_string($in['action'] ?? null)) {
    out(400, ['ok' => false, 'error' => 'Objet {action, …} attendu']);
}
$action = $in['action'];

session_start();

/* Limite de débit des « check » : par session puis par IP (hachée, fenêtre glissante). */
function limite(array &$j): ?int
{
    $now = time();
    $j['checks'] = array_values(array_filter($j['checks'] ?? [], fn($t) => $t > $now - RL_FENETRE));
    if (count($j['checks']) >= RL_SESSION) {
        return RL_FENETRE - ($now - min($j['checks']));
    }
    $ip = hash('sha256', 'aube|' . ($_SERVER['REMOTE_ADDR'] ?? '?'));
    $attente = store_locked(function () use ($ip, $now) {
        [$rl] = store_read('ratelimit');
        $rl = is_array($rl) && !array_is_list($rl) ? $rl : [];
        foreach ($rl as $k => $ts) {
            $rl[$k] = array_values(array_filter(is_array($ts) ? $ts : [], fn($t) => is_int($t) && $t > $now - RL_FENETRE));
            if (!$rl[$k]) {
                unset($rl[$k]);
            }
        }
        $mine = $rl[$ip] ?? [];
        if (count($mine) >= RL_IP) {
            return RL_FENETRE - ($now - min($mine));
        }
        $mine[] = $now;
        $rl[$ip] = $mine;
        store_write_atomic('ratelimit', $rl);
        return null;
    });
    if ($attente !== null) {
        return $attente;
    }
    $j['checks'][] = $now;
    return null;
}

function id_valide(array $in, array $REP): string
{
    $id = $in['id'] ?? null;
    if (!is_string($id) || !isset($REP[$id])) {
        out(404, ['ok' => false, 'error' => 'Énigme inconnue']);
    }
    return $id;
}

try {
    switch ($action) {
        case 'start':
            session_regenerate_id(true);
            $_SESSION['jeu'] = nouveau_jeu();
            out(200, etat($_SESSION['jeu'], $REP));

        case 'reset':
            unset($_SESSION['jeu']);
            out(200, etat(null, $REP));

        case 'check':
            $id = id_valide($in, $REP);
            $reponse = $in['reponse'] ?? null;
            if (!is_string($reponse) || mb_strlen($reponse) > MAX_REPONSE) {
                out(422, ['ok' => false, 'error' => 'Réponse invalide']);
            }
            // Session expirée ou jamais démarrée : on démarre (le chrono part maintenant).
            $j = $_SESSION['jeu'] ?? nouveau_jeu();
            if (($w = limite($j)) !== null) {
                $_SESSION['jeu'] = $j;
                header('Retry-After: ' . max(1, $w));
                out(429, ['ok' => false, 'error' => 'Trop de tentatives : patientez avant de réessayer.', 'attente' => max(1, $w)]);
            }
            $ok = in_array($id, $j['resolus'], true);
            if (!$ok) {
                $v = store_norm_answer($reponse);
                foreach ($REP[$id]['answer'] ?? [] as $a) {
                    if ($v !== '' && hash_equals(store_norm_answer((string)$a), $v)) {
                        $ok = true;
                        break;
                    }
                }
                if ($ok) {
                    $j['resolus'][] = $id;
                    if ($j['termine'] === null && !array_diff($GLOBALS['IDS'], $j['resolus'])) {
                        $j['termine'] = time(); // chrono figé au dernier verrou
                    }
                }
            }
            $_SESSION['jeu'] = $j;
            if (!$ok) {
                out(200, ['ok' => false]);
            }
            out(200, ['ok' => true, 'id' => $id, 'expl' => (string)($REP[$id]['expl'] ?? ''), 'resolus' => $j['resolus'], 'termine' => $j['termine'] !== null]);

        case 'indice':
            $id = id_valide($in, $REP);
            $n = $in['n'] ?? null;
            $hints = $REP[$id]['hints'] ?? [];
            if (!is_int($n) || $n < 1 || $n > count($hints)) {
                out(422, ['ok' => false, 'error' => 'Numéro d\'indice invalide']);
            }
            $j = $_SESSION['jeu'] ?? nouveau_jeu();
            $vus = (int)($j['vus'][$id] ?? 0);
            if ($n > $vus) {
                if (in_array($id, $j['resolus'], true)) {
                    out(409, ['ok' => false, 'error' => 'Verrou déjà ouvert : plus besoin d\'indice']);
                }
                if ($n !== $vus + 1) {
                    out(422, ['ok' => false, 'error' => 'Les indices se débloquent dans l\'ordre']);
                }
                $j['vus'][$id] = $n;
                $j['indices']++;
                $_SESSION['jeu'] = $j;
            }
            out(200, ['ok' => true, 'id' => $id, 'n' => $n, 'texte' => (string)$hints[$n - 1], 'indices' => $j['indices'], 'total' => count($hints)]);

        case 'fin':
            $j = $_SESSION['jeu'] ?? null;
            if ($j === null) {
                out(409, ['ok' => false, 'error' => 'Aucune partie en cours']);
            }
            if ($j['fini']) {
                out(409, ['ok' => false, 'error' => 'Score déjà inscrit pour cette partie']);
            }
            if (array_diff($IDS, $j['resolus'])) {
                out(409, ['ok' => false, 'error' => 'Les six verrous ne sont pas tous ouverts']);
            }
            $pseudo = store_pseudo($in['pseudo'] ?? null);
            if ($pseudo === null) {
                out(422, ['ok' => false, 'error' => 'Pseudo invalide (1-20 caractères : lettres, chiffres, espace . _ -)']);
            }
            $reel = ($j['termine'] ?? time()) - $j['debut'];
            if ($reel < PLANCHER_S) {
                out(422, ['ok' => false, 'error' => 'Temps non crédible (moins de ' . PLANCHER_S . ' s) : score refusé']);
            }
            $secondes = $reel + PENALITE_S * $j['indices'];
            $ms = $secondes * 1000;
            $res = store_locked(function () use ($pseudo, $ms) {
                [$rows] = store_read('scores');
                $rows = store_scores_clean($rows);
                $cle = mb_strtolower($pseudo, 'UTF-8');
                $meilleur = true;
                foreach ($rows as $k => $r) {
                    if (mb_strtolower($r['pseudo'], 'UTF-8') === $cle) {
                        if ($r['time'] <= $ms) {
                            $meilleur = false;      // on garde l'ancien, meilleur
                        } else {
                            unset($rows[$k]);       // remplacé par le nouveau
                        }
                    }
                }
                if ($meilleur) {
                    $rows[] = ['pseudo' => $pseudo, 'time' => $ms, 'date' => (int)round(microtime(true) * 1000)];
                }
                usort($rows, fn($a, $b) => $a['time'] <=> $b['time']);
                $rows = array_slice(array_values($rows), 0, SCORE_MAX_ENTRIES);
                store_write_atomic('scores', $rows);
                $rang = null;
                foreach ($rows as $k => $r) {
                    if (mb_strtolower($r['pseudo'], 'UTF-8') === $cle) {
                        $rang = $k + 1;
                        break;
                    }
                }
                // place que CE temps occupe au tableau (bonus XP top 10), même s'il ne bat pas le record du pseudo
                $position = 1 + count(array_filter($rows, fn($r) => $r['time'] < $ms));
                return ['meilleur' => $meilleur, 'rang' => $rang, 'position' => $position, 'scores' => $rows];
            });
            $j['fini'] = true;
            $_SESSION['jeu'] = $j;
            // Espace joueur : la session aube_jeu est fermée AVANT de lire aube_joueur (une seule
            // session PHP active à la fois). XP calculée ici, jamais envoyée par le client.
            session_write_close();
            $xp = null;
            try {
                $xp = joueur_crediter_jeu($ms, $res['position']);
            } catch (Throwable $e) {
                error_log('verrou.php: crédit XP : ' . $e->getMessage());   // le score, lui, est inscrit
            }
            out(201, ['ok' => true, 'time' => $ms, 'penalite' => PENALITE_S * $j['indices'], 'meilleur' => $res['meilleur'], 'rang' => $res['rang'], 'scores' => array_slice($res['scores'], 0, 10), 'xp' => $xp]);

        default:
            out(400, ['ok' => false, 'error' => 'Action inconnue']);
    }
} catch (Throwable $e) {
    error_log('verrou.php: ' . $e->getMessage());
    out(500, ['ok' => false, 'error' => 'Erreur serveur']);
}
