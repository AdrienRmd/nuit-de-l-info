<?php
/* Espace joueur : compte, XP et niveaux vérifiés CÔTÉ SERVEUR.
 *
 *   GET                                         → état : {connecte, joueur?, niveaux, regles}
 *   POST {"action":"inscription","pseudo","mdp","email"?} → crée le compte et connecte (201)
 *   POST {"action":"connexion","pseudo","mdp"}  → connecte (échec générique, limité)
 *   POST {"action":"deconnexion"}               → ferme la session
 *   POST {"action":"quiz","reponses":[i|null,…]} → corrige contre data/quiz.json, crédite l'XP (null = hors parcours)
 *   POST {"action":"suppression","mdp"}         → supprime le compte (droit à l'effacement)
 *
 * Aucune XP n'est jamais déclarée par le client : quiz corrigé ici, escape game crédité par
 * api/verrou.php (action « fin », temps mesuré par le serveur) via lib/joueur.php.
 * Garde-fous (comme verrou.php) : session dédiée aube_joueur HttpOnly + Secure + SameSite=Strict,
 * strict mode, id régénéré à la connexion ; same-origin strict ; JSON seulement ; corps ≤ 1 Kio ;
 * réponses no-store ; 10 connexions/inscriptions par minute et par IP, 5 échecs par minute et
 * par pseudo (data/.ratelimit.json, haché) ; message d'échec unique (pas d'énumération par la
 * connexion) ; temps de réponse égalisé (password_verify même si le compte n'existe pas). */

declare(strict_types=1);
require __DIR__ . '/../lib/joueur.php';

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

const ECHEC_CONNEXION = 'Pseudo ou mot de passe incorrect.';
// bcrypt d'un secret aléatoire jeté : vérifié quand le pseudo n'existe pas (temps égalisé)
const HASH_FACTICE = '$2y$10$g9lKxVm/yxaqXuOvGDTwP..6sk7yja85jrpKEGICBKLjfiItjpNNi';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'HEAD') {
    exit;
}
if ($method !== 'GET' && $method !== 'POST') {
    header('Allow: GET, HEAD, POST');
    out(405, ['ok' => false, 'error' => 'Méthode non autorisée']);
}

joueur_session_config();

function regles(): array
{
    return [
        'niveaux' => joueur_niveaux(),
        'regles' => ['jeu' => XP_JEU, 'top10' => XP_JEU_TOP10, 'quiz' => XP_QUIZ, 'jeu_intervalle' => XP_JEU_INTERVALLE],
    ];
}

/* État complet pour le pseudo $pseudo (null = déconnecté). */
function etat(?string $pseudo): array
{
    $base = ['ok' => true, 'connecte' => false] + regles();
    if ($pseudo === null) {
        return $base;
    }
    $rows = joueur_lire();
    $i = joueur_index($rows, $pseudo);
    if ($i === null) {
        return $base;   // compte supprimé entre-temps
    }
    return ['ok' => true, 'connecte' => true, 'joueur' => joueur_vue($rows[$i], $rows, count(joueur_quiz_questions()))] + regles();
}

/* Fenêtre glissante dans data/.ratelimit.json (même format que verrou.php). $compter = false :
 * vérifie seulement. Renvoie l'attente en secondes si la limite est atteinte, sinon null. */
function limite(string $cle, int $max, bool $compter = true): ?int
{
    $now = time();
    return store_locked(function () use ($cle, $max, $now, $compter) {
        [$rl] = store_read('ratelimit');
        $rl = is_array($rl) && !array_is_list($rl) ? $rl : [];
        foreach ($rl as $k => $ts) {
            $rl[$k] = array_values(array_filter(is_array($ts) ? $ts : [], fn($t) => is_int($t) && $t > $now - JOUEUR_RL_FENETRE));
            if (!$rl[$k]) {
                unset($rl[$k]);
            }
        }
        $mine = $rl[$cle] ?? [];
        if (count($mine) >= $max) {
            return JOUEUR_RL_FENETRE - ($now - min($mine));
        }
        if ($compter) {
            $mine[] = $now;
            $rl[$cle] = $mine;
            store_write_atomic('ratelimit', $rl);
        }
        return null;
    });
}

function trop(int $attente): void
{
    header('Retry-After: ' . max(1, $attente));
    out(429, ['ok' => false, 'error' => 'Trop de tentatives. Réessayez dans ' . max(1, $attente) . ' s.', 'attente' => max(1, $attente)]);
}

