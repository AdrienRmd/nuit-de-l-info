<?php
/* Stockage JSON partagé (api/score.php, admin/, cli.php).
 * - Liste blanche stricte des fichiers : aucun nom de fichier ne vient de l'utilisateur.
 * - Écriture atomique : verrou global data/.write.lock (flock) + fichier temporaire + rename.
 * - Copie horodatée data/.bak/AAAAMMJJ-HHMMSS/ avant chaque écriture admin.
 * Pas de MySQL. */

declare(strict_types=1);

date_default_timezone_set('Europe/Paris');

const STORE_DATA_DIR = __DIR__ . '/../data';
const STORE_MAX_BYTES = 524288; // 512 Kio par fichier JSON

/* Fichiers éditables dans l'éditeur générique : clé = nom affiché, valeur = libellé.
 * scores.json n'y figure pas : il se modère dans l'onglet dédié. */
const STORE_EDITABLE = [
    'quiz'     => 'Quiz',
    'enigmes'  => 'Énigmes (escape game)',
    'cause'    => 'La cause',
    'equipe'   => 'Équipe et journal',
    'defis'    => 'Défis et checklists',
    'produits' => 'Produits (boutique)',
];

/* Gabarits des éléments de tableaux vides (sinon l'éditeur ne sait pas quoi ajouter).
 * Clé = chemin générique (indices remplacés par []). */
const STORE_TEMPLATES = [
    'defis'  => ['[].checklist[]' => ['item' => '', 'fait' => false]],
    'cause'  => ['chiffres[]' => ['valeur' => '', 'libelle' => '']],
    'equipe' => [
        'membres[]' => ['prenom' => '', 'ligne' => ''],
        'journal[]' => ['heure' => '', 'texte' => ''],
    ],
];

function store_path(string $name): string
{
    if ($name !== 'scores' && !array_key_exists($name, STORE_EDITABLE)) {
        throw new InvalidArgumentException('Fichier hors liste blanche');
    }
    return STORE_DATA_DIR . '/' . $name . '.json';
}

/* Lecture tolérante : renvoie [données, empreinte] ; données = null si absent/cassé. */
function store_read(string $name): array
{
    $path = store_path($name);
    $raw = @file_get_contents($path);
    if ($raw === false) {
        return [null, ''];
    }
    try {
        $data = json_decode($raw, true, 64, JSON_THROW_ON_ERROR);
    } catch (JsonException $e) {
        return [null, sha1($raw)];
    }
    return [$data, sha1($raw)];
}

function store_encode($data): string
{
    return json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR) . "\n";
}

