<?php
/* AUBE — version terminal (défi « curl-moi ça »).
 * Servi à la place des pages HTML quand le client est curl / Wget / HTTPie
 * (ou n'accepte pas text/html) : voir .htaccess. Mêmes données que le site : data/*.json.
 *   curl -s https://aremond.ovh/ndi2026/
 *   curl -s https://aremond.ovh/ndi2026/quiz         (chemins propres : .htaccess)
 *   curl -s -d reponse=b https://aremond.ovh/ndi2026/quiz/2   (POST : réponse comptée)
 * Couleurs ANSI (palette Tokyo Night de la charte) ; ?couleur=0 pour du texte brut.
 * 80 colonnes, UTF-8, cadres en caractères de dessin de boîtes. */

declare(strict_types=1);
require __DIR__ . '/lib/joueur.php';   // inclut lib/store.php

header('Content-Type: text/plain; charset=utf-8');
header('Vary: User-Agent, Accept');
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');

const W = 80;          // largeur totale
const IN = W - 4;      // largeur utile dans un cadre « │ … │ »
const DEBUT = '2026-12-03T16:39:00+01:00';
const FIN = '2026-12-04T08:01:00+01:00';

/* ---------- texte : nettoyage, largeur d'affichage, retour à la ligne ---------- */

function clean($s): string
{
    $s = (string)$s;
    if (class_exists('Normalizer')) {
        $s = Normalizer::normalize($s, Normalizer::FORM_C) ?: $s;
    }
    $s = str_replace(["\r\n", "\r", "\t"], ["\n", "\n", '    '], $s);
    $s = preg_replace('/\x1B\[[0-9;]*m/', '', $s) ?? $s;   // nos propres couleurs ne passent pas le retour à la ligne
    // Pas de séquences d'échappement terminal venues des données (ESC, C0, C1).
    return preg_replace('/[\x00-\x09\x0B-\x1F\x7F\x{80}-\x{9F}]/u', '', $s) ?? '';
}

/* Contenu HTML des énigmes → texte. */
function html2txt(string $html): string
{
    $html = preg_replace('#<br\s*/?>#i', "\n", $html);
    $html = preg_replace('#</(div|p|li|h\d)>#i', "\n", $html);
    $txt = html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    return str_replace("\u{A0}", ' ', $txt);
}

/* Largeur affichée : émojis = 2 colonnes, diacritiques combinants / ZWJ / sélecteurs = 0. */
function tw(string $s): int
{
    $s = preg_replace('/\x1B\[[0-9;]*m/', '', $s) ?? $s;   // séquences ANSI : 0 colonne
    $s = preg_replace('/\x{200D}[\x{1F000}-\x{1FAFF}\x{2600}-\x{27BF}]/u', '', $s) ?? $s; // séquences ZWJ
    $s = preg_replace('/[\p{Mn}\p{Me}\x{200B}-\x{200F}\x{FE00}-\x{FE0F}\x{E0020}-\x{E007F}]/u', '', $s) ?? $s;
    return mb_strwidth($s, 'UTF-8');
}

function pad(string $s, int $w): string
{
    return $s . str_repeat(' ', max(0, $w - tw($s)));
}

/* Coupe un mot trop long pour la largeur. */
function hardcut(string $word, int $w): array
{
    $out = [];
    $cur = '';
    foreach (preg_split('//u', $word, -1, PREG_SPLIT_NO_EMPTY) as $ch) {
        if (tw($cur . $ch) > $w) {
            $out[] = $cur;
            $cur = '';
        }
        $cur .= $ch;
    }
    if ($cur !== '') {
        $out[] = $cur;
    }
    return $out;
}

/* Retour à la ligne par mots, en conservant l'indentation de chaque ligne source. */
function wrap(string $text, int $w, string $prefix = ''): array
{
    $lines = [];
    foreach (explode("\n", clean($text)) as $para) {
        preg_match('/^ */', $para, $m);
        $indent = $prefix . $m[0];
        $avail = max(10, $w - tw($indent));
        $words = preg_split('/ +/', trim($para), -1, PREG_SPLIT_NO_EMPTY);
        if (!$words) {
            $lines[] = '';
            continue;
        }
        $cur = '';
        foreach ($words as $word) {
            foreach (tw($word) > $avail ? hardcut($word, $avail) : [$word] as $piece) {
                if ($cur === '') {
                    $cur = $piece;
                } elseif (tw($cur . ' ' . $piece) <= $avail) {
                    $cur .= ' ' . $piece;
                } else {
                    $lines[] = $indent . $cur;
                    $cur = $piece;
                }
            }
        }
        $lines[] = $indent . $cur;
    }
    return $lines;
}

/* ---------- couleurs ANSI (palette charte : vitrine/src/styles/variables.css) ---------- */

$GLOBALS['COULEUR'] = !in_array((string)($_GET['couleur'] ?? ''), ['0', 'non', 'off'], true);
const PAL = [
    'accent' => '42;195;222',   // --accent  #2ac3de
    'violet' => '187;154;247',  // --accent2 #bb9af7
    'ok'     => '158;206;106',  // --ok      #9ece6a
    'or'     => '224;175;104',  // --warn    #e0af68
    'ko'     => '247;118;142',  // --ko      #f7768e
    'muted'  => '138;148;171',  // --muted   #8a94ab
];