try {
    /* ---------- GET : état (sans créer de session) ---------- */
    if ($method === 'GET') {
        $pseudo = null;
        if (isset($_COOKIE[JOUEUR_SESSION])) {
            session_start(['read_and_close' => true]);
            $pseudo = is_string($_SESSION['joueur'] ?? null) ? $_SESSION['joueur'] : null;
        }
        out(200, etat($pseudo));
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
    $ip = hash('sha256', 'aube|' . ($_SERVER['REMOTE_ADDR'] ?? '?'));

    session_start();
    $moi = is_string($_SESSION['joueur'] ?? null) ? $_SESSION['joueur'] : null;

    switch ($action) {
        case 'inscription':
            if (($w = limite('jx|' . $ip, JOUEUR_RL_IP)) !== null) {
                trop($w);
            }
            $pseudo = joueur_pseudo($in['pseudo'] ?? null);
            if ($pseudo === null) {
                out(422, ['ok' => false, 'champ' => 'pseudo', 'error' => 'Pseudo : 3 à 30 caractères (lettres, chiffres, espace . _ -), en commençant par une lettre ou un chiffre.']);
            }
            if (!joueur_mdp_valide($in['mdp'] ?? null)) {
                out(422, ['ok' => false, 'champ' => 'mdp', 'error' => 'Mot de passe : 10 caractères au moins (72 octets au plus).']);
            }
            $email = joueur_email($in['email'] ?? null);
            if ($email === null) {
                out(422, ['ok' => false, 'champ' => 'email', 'error' => 'Adresse e-mail invalide (ou laissez le champ vide).']);
            }
            $ligne = joueur_nouveau($pseudo, $in['mdp'], $email);   // hachage hors verrou (≈ 50 ms)
            joueur_histo($ligne, 'compte', 0, 'Compte créé');
            $res = store_locked(function () use ($ligne, $pseudo) {
                $rows = joueur_lire();
                if (joueur_index($rows, $pseudo) !== null) {
                    return 'pris';
                }
                if (count($rows) >= JOUEUR_MAX_COMPTES) {
                    return 'plein';
                }
                $rows[] = $ligne;
                store_backup_horaire('joueurs');
                store_write_atomic('joueurs', $rows);
                return 'ok';
            });
            if ($res === 'pris') {
                out(409, ['ok' => false, 'champ' => 'pseudo', 'error' => 'Ce pseudo est déjà pris.']);
            }
            if ($res === 'plein') {
                out(503, ['ok' => false, 'error' => 'Inscriptions complètes pour cette nuit.']);
            }
            session_regenerate_id(true);
            $_SESSION = ['joueur' => $pseudo, 'depuis' => time()];
            out(201, etat($pseudo));

        case 'connexion':
            if (($w = limite('jx|' . $ip, JOUEUR_RL_IP)) !== null) {
                trop($w);
            }
            $pseudo = is_string($in['pseudo'] ?? null) ? trim($in['pseudo']) : '';
            $mdp = is_string($in['mdp'] ?? null) ? $in['mdp'] : '';
            if ($pseudo === '' || $mdp === '' || mb_strlen($pseudo) > 60 || strlen($mdp) > 200) {
                out(401, ['ok' => false, 'error' => ECHEC_CONNEXION]);
            }
            $cleP = 'jp|' . hash('sha256', 'aube|' . joueur_cle($pseudo));
            if (($w = limite($cleP, JOUEUR_RL_PSEUDO, false)) !== null) {
                trop($w);
            }
            $rows = joueur_lire();
            $i = joueur_index($rows, $pseudo);
            // hash factice : même coût de calcul que le compte existe ou non
            $hash = $i === null ? HASH_FACTICE : $rows[$i]['hash'];
            if (!password_verify($mdp, $hash) || $i === null) {
                limite($cleP, PHP_INT_MAX);   // compte l'échec pour ce pseudo
                out(401, ['ok' => false, 'error' => ECHEC_CONNEXION]);
            }
            $vrai = $rows[$i]['pseudo'];
            if (password_needs_rehash($hash, PASSWORD_DEFAULT)) {
                $neuf = password_hash($mdp, PASSWORD_DEFAULT);
                joueur_modifier($vrai, function (array &$l) use ($neuf) { $l['hash'] = $neuf; });
            }
            session_regenerate_id(true);
            $_SESSION = ['joueur' => $vrai, 'depuis' => time()];
            out(200, etat($vrai));

        case 'deconnexion':
            $_SESSION = [];
            session_destroy();
            $p = session_get_cookie_params();
            setcookie(JOUEUR_SESSION, '', ['expires' => time() - 3600, 'path' => $p['path'], 'secure' => $p['secure'], 'httponly' => true, 'samesite' => 'Strict']);
            out(200, ['ok' => true, 'connecte' => false] + regles());

        case 'quiz':
            if ($moi === null) {
                out(401, ['ok' => false, 'error' => 'Connectez-vous pour gagner de l\'XP.']);
            }
            $qs = joueur_quiz_questions();
            if (!$qs) {
                out(503, ['ok' => false, 'error' => 'Quiz indisponible côté serveur.']);
            }
            $rep = $in['reponses'] ?? null;
            if (!is_array($rep) || !array_is_list($rep) || count($rep) !== count($qs)) {
                out(409, ['ok' => false, 'error' => 'Les questions ont changé entre-temps : rechargez le quiz.']);
            }
            // null = question hors du parcours joué (quiz par catégorie) : ni bonne ni mauvaise
            $jouees = 0;
            foreach ($rep as $x) {
                if ($x === null) {
                    continue;
                }
                if (!is_int($x) || $x < 0 || $x > 20) {
                    out(422, ['ok' => false, 'error' => 'Réponses invalides.']);
                }
                $jouees++;
            }
            if ($jouees === 0) {
                out(422, ['ok' => false, 'error' => 'Réponses invalides.']);
            }
            $r = joueur_modifier($moi, function (array &$l) use ($qs, $rep, $jouees) {
                if ($l['dernier_quiz'] > time() - QUIZ_INTERVALLE) {
                    return 'vite';
                }
                $bonnes = 0;
                $nouvelles = 0;
                foreach ($qs as $k => $q) {
                    if ($rep[$k] === $q['a']) {
                        $bonnes++;
                        if (!in_array($q['id'], $l['acquises'], true)) {
                            $l['acquises'][] = $q['id'];
                            $nouvelles++;
                        }
                    }
                }
                $total = $jouees;
                $l['acquises'] = array_slice($l['acquises'], -200);
                $l['quiz_parties']++;
                $l['dernier_quiz'] = time();
                // meilleur quiz : au meilleur ratio (à ratio égal, le plus long) — parcours complet seulement
                if ($jouees === count($qs) && ($l['quiz_total'] === 0 || $bonnes * $l['quiz_total'] > $l['quiz_bonnes'] * $total
                    || ($bonnes * $l['quiz_total'] === $l['quiz_bonnes'] * $total && $total > $l['quiz_total']))) {
                    $l['quiz_bonnes'] = $bonnes;
                    $l['quiz_total'] = $total;
                }
                $xp = $nouvelles * XP_QUIZ;
                $l['xp'] += $xp;
                joueur_histo($l, 'quiz', $xp, "Quiz : $bonnes/$total" . ($nouvelles ? '' : ($bonnes ? ' (questions déjà acquises)' : '')));
                return ['bonnes' => $bonnes, 'total' => $total, 'gagne' => $xp, 'nouvelles' => $nouvelles];
            });
            if ($r === null) {
                out(401, ['ok' => false, 'error' => 'Session expirée : reconnectez-vous.']);
            }
            if ($r[0] === 'vite') {
                header('Retry-After: ' . QUIZ_INTERVALLE);
                out(429, ['ok' => false, 'error' => 'Un instant : quiz envoyé il y a moins de ' . QUIZ_INTERVALLE . ' s.']);
            }
            [$res, $l, $rows] = $r;
            out(200, ['ok' => true, 'quiz' => $res] + etat($moi));

        case 'suppression':
            if ($moi === null) {
                out(401, ['ok' => false, 'error' => 'Session expirée : reconnectez-vous.']);
            }
            if (($w = limite('jx|' . $ip, JOUEUR_RL_IP)) !== null) {
                trop($w);
            }
            $mdp = is_string($in['mdp'] ?? null) ? $in['mdp'] : '';
            $res = store_locked(function () use ($moi, $mdp) {
                $rows = joueur_lire();
                $i = joueur_index($rows, $moi);
                if ($i === null) {
                    return 'absent';
                }
                if (!password_verify($mdp, $rows[$i]['hash'])) {
                    return 'mdp';
                }
                array_splice($rows, $i, 1);
                store_backup_horaire('joueurs');
                store_write_atomic('joueurs', $rows);
                return 'ok';
            });
            if ($res === 'mdp') {
                out(403, ['ok' => false, 'champ' => 'mdp', 'error' => 'Mot de passe incorrect.']);
            }
            $_SESSION = [];
            session_destroy();
            $p = session_get_cookie_params();
            setcookie(JOUEUR_SESSION, '', ['expires' => time() - 3600, 'path' => $p['path'], 'secure' => $p['secure'], 'httponly' => true, 'samesite' => 'Strict']);
            out(200, ['ok' => true, 'connecte' => false, 'supprime' => true] + regles());

        default:
            out(400, ['ok' => false, 'error' => 'Action inconnue']);
    }
} catch (Throwable $e) {
    error_log('joueur.php: ' . $e->getMessage());
    out(500, ['ok' => false, 'error' => 'Erreur serveur']);
}