/* Exécute $fn sous le verrou global d'écriture. $fn reçoit rien, renvoie ce qu'elle veut. */
function store_locked(callable $fn)
{
    $lock = fopen(STORE_DATA_DIR . '/.write.lock', 'c');
    if ($lock === false) {
        throw new RuntimeException('Verrou impossible (droits sur data/ ?)');
    }
    try {
        if (!flock($lock, LOCK_EX)) {
            throw new RuntimeException('flock a échoué');
        }
        return $fn();
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

/* À appeler SOUS le verrou. */
function store_backup(string $name): void
{
    $src = store_path($name);
    if (!is_file($src)) {
        return;
    }
    $dir = STORE_DATA_DIR . '/.bak/' . date('Ymd-His');
    if (!is_dir($dir) && !mkdir($dir, 0750, true) && !is_dir($dir)) {
        throw new RuntimeException('Création du dossier de sauvegarde impossible');
    }
    if (!copy($src, $dir . '/' . $name . '.json')) {
        throw new RuntimeException('Copie de sauvegarde impossible');
    }
}

/* À appeler SOUS le verrou. tmp + rename = jamais de fichier à moitié écrit. */
function store_write_atomic(string $name, $data): void
{
    $path = store_path($name);
    $json = store_encode($data);
    if (strlen($json) > STORE_MAX_BYTES) {
        throw new RuntimeException('Contenu trop volumineux');
    }
    $tmp = tempnam(STORE_DATA_DIR, '.tmp-');
    if ($tmp === false || dirname($tmp) !== realpath(STORE_DATA_DIR)) {
        // tempnam() se replie silencieusement sur /tmp si data/ n'est pas inscriptible :
        // le rename ne serait alors plus atomique. On refuse.
        if (is_string($tmp)) {
            @unlink($tmp);
        }
        throw new RuntimeException('Fichier temporaire impossible dans data/ (droits ?)');
    }
    try {
        if (file_put_contents($tmp, $json) !== strlen($json)) {
            throw new RuntimeException('Écriture incomplète');
        }
        @chmod($tmp, 0644);
        if (!rename($tmp, $path)) {
            throw new RuntimeException('rename a échoué');
        }
    } finally {
        if (is_file($tmp)) {
            @unlink($tmp);
        }
    }
}

/* ---------- Validation de forme ----------
 * Le « schéma » est déduit du fichier actuel : types par clé, structure des éléments
 * de tableaux (fusion de tous les éléments), + gabarits pour les tableaux vides.
 * Règles : même type que l'existant (number = int|float), aucune clé inconnue. */

function store_type($v): string
{
    if (is_array($v)) {
        return ($v === [] || array_is_list($v)) ? 'list' : 'object';
    }
    if (is_int($v) || is_float($v)) {
        return 'number';
    }
    if (is_string($v)) {
        return 'string';
    }
    if (is_bool($v)) {
        return 'bool';
    }
    return 'null';
}

function store_schema($v): array
{
    $t = store_type($v);
    if ($t === 'object') {
        $props = [];
        foreach ($v as $k => $x) {
            $props[(string)$k] = store_schema($x);
        }
        return ['t' => 'object', 'props' => $props];
    }
    if ($t === 'list') {
        $item = null;
        foreach ($v as $x) {
            $item = $item === null ? store_schema($x) : store_schema_merge($item, store_schema($x));
        }
        return ['t' => 'list', 'item' => $item];
    }
    return ['t' => $t];
}

function store_schema_merge(array $a, array $b): array
{
    if ($a['t'] !== $b['t']) {
        return ['t' => 'any'];
    }
    if ($a['t'] === 'object') {
        foreach ($b['props'] as $k => $s) {
            $a['props'][$k] = isset($a['props'][$k]) ? store_schema_merge($a['props'][$k], $s) : $s;
        }
    } elseif ($a['t'] === 'list') {
        if ($a['item'] === null) {
            $a['item'] = $b['item'];
        } elseif ($b['item'] !== null) {
            $a['item'] = store_schema_merge($a['item'], $b['item']);
        }
    }
    return $a;
}

/* Complète le schéma avec les gabarits (tableaux vides). */
function store_schema_for(string $name, $current): array
{
    $schema = store_schema($current);
    foreach (STORE_TEMPLATES[$name] ?? [] as $gpath => $tpl) {
        $schema = store_schema_inject($schema, store_path_tokens($gpath), store_schema($tpl));
    }
    return $schema;
}

function store_path_tokens(string $gpath): array
{
    preg_match_all('/\[\]|[^.\[\]]+/', $gpath, $m);
    return $m[0];
}

function store_schema_inject(array $s, array $tokens, array $leaf): array
{
    if ($tokens === []) {
        return $s;
    }
    $tok = array_shift($tokens);
    if ($tok === '[]') {
        if ($s['t'] !== 'list') {
            return $s;
        }
        if ($tokens === []) {
            $s['item'] = $s['item'] === null ? $leaf : store_schema_merge($leaf, $s['item']);
        } elseif ($s['item'] !== null) {
            $s['item'] = store_schema_inject($s['item'], $tokens, $leaf);
        }
        return $s;
    }
    if ($s['t'] === 'object' && isset($s['props'][$tok])) {
        $s['props'][$tok] = store_schema_inject($s['props'][$tok], $tokens, $leaf);
    }
    return $s;
}

/* Renvoie la liste des erreurs (vide = OK). */
function store_validate($v, array $schema, string $path = '$', int $depth = 0): array
{
    if ($depth > 20) {
        return ["$path : imbrication trop profonde"];
    }
    if ($schema['t'] === 'any') {
        return [];
    }
    $t = store_type($v);
    // Un objet vide décodé en [] : accepté si le schéma attend un objet.
    if ($t === 'list' && $v === [] && $schema['t'] === 'object') {
        return [];
    }
    if ($t !== $schema['t']) {
        return ["$path : type $t, attendu {$schema['t']}"];
    }
    $err = [];
    if ($t === 'object') {
        foreach ($v as $k => $x) {
            if (!isset($schema['props'][(string)$k])) {
                $err[] = "$path : clé inconnue « $k »";
                continue;
            }
            $err = array_merge($err, store_validate($x, $schema['props'][(string)$k], "$path.$k", $depth + 1));
        }
    } elseif ($t === 'list') {
        if (count($v) > 1000) {
            return ["$path : trop d'éléments"];
        }
        if ($v !== [] && $schema['item'] === null) {
            return ["$path : tableau sans modèle (pas d'ajout possible)"];
        }
        foreach ($v as $i => $x) {
            $err = array_merge($err, store_validate($x, $schema['item'], "$path[$i]", $depth + 1));
        }
    } elseif ($t === 'string' && mb_strlen($v) > 20000) {
        $err[] = "$path : texte trop long";
    }
    return array_slice($err, 0, 20);
}

/* Règles métier minimales (ce que les JS du site exigent pour ne pas retomber sur le repli). */
function store_validate_semantic(string $name, $d): array
{
    $err = [];
    if ($name === 'quiz') {
        if (empty($d['questions'])) {
            $err[] = 'Le quiz doit contenir au moins une question';
        }
        foreach ($d['questions'] ?? [] as $i => $q) {
            if (!is_int($q['a'] ?? null) || $q['a'] < 0 || $q['a'] >= count($q['opts'] ?? [])) {
                $err[] = 'Question ' . ($i + 1) . ' : « a » doit être un entier entre 0 et ' . (count($q['opts'] ?? []) - 1) . ' (indice de la bonne réponse)';
            }
        }
    } elseif ($name === 'enigmes') {
        $ids = [];
        foreach ($d as $i => $e) {
            if (($e['id'] ?? '') === '' || ($e['titre'] ?? '') === '') {
                $err[] = 'Énigme ' . ($i + 1) . ' : id et titre obligatoires';
            }
            if (empty(array_filter($e['answer'] ?? [], fn($a) => trim((string)$a) !== ''))) {
                $err[] = 'Énigme ' . ($i + 1) . ' : au moins une réponse acceptée';
            }
            if (isset($ids[$e['id'] ?? ''])) {
                $err[] = 'Énigme ' . ($i + 1) . ' : id en double';
            }
            $ids[$e['id'] ?? ''] = true;
        }
    } elseif ($name === 'produits') {
        $ids = array_column($d, 'id');
        foreach (['chaussettes', 'velo'] as $req) {
            if (!in_array($req, $ids, true)) {
                $err[] = "Le produit « $req » est requis (boutons de la boutique)";
            }
        }
    }
    return $err;
}

function store_h($s): string
{
    return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
