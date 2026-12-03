<?php
/* Espace joueur : comptes, XP, niveaux. Partagé par api/joueur.php, api/verrou.php
 * (crédit de fin de partie) et cli.php (page=joueurs).
 *
 * Règle d'or : l'XP n'est JAMAIS déclarée par le client. Elle est calculée ici, à partir
 *   - d'une partie d'escape game terminée et mesurée par api/verrou.php (session aube_jeu) ;
 *   - de réponses de quiz corrigées contre data/quiz.json lu côté serveur.
 *
 * Stockage : data/.joueurs.json (point initial = refusé par Apache, comme .reponses.json),
 * une ligne par pseudo, écritures sous store_locked() + tmp/rename, copie horaire dans
 * data/.bak/joueurs/. Mots de passe : password_hash (bcrypt), jamais renvoyés. */

declare(strict_types=1);
require_once __DIR__ . '/store.php';
require_once __DIR__ . '/langue.php';   // ?lang=en : messages API en anglais (api/*.php)

/* ---------- règles (exposées par api/joueur.php → etat) ---------- */
const XP_JEU = 300;             // escape game terminé (6 verrous, temps mesuré serveur)
const XP_JEU_TOP10 = 200;       // bonus : le temps de la partie entre dans le top 10
const XP_QUIZ = 20;             // par bonne réponse… la première fois pour chaque question
const XP_JEU_INTERVALLE = 600;  // anti-farming : une partie créditée par 10 min et par compte
const QUIZ_INTERVALLE = 5;      // secondes minimum entre deux envois de quiz (même compte)

/* Seuils d'XP → niveaux. Ton AUBE : de la nuit au lever du soleil (08h01). */
const JOUEUR_NIVEAUX = [
    [0, 'Nuit'],
    [100, 'Veille'],
    [250, 'Lueur'],
    [500, 'Aurore'],
    [900, 'Aube'],
    [1400, 'Lever'],
];

const JOUEUR_MAX_COMPTES = 1000;
const JOUEUR_MAX_HISTO = 12;
const JOUEUR_SESSION = 'aube_joueur';
const JOUEUR_RL_FENETRE = 60;   // = RL_FENETRE de verrou.php (même fichier .ratelimit.json)
const JOUEUR_RL_IP = 10;        // inscriptions + connexions par minute et par IP
const JOUEUR_RL_PSEUDO = 5;     // échecs de connexion par minute et par pseudo

/* ---------- niveaux ---------- */

function joueur_niveaux(): array
{
    $out = [];
    foreach (JOUEUR_NIVEAUX as $i => [$seuil, $nom]) {
        $out[] = ['n' => $i + 1, 'nom' => $nom, 'seuil' => $seuil];
    }
    return $out;
}

/* Niveau atteint pour $xp + seuil suivant + progression (0..1) dans le palier. */
function joueur_niveau(int $xp): array
{
    $niv = joueur_niveaux();
    $k = 0;
    foreach ($niv as $i => $n) {
        if ($xp >= $n['seuil']) {
            $k = $i;
        }
    }
    $cur = $niv[$k];
    $next = $niv[$k + 1] ?? null;
    $prog = $next === null ? 1.0 : ($xp - $cur['seuil']) / ($next['seuil'] - $cur['seuil']);
    return $cur + ['suivant' => $next, 'progression' => round(max(0.0, min(1.0, $prog)), 4)];
}

/* ---------- pseudo / mdp / e-mail ---------- */

/* 3-30 caractères : lettres (accents compris), chiffres, espace . _ - ; commence par lettre/chiffre. */
function joueur_pseudo($p): ?string
{
    if (!is_string($p)) {
        return null;
    }
    $p = trim(preg_replace('/\s+/u', ' ', $p) ?? '');
    if (!preg_match('/^[\p{L}\p{N}][\p{L}\p{N} ._\-]{2,29}$/u', $p)) {
        return null;
    }
    return $p;
}

function joueur_cle(string $pseudo): string
{
    return mb_strtolower($pseudo, 'UTF-8');
}

/* ≥ 10 caractères ; ≤ 72 octets (au-delà, bcrypt ignorerait silencieusement la fin). */
function joueur_mdp_valide($m): bool
{
    return is_string($m) && mb_strlen($m) >= 10 && strlen($m) <= 72;
}

/* '' si absent ; null si invalide. */
function joueur_email($e): ?string
{
    if ($e === null || $e === '') {
        return '';
    }
    if (!is_string($e) || strlen($e) > 120) {
        return null;
    }
    $e = trim($e);
    if ($e === '') {
        return '';
    }
    return filter_var($e, FILTER_VALIDATE_EMAIL) === false ? null : $e;
}

/* ---------- stockage ---------- */