function c(string $nom, string $s, bool $gras = false): string
{
    if (!$GLOBALS['COULEUR'] || $s === '') {
        return $s;
    }
    return "\033[" . ($gras ? '1;' : '') . '38;2;' . PAL[$nom] . 'm' . $s . "\033[0m";
}

/* Tableau ASCII à cadres fins. $cols = [[titre, largeur, 'g'|'d'], …] ; $rows = lignes de cellules
 * (texte brut, éventuellement colorées après coup via $teinte(cellule, iLigne, iCol)). */
function table(array $cols, array $rows, ?callable $teinte = null): array
{
    $ligne = function (string $g, string $m, string $d) use ($cols): string {
        return $g . implode($m, array_map(fn($c) => str_repeat('─', $c[1] + 2), $cols)) . $d;
    };
    $cell = function (string $t, array $c): string {
        $t = clean($t);
        if (tw($t) > $c[1]) {
            $t = hardcut($t, $c[1] - 1)[0] . '…';
        }
        $padN = max(0, $c[1] - tw($t));
        return ($c[2] ?? 'g') === 'd' ? str_repeat(' ', $padN) . $t : $t . str_repeat(' ', $padN);
    };
    $out = [c('muted', $ligne('┌', '┬', '┐'))];
    $out[] = c('muted', '│') . implode(c('muted', '│'), array_map(fn($c) => ' ' . c('accent', $cell($c[0], $c), true) . ' ', $cols)) . c('muted', '│');
    $out[] = c('muted', $ligne('├', '┼', '┤'));
    foreach ($rows as $i => $r) {
        $cells = [];
        foreach ($cols as $j => $col) {
            $t = $cell((string)($r[$j] ?? ''), $col);
            $cells[] = ' ' . ($teinte ? $teinte($t, $i, $j) : $t) . ' ';
        }
        $out[] = c('muted', '│') . implode(c('muted', '│'), $cells) . c('muted', '│');
    }
    $out[] = c('muted', $ligne('└', '┴', '┘'));
    return $out;
}

function barre(int $n, int $total, int $w): string
{
    $plein = $total > 0 ? (int)round($w * $n / $total) : 0;
    return str_repeat('█', $plein) . str_repeat('░', $w - $plein);
}

/* ---------- mise en page ---------- */

function box(string $title, array $lines, string $style = 'round'): string
{
    [$tl, $tr, $bl, $br, $h, $v] = $style === 'double'
        ? ['╔', '╗', '╚', '╝', '═', '║']
        : ['╭', '╮', '╰', '╯', '─', '│'];
    $title = $title === '' ? '' : ' ' . clean($title) . ' ';
    if (tw($title) > W - 6) {
        $title = ' ' . hardcut(trim($title), W - 9)[0] . '… ';
    }
    $out = c('muted', $tl . $h) . c('accent', $title, true) . c('muted', str_repeat($h, W - 3 - tw($title)) . $tr) . "\n";
    foreach ($lines as $l) {
        foreach (tw($l) > IN ? wrap($l, IN) : [$l] as $part) {
            $out .= c('muted', $v) . ' ' . pad($part, IN) . ' ' . c('muted', $v) . "\n";
        }
    }
    return $out . c('muted', $bl . str_repeat($h, W - 2) . $br) . "\n";
}

function heading(string $t): string
{
    $t = clean($t);
    return "\n" . c('violet', $t, true) . "\n" . c('violet', str_repeat('━', min(W, tw($t)))) . "\n";
}

function para(string $t, string $prefix = ''): string
{
    return implode("\n", wrap($t, W, $prefix)) . "\n";
}

function ms_fmt(int $ms): string
{
    $s = intdiv($ms, 1000);
    $h = intdiv($s, 3600);
    $m = intdiv($s % 3600, 60);
    return $h > 0 ? sprintf('%dh %02d:%02d', $h, $m, $s % 60) : sprintf('%02d:%02d', $m, $s % 60);
}

function vide($s): bool
{
    return trim((string)$s) === '';
}

/* ---------- contexte ---------- */

$https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
$host = preg_replace('/[^A-Za-z0-9.:\-\[\]]/', '', $_SERVER['HTTP_HOST'] ?? 'aremond.ovh');
$base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/cli.php')), '/');
$url = ($https ? 'https' : 'http') . '://' . $host . $base . '/';

$pages = [
    'accueil'  => 'Sommaire',
    'quiz'     => 'Le quiz : web, cybersécurité, numérique responsable',
    'jeu'      => "L'escape game : les 6 verrous",
    'equipe'   => "L'équipe, la cause et le journal de nuit",
    'defis'    => 'Les défis relevés',
    'produits' => 'La boutique (fiches produits)',
    'joueurs'  => "L'espace joueur : comptes, XP et niveaux",
    'traversee' => 'Mode traversée : le réseau tombe, le site tient',
    'jury'     => 'Espace jury : chaque défi en 30 secondes',
];
$page = (string)($_GET['page'] ?? 'accueil');
// Alias = noms des pages HTML (la réécriture de .htaccess passe page=quiz|jeu|boutique|a-propos|…|jury|traversee).
$page = ['' => 'accueil', 'index' => 'accueil', 'boutique' => 'produits', 'a-propos' => 'equipe', 'espace' => 'joueurs', 'connexion' => 'joueurs'][$page] ?? $page;
if (!isset($pages[$page])) {
    http_response_code(404);
}