/* Forme d'une ligne (validation stricte : un fichier abîmé n'est jamais réécrit). */
function joueur_ligne_valide($r): bool
{
    if (!is_array($r)) {
        return false;
    }
    foreach (['pseudo', 'hash', 'email'] as $k) {
        if (!is_string($r[$k] ?? null)) {
            return false;
        }
    }
    foreach (['cree', 'xp', 'parties', 'meilleur_jeu', 'quiz_parties', 'quiz_bonnes', 'quiz_total', 'dernier_jeu_xp', 'dernier_quiz'] as $k) {
        if (!is_int($r[$k] ?? null) || $r[$k] < 0) {
            return false;
        }
    }
    if (!is_array($r['acquises'] ?? null) || !array_is_list($r['acquises']) || !is_array($r['historique'] ?? null) || !array_is_list($r['historique'])) {
        return false;
    }
    foreach ($r['acquises'] as $a) {
        if (!is_string($a)) {
            return false;
        }
    }
    foreach ($r['historique'] as $h) {
        if (!is_array($h) || !is_int($h['t'] ?? null) || !is_string($h['type'] ?? null) || !is_int($h['xp'] ?? null) || !is_string($h['detail'] ?? null)) {
            return false;
        }
    }
    return true;
}

/* Liste des comptes. Fichier absent → []. Fichier présent mais abîmé → exception (pas d'écrasement). */
function joueur_lire(): array
{
    [$d] = store_read('joueurs');
    if ($d === null) {
        if (is_file(store_path('joueurs')) && filesize(store_path('joueurs')) > 0) {
            throw new RuntimeException('data/.joueurs.json illisible');
        }
        return [];
    }
    if (!is_array($d) || !array_is_list($d)) {
        throw new RuntimeException('data/.joueurs.json : liste attendue');
    }
    foreach ($d as $i => $r) {
        if (!joueur_ligne_valide($r)) {
            throw new RuntimeException("data/.joueurs.json : ligne $i invalide");
        }
    }
    return $d;
}

function joueur_index(array $rows, string $pseudo): ?int
{
    $cle = joueur_cle($pseudo);
    foreach ($rows as $i => $r) {
        if (joueur_cle($r['pseudo']) === $cle) {
            return $i;
        }
    }
    return null;
}

function joueur_nouveau(string $pseudo, string $mdp, string $email): array
{
    return [
        'pseudo' => $pseudo,
        'hash' => password_hash($mdp, PASSWORD_DEFAULT),
        'email' => $email,
        'cree' => time(),
        'xp' => 0,
        'parties' => 0,
        'meilleur_jeu' => 0,      // ms, 0 = aucune partie
        'quiz_parties' => 0,
        'quiz_bonnes' => 0,       // meilleur quiz : bonnes réponses…
        'quiz_total' => 0,        // … sur ce nombre de questions
        'acquises' => [],         // empreintes des questions déjà réussies (XP une fois)
        'dernier_jeu_xp' => 0,
        'dernier_quiz' => 0,
        'historique' => [],
    ];
}

function joueur_histo(array &$r, string $type, int $xp, string $detail): void
{
    array_unshift($r['historique'], ['t' => time(), 'type' => $type, 'xp' => $xp, 'detail' => $detail]);
    $r['historique'] = array_slice($r['historique'], 0, JOUEUR_MAX_HISTO);
}

/* Modifie le compte $pseudo sous le verrou global. $fn(array &$ligne, array $rows) → résultat.
 * Renvoie [résultat, ligne à jour, rows] ou null si le compte n'existe plus. */
function joueur_modifier(string $pseudo, callable $fn): ?array
{
    return store_locked(function () use ($pseudo, $fn) {
        $rows = joueur_lire();
        $i = joueur_index($rows, $pseudo);
        if ($i === null) {
            return null;
        }
        $res = $fn($rows[$i], $rows);
        store_backup_horaire('joueurs');
        store_write_atomic('joueurs', $rows);
        return [$res, $rows[$i], $rows];
    });
}

/* Position au classement XP (1 = premier) ; ex æquo : même rang. */
function joueur_classement(array $rows, array $ligne): array
{
    $devant = 0;
    foreach ($rows as $r) {
        if ($r['xp'] > $ligne['xp']) {
            $devant++;
        }
    }
    return ['position' => $devant + 1, 'sur' => count($rows)];
}

/* Vue publique d'un compte pour son propriétaire (jamais le hash). */
function joueur_vue(array $r, array $rows, int $nbQuestions): array
{
    return [
        'pseudo' => $r['pseudo'],
        'email' => $r['email'],
        'cree' => $r['cree'],
        'xp' => $r['xp'],
        'niveau' => joueur_niveau($r['xp']),
        'classement' => joueur_classement($rows, $r),
        'stats' => [
            'parties' => $r['parties'],
            'meilleur_jeu' => $r['meilleur_jeu'] ?: null,
            'quiz_parties' => $r['quiz_parties'],
            'quiz_bonnes' => $r['quiz_total'] ? $r['quiz_bonnes'] : null,
            'quiz_total' => $r['quiz_total'] ?: null,
            'questions_acquises' => count($r['acquises']),
            'questions_total' => $nbQuestions,
        ],
        'historique' => $r['historique'],
    ];
}

/* ---------- quiz ---------- */

/* Questions du quiz lues CÔTÉ SERVEUR (data/quiz.json). */
function joueur_quiz_questions(): array
{
    [$q] = store_read('quiz');
    $qs = is_array($q) ? ($q['questions'] ?? null) : null;
    if (!is_array($qs) || !$qs) {
        return [];
    }
    $out = [];
    foreach ($qs as $x) {
        if (!is_array($x) || !is_string($x['q'] ?? null) || !is_int($x['a'] ?? null)) {
            return [];
        }
        $out[] = ['id' => substr(sha1($x['q']), 0, 12), 'a' => $x['a']];
    }
    return $out;
}

/* ---------- session ---------- */

function joueur_https(): bool
{
    return ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}

/* Même dureté que verrou.php : dossier dédié, strict mode, cookie HttpOnly + Secure + SameSite=Strict
 * limité au dossier api/. À appeler AVANT session_start, sans session active. */
function joueur_session_config(): void
{
    $sessDir = sys_get_temp_dir() . '/aube-sessions';
    if (!is_dir($sessDir)) {
        @mkdir($sessDir, 0700, true);
    }
    ini_set('session.save_path', $sessDir);
    ini_set('session.gc_maxlifetime', '86400');
    ini_set('session.gc_probability', '1');
    ini_set('session.gc_divisor', '200');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.use_trans_sid', '0');
    session_name(JOUEUR_SESSION);
    session_set_cookie_params([
        'lifetime' => 86400,
        'path' => rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/api/joueur.php')), '/') . '/',
        'secure' => joueur_https(),
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
}

/* Pseudo connecté, lu SANS rien écrire, depuis un script qui a éventuellement déjà utilisé une
 * autre session (verrou.php : aube_jeu, qui DOIT être fermée avant l'appel). */
function joueur_pseudo_connecte(): ?string
{
    $sid = $_COOKIE[JOUEUR_SESSION] ?? null;
    if (!is_string($sid) || !preg_match('/^[A-Za-z0-9,-]{22,256}$/', $sid)) {
        return null;
    }
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_write_close();
    }
    joueur_session_config();
    session_id($sid);   // sinon PHP réutiliserait l'id de la session précédente (aube_jeu)
    $_SESSION = [];
    if (!@session_start(['read_and_close' => true])) {
        return null;
    }
    $p = $_SESSION['joueur'] ?? null;
    return is_string($p) ? $p : null;
}

/* ---------- crédit d'XP (appelé par api/verrou.php, action « fin ») ---------- */

/* $ms = temps officiel (serveur) ; $position = place que ce temps occupe au tableau.
 * Renvoie null si personne n'est connecté, sinon le résumé du crédit. */
function joueur_crediter_jeu(int $ms, int $position): ?array
{
    $pseudo = joueur_pseudo_connecte();
    if ($pseudo === null) {
        return null;
    }
    $r = joueur_modifier($pseudo, function (array &$l) use ($ms, $position) {
        $l['parties']++;
        if ($l['meilleur_jeu'] === 0 || $ms < $l['meilleur_jeu']) {
            $l['meilleur_jeu'] = $ms;
        }
        $now = time();
        $s = intdiv($ms, 1000);
        $temps = sprintf('%d:%02d', intdiv($s, 60), $s % 60);
        if ($l['dernier_jeu_xp'] > $now - XP_JEU_INTERVALLE) {
            joueur_histo($l, 'jeu', 0, "Escape game en $temps (XP déjà créditée il y a moins de 10 min)");
            return ['gagne' => 0, 'bonus' => 0];
        }
        $bonus = $position <= 10 ? XP_JEU_TOP10 : 0;
        $l['xp'] += XP_JEU + $bonus;
        $l['dernier_jeu_xp'] = $now;
        joueur_histo($l, 'jeu', XP_JEU + $bonus, "Escape game en $temps" . ($bonus ? " · top 10 ($position" . ($position === 1 ? 're' : 'e') . ')' : ''));
        return ['gagne' => XP_JEU + $bonus, 'bonus' => $bonus];
    });
    if ($r === null) {
        return null;
    }
    [$res, $l] = $r;
    return $res + ['total' => $l['xp'], 'niveau' => joueur_niveau($l['xp'])['nom']];
}