/* Chemins propres (.htaccess : /ndi2026/quiz, /ndi2026/quiz/2, /ndi2026/boutique…). */
const CHEMINS = ['quiz' => 'quiz', 'jeu' => 'jeu', 'equipe' => 'equipe', 'defis' => 'defis', 'produits' => 'boutique',
    'joueurs' => 'joueurs', 'traversee' => 'traversee', 'jury' => 'jury'];

function load(string $name)
{
    [$d] = store_read($name);
    return $d;
}

function cmd(string $url, string $q = ''): string
{
    // Guillemets : « ? » est un motif de zsh, « & » lance une tâche de fond.
    return '$ curl -s ' . ($q === '' ? $url : "'" . $url . '?' . $q . "'");
}

/* ---------- quiz au terminal : compteur public data/terminal.json ----------
 * Public (lu aussi par la page web quiz.html) : aucun identifiant, que des totaux.
 * Anti-rejeu dans data/.terminal-rl.json (fichier caché, refusé par .htaccess) :
 * empreinte d'IP salée → 1re réponse par question retenue, 1 POST / 2 s. flock dédié. */
const TERM_FICHIER = __DIR__ . '/data/terminal.json';
const TERM_RL = __DIR__ . '/data/.terminal-rl.json';
const TERM_LOCK = __DIR__ . '/data/.terminal.lock';

function term_json(string $path): array
{
    $d = json_decode((string)@file_get_contents($path), true);
    return is_array($d) ? $d : [];
}

function term_normaliser(array $d, int $n): array
{
    $qs = [];
    for ($i = 0; $i < $n; $i++) {
        $x = is_array($d['questions'][$i] ?? null) ? $d['questions'][$i] : [];
        $qs[] = ['reponses' => max(0, (int)($x['reponses'] ?? 0)), 'bonnes' => max(0, (int)($x['bonnes'] ?? 0))];
    }
    $dern = array_values(array_filter(is_array($d['dernieres'] ?? null) ? $d['dernieres'] : [], 'is_array'));
    return [
        'maj' => (string)($d['maj'] ?? ''),
        'total' => array_sum(array_column($qs, 'reponses')),
        'bonnes' => array_sum(array_column($qs, 'bonnes')),
        'questions' => $qs,
        'dernieres' => array_slice($dern, 0, 8),
    ];
}

function term_lire(int $n): array
{
    return term_normaliser(term_json(TERM_FICHIER), $n);
}

function term_ecrire(string $path, array $data): void
{
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR) . "\n";
    $tmp = dirname($path) . '/.tmp-term-' . bin2hex(random_bytes(4));
    if (file_put_contents($tmp, $json) !== strlen($json) || !@chmod($tmp, 0644) || !rename($tmp, $path)) {
        @unlink($tmp);
        throw new RuntimeException('écriture ' . basename($path));
    }
}

/* Renvoie ['statut' => compte|deja|trop_vite, 'etat' => …, 'premiere' => [choix, juste]]. */
function term_repondre(int $qi, int $choix, bool $juste, int $n): array
{
    $lock = fopen(TERM_LOCK, 'c');
    if ($lock === false || !flock($lock, LOCK_EX)) {
        throw new RuntimeException('verrou');
    }
    try {
        $now = time();
        $cle = substr(hash('sha256', 'aube-curl|' . ($_SERVER['REMOTE_ADDR'] ?? '?')), 0, 16);
        $rl = array_filter(term_json(TERM_RL), fn($v) => is_array($v) && ($v['t'] ?? 0) > $now - 86400);
        if (count($rl) > 5000) {
            uasort($rl, fn($a, $b) => $b['t'] <=> $a['t']);
            $rl = array_slice($rl, 0, 5000, true);
        }
        $moi = $rl[$cle] ?? ['t' => 0, 'q' => []];
        $etat = term_lire($n);
        if (isset($moi['q'][(string)$qi])) {
            return ['statut' => 'deja', 'etat' => $etat, 'premiere' => $moi['q'][(string)$qi]];
        }
        if ($now - (int)$moi['t'] < 2) {
            return ['statut' => 'trop_vite', 'etat' => $etat];
        }
        $etat['questions'][$qi]['reponses']++;
        $etat['questions'][$qi]['bonnes'] += $juste ? 1 : 0;
        array_unshift($etat['dernieres'], ['q' => $qi + 1, 'rep' => chr(65 + $choix), 'ok' => $juste, 'h' => date('c', $now)]);
        $etat['maj'] = date('c', $now);
        $etat = term_normaliser($etat, $n);
        term_ecrire(TERM_FICHIER, $etat);
        $moi['t'] = $now;
        $moi['q'][(string)$qi] = [$choix, $juste];
        $rl[$cle] = $moi;
        term_ecrire(TERM_RL, $rl);
        return ['statut' => 'compte', 'etat' => $etat];
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function term_depuis(string $iso): string
{
    $d = time() - (int)strtotime($iso);
    return $d < 60 ? "il y a quelques secondes" : ($d < 3600 ? 'il y a ' . intdiv($d, 60) . ' min' : 'il y a ' . intdiv($d, 3600) . ' h');
}

/* ---------- en-tête commun ---------- */

$out = box('', [
    '',
    '   ' . c('accent', '▄▀█ █ █ █▄▄ █▀▀', true),
    '   ' . c('accent', '█▀█ █▄█ █▄█ ██▄', true) . '   Nuit de l\'Info 2026 · IUT du Littoral Côte d\'Opale',
    '',
    '   Version terminal : même contenu, mêmes données que le site.',
    '',
], 'double');

$now = time();
$debut = strtotime(DEBUT);
$fin = strtotime(FIN);
if ($now < $debut) {
    $d = $debut - $now;
    $out .= sprintf("  ⏳ La nuit commence dans %dh %02dmin (jeudi 3 décembre, 16h39).\n", intdiv($d, 3600), intdiv($d % 3600, 60));
} elseif ($now < $fin) {
    $d = $fin - $now;
    $out .= sprintf("  🌙 La nuit est en cours : rendu dans %dh %02dmin (vendredi 4 décembre, 08h01).\n", intdiv($d, 3600), intdiv($d % 3600, 60));
} else {
    $out .= "  🌅 L'aube est passée : la nuit est terminée. Merci d'être venus !\n";
}

/* ---------- pages ---------- */

switch ($page) {
    case 'quiz':
        $quiz = load('quiz');
        $rep = isset($_GET['reponses']);
        $qs = array_values($quiz['questions'] ?? []);
        $nq = count($qs);
        $out .= heading('🔒 ' . $pages['quiz']);
        if (!$qs) {
            $out .= "Quiz indisponible pour le moment.\n";
            break;
        }
        // /quiz/N (GET) : une question ; POST /quiz/N reponse=b : réponse comptée (data/terminal.json).
        $num = (int)($_POST['question'] ?? $_GET['q'] ?? 0);
        $post = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
        if ($post && $num === 0) {
            http_response_code(400);
            $out .= para('Précisez la question dans le chemin : ' . c('accent', 'curl -s -d reponse=b ' . $url . 'quiz/1'), '  ');
            break;
        }
        if ($num !== 0 && ($num < 1 || $num > $nq)) {
            http_response_code(404);
            $out .= para(sprintf('Pas de question %d : le quiz en compte %d.', $num, $nq), '  ');
            $out .= '  ' . cmd($url . 'quiz') . "\n";
            break;
        }
        $boite = function (int $i, bool $avecRep) use ($qs, $nq): string {
            $q = $qs[$i];
            $lines = array_merge([''], wrap((string)($q['q'] ?? ''), IN), ['']);
            foreach ($q['opts'] ?? [] as $j => $opt) {
                $bon = ($q['a'] ?? -1) === $j;
                $mark = $avecRep && $bon ? c('ok', '✔', true) : ' ';
                $w = wrap(sprintf('%s) %s', chr(65 + $j), clean($opt)), IN - 2, '');
                $w[0] = $mark . ' ' . ($avecRep && $bon ? c('ok', $w[0]) : $w[0]);
                foreach (array_slice($w, 1) as $k => $l) {
                    $w[$k + 1] = '  ' . $l;
                }
                $lines = array_merge($lines, $w);
            }
            if ($avecRep && !vide($q['expl'] ?? '')) {
                $lines[] = '';
                $lines = array_merge($lines, wrap('→ ' . $q['expl'], IN, '  '));
            }
            $lines[] = '';
            return box(sprintf('Question %d/%d', $i + 1, $nq), $lines);
        };
        $recap = function (array $etat) use ($qs, $url): string {
            $rows = [];
            foreach ($qs as $i => $q) {
                $st = $etat['questions'][$i];
                $pct = $st['reponses'] ? (int)round(100 * $st['bonnes'] / $st['reponses']) : 0;
                $rows[] = [(string)($i + 1), clean($q['q'] ?? ''), (string)$st['reponses'], (string)$st['bonnes'],
                    $st['reponses'] ? barre($st['bonnes'], $st['reponses'], 7) . str_pad($pct . '%', 5, ' ', STR_PAD_LEFT) : '—'];
            }
            $t = table([['Q', 2, 'd'], ['Question', 34], ['Réponses', 8, 'd'], ['Justes', 6, 'd'], ['Taux', 12]], $rows,
                function (string $cell, int $i, int $j) use ($etat): string {
                    $st = $etat['questions'][$i];
                    if ($j === 4 && $st['reponses']) {
                        return c(2 * $st['bonnes'] >= $st['reponses'] ? 'ok' : 'or', $cell);
                    }
                    return $j === 0 ? c('accent', $cell, true) : $cell;
                });
            $pctG = $etat['total'] ? (int)round(100 * $etat['bonnes'] / $etat['total']) : 0;
            $s = "\n" . c('violet', '  ⌨  Réponses envoyées depuis un terminal (curl -d)', true) . "\n";
            $s .= ' ' . implode("\n ", $t) . "\n";
            $s .= sprintf("  Total : %s réponse%s · %s juste%s · %s\n", c('accent', (string)$etat['total'], true), $etat['total'] > 1 ? 's' : '',
                c('ok', (string)$etat['bonnes'], true), $etat['bonnes'] > 1 ? 's' : '', $etat['total'] ? $pctG . ' % de réussite' : 'personne encore');
            if ($etat['dernieres']) {
                $d = $etat['dernieres'][0];
                $s .= '  Dernière : question ' . (int)$d['q'] . ', réponse ' . clean($d['rep']) . ' '
                    . (!empty($d['ok']) ? c('ok', '(juste)') : c('ko', '(fausse)')) . ', ' . term_depuis((string)$d['h']) . ".\n";
            }
            return $s . '  ' . c('muted', 'Même compteur sur la page web : ' . $url . 'quiz.html') . "\n";
        };

        if ($post) {
            $i = $num - 1;
            $q = $qs[$i];
            $r = strtolower(trim((string)($_POST['reponse'] ?? '')));
            $nopt = count($q['opts'] ?? []);
            $choix = preg_match('/^[a-z]$/', $r) ? ord($r) - 97 : (preg_match('/^[1-9]$/', $r) ? (int)$r - 1 : -1);
            if ($choix < 0 || $choix >= $nopt) {
                http_response_code(400);
                $out .= $boite($i, false);
                $out .= "\n" . para(c('ko', '✘ Réponse illisible.', true) . ' Envoyez une lettre de A à ' . chr(64 + $nopt) . ' :', '  ');
                $out .= '  $ curl -s -d reponse=b ' . $url . 'quiz/' . $num . "\n";
                break;
            }
            $juste = $choix === ($q['a'] ?? -1);
            try {
                $res = term_repondre($i, $choix, $juste, $nq);
            } catch (Throwable $e) {
                http_response_code(503);
                $out .= para('Compteur momentanément indisponible : réessayez dans un instant.', '  ');
                break;
            }
            $out .= $boite($i, true);
            $lettre = chr(65 + $choix);
            if ($res['statut'] === 'trop_vite') {
                http_response_code(429);
                $out .= "\n  " . c('or', '⏱  Doucement : une réponse toutes les 2 secondes.', true) . " Réessayez juste après.\n";
            } elseif ($res['statut'] === 'deja') {
                [$c0, $j0] = $res['premiere'];
                $out .= "\n  " . c('or', '↺  Déjà compté :', true) . sprintf(' votre première réponse à cette question (%s, %s) reste au compteur.', chr(65 + $c0), $j0 ? 'juste' : 'fausse') . "\n";
                $out .= '  ' . ($juste ? c('ok', "✔ $lettre est la bonne réponse.", true) : c('ko', "✘ $lettre n'est pas la bonne réponse.", true)) . "\n";
            } else {
                $out .= "\n  " . ($juste
                    ? c('ok', "✔ Bonne réponse ($lettre) !", true) . ' Comptée au tableau.'
                    : c('ko', "✘ Raté ($lettre).", true) . ' La bonne réponse était ' . c('ok', chr(65 + (int)$q['a']), true) . '. Comptée au tableau.') . "\n";
            }
            $out .= $recap($res['etat']);
            $out .= "\n" . ($num < $nq
                ? '  Question suivante :  ' . cmd($url . 'quiz/' . ($num + 1)) . "\n"
                : '  Dernière question ! Tableau complet :  ' . cmd($url . 'quiz') . "\n");
            break;
        }

        if ($num > 0) {
            $out .= $boite($num - 1, $rep);
            $out .= "\n  Répondre (POST, sans compte) — remplacez b par votre lettre :\n";
            $out .= '  ' . c('accent', '$ curl -s -d reponse=b ' . $url . 'quiz/' . $num, true) . "\n";
            $out .= $recap(term_lire($nq));
            $out .= "\n  " . ($num > 1 ? '← ' . cmd($url . 'quiz/' . ($num - 1)) . '   ' : '') . ($num < $nq ? '→ ' . cmd($url . 'quiz/' . ($num + 1)) : '') . "\n";
            break;
        }

        foreach ($qs as $i => $q) {
            $out .= $boite($i, $rep);
        }
        $out .= "\n" . ($rep
            ? "  Retour aux questions seules :\n  " . cmd($url . 'quiz') . "\n"
            : "  Réfléchissez, puis affichez les réponses et les explications :\n  " . cmd($url . 'quiz', 'reponses=1') . "\n");
        $out .= "\n  Ou répondez question par question, votre réponse est comptée :\n";
        $out .= '  ' . c('accent', '$ curl -s -d reponse=b ' . $url . 'quiz/1', true) . "\n";
        $out .= $recap(term_lire($nq));
        break;

    case 'jeu':
        $enigmes = load('enigmes') ?: [];
        $out .= heading('🗝  ' . $pages['jeu']);
        $out .= para("Un intrus a verrouillé le serveur de l'aube. Six verrous, six disciplines. Les réponses ne s'affichent pas ici : c'est à vous de les trouver, puis de les saisir dans le navigateur pour inscrire votre temps au tableau.");
        foreach ($enigmes as $e) {
            $lines = [''];
            $lines = array_merge($lines, wrap((string)($e['story'] ?? ''), IN), ['']);
            $contenu = trim(html2txt((string)($e['content'] ?? '')), "\n");
            if ($contenu !== '') {
                foreach (explode("\n", clean($contenu)) as $cl) {
                    $lines = array_merge($lines, wrap($cl, IN - 2, '  '));
                }
                $lines[] = '';
            }
            $lines = array_merge($lines, wrap('❓ ' . ($e['question'] ?? ''), IN));
            $lines[] = '';
            $out .= box(sprintf('%s · %s · %s', $e['num'] ?? '', $e['cat'] ?? '', $e['titre'] ?? ''), $lines);
        }
        $out .= "\n" . para("Les réponses, les indices (+2 min chacun) et le chrono sont gérés par le serveur : ils ne sont jamais envoyés en clair. Jouez dans le navigateur pour valider vos réponses.", '  ');
        $scores = array_values(array_filter(load('scores') ?: [], fn($r) => is_array($r) && isset($r['pseudo'], $r['time'])));
        usort($scores, fn($a, $b) => $a['time'] <=> $b['time']);
        $lines = [''];
        if (!$scores) {
            $lines[] = 'Personne n\'a encore ouvert les six verrous. La première place est libre.';
        } else {
            $lines[] = pad('  #', 6) . pad('Pseudo', 26) . 'Temps (pénalités comprises)';
            $lines[] = '  ' . str_repeat('─', IN - 4);
            foreach (array_slice($scores, 0, 10) as $k => $r) {
                $medal = ['🥇', '🥈', '🥉'][$k] ?? sprintf('%2d', $k + 1);
                $lines[] = pad('  ' . $medal, 6) . pad(clean($r['pseudo']), 26) . ms_fmt((int)$r['time']);
            }
        }
        $lines[] = '';
        $out .= "\n" . box('🏆 Tableau des scores', $lines);
        $out .= "  Jouer : " . $url . "jeu.html (dans un navigateur)\n";
        break;

    case 'equipe':
        $eq = load('equipe') ?: [];
        $cause = load('cause') ?: [];
        $out .= heading('👥 ' . (vide($eq['nom'] ?? '') ? "L'équipe" : "L'équipe « " . clean($eq['nom']) . ' »'));
        $membres = array_filter($eq['membres'] ?? [], fn($m) => !vide($m['prenom'] ?? ''));
        if ($membres) {
            $lines = [''];
            foreach ($membres as $m) {
                $lines = array_merge($lines, wrap('• ' . clean($m['prenom']) . (vide($m['ligne'] ?? '') ? '' : ' — ' . clean($m['ligne'])), IN, ''));
            }
            $lines[] = '';
            $out .= box('Membres', $lines);
        } else {
            $out .= para("L'équipe se présente dès le début de la nuit.");
        }
        $out .= heading('🌊 ' . (vide($cause['titre'] ?? '') ? 'La cause' : clean($cause['titre'])));
        if (vide($cause['texte'] ?? '')) {
            $out .= para('Le sujet national est révélé le 3 décembre à 16h39 : cette section se remplit pendant la nuit.');
        } else {
            $out .= para((string)$cause['texte']);
        }
        $chiffres = [];
        foreach ($cause['chiffres'] ?? [] as $c) {
            $txt = is_array($c) ? trim(clean($c['valeur'] ?? '') . '  ' . clean($c['libelle'] ?? $c['label'] ?? '')) : clean($c);
            if ($txt !== '') {
                $chiffres = array_merge($chiffres, wrap('▸ ' . $txt, IN));
            }
        }
        if ($chiffres) {
            $out .= "\n" . box('Chiffres clés', array_merge([''], $chiffres, ['']));
        }
        $journal = array_filter($eq['journal'] ?? [], fn($j) => !vide($j['texte'] ?? ''));
        $out .= heading('🕯  Journal de nuit');
        if ($journal) {
            foreach ($journal as $j) {
                $h = pad(clean($j['heure'] ?? ''), 7);
                $wr = wrap((string)$j['texte'], W - 10);
                $out .= '  ' . $h . ' ' . array_shift($wr) . "\n";
                foreach ($wr as $l) {
                    $out .= str_repeat(' ', 10) . $l . "\n";
                }
            }
        } else {
            $out .= para('Rien encore : le journal commence à 16h39.');
        }
        break;

    case 'defis':
        $defis = load('defis') ?: [];
        $out .= heading('🎯 ' . $pages['defis']);
        $choisis = array_filter($defis, fn($d) => !empty($d['choisi']));
        if (!$choisis) {
            $out .= para('Les défis sont choisis après la révélation du sujet.');
        }
        foreach ($choisis as $d) {
            $lines = [''];
            $check = $d['checklist'] ?? [];
            if ($check) {
                $faits = count(array_filter($check, fn($c) => !empty($c['fait'])));
                $lines[] = sprintf('Avancement : %d/%d', $faits, count($check));
                $lines[] = '';
                foreach ($check as $c) {
                    $lines = array_merge($lines, wrap((!empty($c['fait']) ? '[x] ' : '[ ] ') . clean($c['item'] ?? ''), IN, ''));
                }
            } else {
                $lines[] = 'Éléments attendus : publiés après 16h39.';
            }
            $lines[] = '';
            $out .= box(clean($d['titre'] ?? '') . (vide($d['partenaire'] ?? '') ? '' : ' — ' . clean($d['partenaire'])), $lines);
        }
        break;

    case 'produits':
        $produits = load('produits') ?: [];
        $out .= heading('🛒 ' . $pages['produits']);
        $rows = [];
        foreach ($produits as $p) {
            $n = is_numeric($p['note'] ?? null) ? (float)$p['note'] : null;
            $rows[] = [clean($p['label'] ?? $p['id'] ?? ''), clean($p['marque'] ?? ''),
                $n === null ? '—' : str_repeat('★', (int)round($n)) . str_repeat('☆', 5 - (int)round($n)) . ' ' . number_format($n, 1, ',', ''),
                isset($p['avis']) ? number_format((int)$p['avis'], 0, ',', ' ') : '—'];
        }
        if ($rows) {
            $t = table([['Produit', 34], ['Marque', 10], ['Note /5', 9], ['Avis', 6, 'd']], $rows,
                fn(string $cell, int $i, int $j) => $j === 2 ? c('or', $cell) : ($j === 0 ? c('accent', $cell, true) : $cell));
            $out .= "\n " . implode("\n ", $t) . "\n\n";
        }
        foreach ($produits as $p) {
            $lines = [''];
            $meta = [];
            if (!vide($p['marque'] ?? '')) {
                $meta[] = clean($p['marque']);
            }
            if (is_numeric($p['note'] ?? null)) {
                $n = (float)$p['note'];
                $stars = str_repeat('★', (int)round($n)) . str_repeat('☆', 5 - (int)round($n));
                $meta[] = $stars . ' ' . number_format($n, 1, ',', '') . '/5' . (isset($p['avis']) ? ' (' . (int)$p['avis'] . ' avis)' : '');
            }
            if ($meta) {
                $lines[] = implode('  ·  ', $meta);
                $lines[] = '';
            }
            $lines = array_merge($lines, wrap((string)($p['catchline'] ?? ''), IN));
            $ben = array_slice($p['benefices'] ?? [], 0, 5);
            if ($ben) {
                $lines[] = '';
                foreach ($ben as $b) {
                    $t = is_array($b) ? clean($b['label'] ?? '') . ' : ' . clean($b['valeur'] ?? '') : clean($b);
                    $lines = array_merge($lines, wrap('▸ ' . $t, IN, ''));
                }
            }
            $lines[] = '';
            $out .= box(clean($p['label'] ?? $p['id'] ?? ''), $lines);
        }
        $out .= "\n  Fiche complète et description adaptée à votre profil (navigateur) :\n  " . $url . "boutique.html\n";
        break;

    case 'joueurs':
        $out .= heading('🌅 ' . $pages['joueurs']);
        $out .= para("Chaque compte gagne de l'XP vérifiée par le serveur : " . XP_JEU . " XP par escape game terminé (+" . XP_JEU_TOP10 . " si le temps entre dans le top 10), " . XP_QUIZ . " XP par bonne réponse au quiz (une fois par question). Le navigateur n'annonce jamais ses points : il envoie ses réponses, le serveur corrige et crédite.");
        $lines = [''];
        foreach (joueur_niveaux() as $n) {
            $lines[] = sprintf('  %d  %s%s XP', $n['n'], pad($n['nom'], 12), str_pad((string)$n['seuil'], 6, ' ', STR_PAD_LEFT));
        }
        $lines[] = '';
        $out .= box('Niveaux, de la nuit au lever du soleil', $lines);
        try {
            $comptes = joueur_lire();
        } catch (Throwable $e) {
            $comptes = null;
        }
        $lines = [''];
        if ($comptes === null) {
            $lines[] = 'Classement momentanément indisponible.';
        } elseif (!$comptes) {
            $lines[] = 'Aucun compte pour l\'instant. Le premier arrivé prend la tête.';
        } else {
            usort($comptes, fn($a, $b) => [$b['xp'], $a['cree']] <=> [$a['xp'], $b['cree']]);
            $lines[] = sprintf('Comptes : %d  ·  XP cumulée : %d', count($comptes), array_sum(array_column($comptes, 'xp')));
            $lines[] = '';
            $lines[] = pad('  #', 6) . pad('Pseudo', 30) . pad('XP', 8) . pad('Niveau', 10) . 'Parties';
            $lines[] = '  ' . str_repeat('─', IN - 4);
            foreach (array_slice($comptes, 0, 15) as $k => $c) {
                $lines[] = pad(sprintf('  %2d', $k + 1), 6) . pad(clean($c['pseudo']), 30) . pad((string)$c['xp'], 8)
                    . pad(joueur_niveau($c['xp'])['nom'], 10) . ($c['parties'] + $c['quiz_parties']);
            }
        }
        $lines[] = '';
        $out .= "\n" . box('🏆 Classement XP', $lines);
        $out .= "  Créer un compte (dans un navigateur) :\n  " . $url . "connexion.html\n";
        break;

    /* Textes repris de vitrine/src/config.js (pages.traversee, traversee.evenements,
       pages.jury) : garder les deux synchronisés. */
    case 'traversee':
        $out .= heading('🚆 ' . $pages['traversee']);
        $out .= para("Défi Getlink · Traversée sous la Manche. Dans un navigateur, le bouton « Mode traversée » coupe le réseau pour de faux pendant 90 secondes, et cinq événements du tunnel arrivent l'un après l'autre. Naviguez pendant ce temps : tout reste lisible.");
        $evts = [
            [5, 'Remous sous la Manche', "L'écran tremble un instant. Rien n'est perdu."],
            [18, 'Passage dans le tunnel', "L'interface passe en sombre jusqu'à l'arrivée."],
            [34, 'Contrôle britannique', "L'interface passe en anglais."],
            [50, 'Retour côté français', 'Retour au français.'],
            [62, 'Pause en famille', 'Un quiz de cinq minutes en trois catégories, jouable sans réseau.'],
        ];
        $lines = [''];
        $lines = array_merge($lines, wrap('Départ : le réseau est coupé, le site continue depuis la copie locale.', IN - 9, str_repeat(' ', 9)), ['']);
        $lines[1] = pad('  0 s', 9) . ltrim($lines[1]);
        foreach ($evts as $k => [$a, $t, $x]) {
            $lines[] = pad(sprintf('%3d s', $a), 9) . sprintf('%d. %s', $k + 1, $t);
            $lines = array_merge($lines, wrap($x, IN - 9, str_repeat(' ', 9)), ['']);
        }
        $lines[] = pad(' 90 s', 9) . 'Arrivée : le réseau est rétabli.';
        $lines[] = '';
        $out .= "\n" . box('Le trajet : cinq événements, dans l\'ordre', $lines);
        $lines = [''];
        foreach ([
            'Toutes les pages et leurs polices, depuis la copie gardée dans le navigateur.',
            "Le quiz en entier, explications comprises.",
            "L'escape game : vos réponses sont gardées et partent au retour du réseau.",
            'La page caméléon et ses données produits.',
        ] as $t) {
            $w = wrap($t, IN - 4, '    ');
            $w[0] = '  ▸ ' . ltrim($w[0]);
            $lines = array_merge($lines, $w);
        }
        $lines[] = '';
        $out .= "\n" . box('Sans réseau : ce qui marche toujours', $lines);
        $out .= "\n" . para("La simulation coupe le réseau dans ce navigateur seulement. L'administration et l'API ne sont jamais mises en cache.", '  ');
        $out .= "\n  Lancer la traversée (dans un navigateur) :\n  " . $url . "traversee.html\n";
        $out .= "  Le quiz de la pause, en texte :\n  " . cmd($url . 'quiz') . "\n";
        break;

    case 'jury':
        $out .= heading('⚖  ' . $pages['jury']);
        $out .= para('Pas besoin de nous croire sur parole : une commande, un lien ou un bouton par défi, et le résultat attendu.');
        $defi = function (string $kicker, string $titre, string $texte, array $tests) use (&$out): void {
            $out .= heading($kicker);
            $out .= para($titre . ' ' . $texte);
            foreach ($tests as [$c, $r]) {
                $out .= "\n  " . $c . "\n" . para('→ ' . $r, '    ');
            }
        };
        $defi('🔐 Cyber Escape · Aman Technologies', 'Les réponses ne sont jamais dans le navigateur.',
            'Le fichier des réponses est refusé par le serveur, et le chrono est mesuré côté serveur : un score envoyé à la main est rejeté.', [
            ["\$ curl -s -o /dev/null -w '%{http_code}\\n' \\\n      " . $url . 'data/.reponses.json', '403 : fichier refusé.'],
            ["\$ curl -s -X POST " . $url . "api/score.php \\\n      -H 'Content-Type: application/json' -d '{\"pseudo\":\"jury\",\"time\":1}'", '410 : les scores passent par le serveur, temps mesuré par lui.'],
        ]);
        $defi('⌨  Curl-moi ça', 'Le site entier se lit dans un terminal.', 'Même contenu, mêmes données que la version navigateur, en 80 colonnes.', [
            [cmd($url), 'Le sommaire en texte, cadres compris.'],
            [cmd($url . 'quiz.html'), 'Le quiz, jouable en lecture.'],
        ]);
        $defi('🦎 Description caméléon · Decathlon Digital', 'Une page qui change de peau avec le produit.',
            'Passez des chaussettes au vélo gravel : la page bascule en fiche technique, et le score qui décide est affiché en bas.', [
            ['Navigateur : ' . $url . 'boutique.html', 'La fiche se transforme selon le produit choisi.'],
            [cmd($url . 'boutique.html'), 'Les fiches produits en texte.'],
        ]);
        $defi('🚆 Traversée hors ligne · Getlink', 'Le réseau tombe, le site tient.',
            "Touchez « Mode traversée » : le réseau est coupé 90 secondes et cinq événements du tunnel s'enchaînent, le site reste lisible. Second test : coupez le réseau sur l'escape game et validez une réponse, elle est gardée puis envoyée au retour du réseau.", [
            ['Navigateur : ' . $url . 'traversee.html', 'Bouton « Mode traversée » : 90 s sans réseau, cinq événements.'],
            [cmd($url . 'traversee.html'), 'Les cinq événements et ce qui marche hors ligne, en texte.'],
        ]);
        break;

    case 'accueil':
        $out .= heading('Sommaire');
        $out .= para("AUBE, c'est le site de notre équipe pour la Nuit de l'Info : un quiz, un escape game de cybersécurité, nos défis et le journal de la nuit. Vous lisez la version pour terminal ; chaque rubrique s'ouvre avec une commande.");
        $out .= "\n";
        foreach ($pages as $k => $label) {
            if ($k === 'accueil') {
                continue;
            }
            $out .= '  ' . c('or', '▸ ', true) . pad($label, 44) . "\n";
            $out .= '    ' . c('muted', cmd($url . CHEMINS[$k])) . "\n\n";
        }
        $out .= '  ' . c('or', '▸ ', true) . "Répondre au quiz depuis le terminal (POST, sans compte) :\n";
        $out .= '    ' . c('muted', '$ curl -s -d reponse=b ' . $url . 'quiz/1') . "\n\n";
        $out .= para('Astuce : ajoutez « | less -R » pour faire défiler, et ouvrez ' . $url . ' dans un navigateur pour la version graphique.');
        break;

    default:
        $out .= heading('404 — page inconnue');
        $out .= para('Cette rubrique n\'existe pas. Pages disponibles : ' . implode(', ', array_keys($pages)) . '.');
        $out .= '  ' . cmd($url) . "\n";
}

$out .= "\n" . c('muted', str_repeat('─', W)) . "\n";
if ($GLOBALS['COULEUR']) {
    $out .= '  ' . c('muted', 'Texte brut sans couleurs : ajoutez ?couleur=0 à l\'adresse.') . "\n";
}
$out .= $page === 'accueil'
    ? '  Version navigateur : ' . $url . "\n"
    : '  ← Sommaire : ' . substr(cmd($url), 2) . "\n";

echo $out;
