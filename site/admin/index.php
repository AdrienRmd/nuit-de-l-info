<?php
/* AUBE — back-office (R1 §4).
 * Onglets : tableau de bord (compte à rebours, défis + checklists, état du site, déploiement),
 *           contenus (éditeur générique JSON → formulaire, un seul composant pour tous les data/*.json),
 *           scores (modération de data/scores.json).
 * Sécurité : HTTP Basic (admin/.htaccess) + refus PHP si non authentifié, jeton CSRF, Origin vérifiée,
 * liste blanche des fichiers (STORE_EDITABLE), validation de forme + métier, écriture atomique
 * sous flock, sauvegarde horodatée data/.bak/ avant chaque écriture, htmlspecialchars partout,
 * CSP stricte (aucun script inline). Pas d'upload, pas de MySQL. */

declare(strict_types=1);
require __DIR__ . '/../lib/store.php';

const FIN_NUIT = '2026-12-04T08:01:00+01:00';
const DEBUT_NUIT = '2026-12-03T16:39:00+01:00';
// Hôtes acceptés pour le test de fumée interne (pas de SSRF via un en-tête Host arbitraire).
const SMOKE_HOSTS = ['aremond.ovh', 'www.aremond.ovh'];

$dev = PHP_SAPI === 'cli-server'; // serveur de test local uniquement (php -S), jamais en prod

/* ---------- garde : authentification obligatoire ---------- */
$user = $_SERVER['REMOTE_USER'] ?? $_SERVER['PHP_AUTH_USER'] ?? $_SERVER['REDIRECT_REMOTE_USER'] ?? '';
if ($user === '' && !$dev) {
    // .htaccess absent ou ignoré : on refuse plutôt que d'exposer l'admin.
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    exit("Accès refusé : authentification HTTP absente.\n");
}
if ($user === '') {
    $user = 'dev-local';
}

/* ---------- en-têtes ---------- */
header('Content-Type: text/html; charset=utf-8');
header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'; object-src 'none'");
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin'); // pas « no-referrer » : Chrome enverrait alors « Origin: null » sur les POST
header('Cache-Control: no-store');

$https = ($_SERVER['HTTPS'] ?? '') === 'on';
session_name('aube_admin');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/admin/index.php'), '/') . '/',
    'secure' => $https,
    'httponly' => true,
    'samesite' => 'Strict',
]);
session_start();
if (empty($_SESSION['csrf'])) {
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}
$csrf = $_SESSION['csrf'];

$h = 'store_h';

function self_url(array $q = []): string
{
    return 'index.php' . ($q ? '?' . http_build_query($q) : '');
}

function flash(string $type, string $msg): void
{
    $_SESSION['flash'][] = [$type, $msg];
}

function redirect(array $q): void
{
    header('Location: ' . self_url($q), true, 303);
    exit;
}

/* ---------- actions POST ---------- */
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $back = ['tab' => (string)($_POST['tab'] ?? 'dashboard')];
    if (!in_array($back['tab'], ['dashboard', 'contenus', 'scores'], true)) {
        $back['tab'] = 'dashboard';
    }
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && parse_url($origin, PHP_URL_HOST) . (parse_url($origin, PHP_URL_PORT) ? ':' . parse_url($origin, PHP_URL_PORT) : '') !== ($_SERVER['HTTP_HOST'] ?? '')) {
        http_response_code(403);
        exit('Origine refusée');
    }
    if (!hash_equals($csrf, (string)($_POST['csrf'] ?? ''))) {
        flash('ko', 'Jeton de sécurité invalide ou expiré : rechargez la page et recommencez.');
        redirect($back);
    }
    $action = (string)($_POST['action'] ?? '');
    try {
        if ($action === 'save') {
            /* --- éditeur générique --- */
            $f = (string)($_POST['f'] ?? '');
            if (!array_key_exists($f, STORE_EDITABLE)) {
                throw new RuntimeException('Fichier non autorisé');
            }
            $back['f'] = $f;
            $raw = (string)($_POST['json'] ?? '');
            if (strlen($raw) > STORE_MAX_BYTES) {
                throw new RuntimeException('Contenu trop volumineux');
            }
            try {
                $new = json_decode($raw, true, 64, JSON_THROW_ON_ERROR);
            } catch (JsonException $e) {
                throw new RuntimeException('JSON invalide : ' . $e->getMessage());
            }
            store_locked(function () use ($f, $new) {
                [$cur, $hash] = store_read($f);
                if ($cur === null) {
                    throw new RuntimeException('Fichier actuel illisible : correction manuelle nécessaire');
                }
                if (!hash_equals($hash, (string)($_POST['hash'] ?? ''))) {
                    throw new RuntimeException('Le fichier a été modifié entre-temps (autre onglet ou autre personne). Rechargez : vos changements ne sont pas enregistrés.');
                }
                $err = store_validate($new, store_schema_for($f, $cur));
                $err = $err ?: store_validate_semantic($f, $new);
                if ($err) {
                    throw new RuntimeException("Refusé :\n• " . implode("\n• ", $err));
                }
                store_backup($f);
                store_write_atomic($f, $new);
            });
            flash('ok', STORE_EDITABLE[$f] . ' enregistré (sauvegarde de la version précédente dans data/.bak/).');
        } elseif ($action === 'checklist') {
            /* --- tableau de bord : cocher les éléments attendus d'un défi --- */
            $i = (int)($_POST['defi'] ?? -1);
            $faits = array_map('intval', (array)($_POST['fait'] ?? []));
            $nouvel = trim((string)($_POST['nouvel'] ?? ''));
            store_locked(function () use ($i, $faits, $nouvel) {
                [$defis, $hash] = store_read('defis');
                if (!is_array($defis) || !isset($defis[$i]) || !is_array($defis[$i])) {
                    throw new RuntimeException('Défi introuvable');
                }
                if (!hash_equals($hash, (string)($_POST['hash'] ?? ''))) {
                    throw new RuntimeException('Les défis ont été modifiés entre-temps : rechargez la page.');
                }
                foreach ($defis[$i]['checklist'] ?? [] as $k => $item) {
                    $defis[$i]['checklist'][$k]['fait'] = in_array($k, $faits, true);
                }
                if ($nouvel !== '') {
                    if (mb_strlen($nouvel) > 300) {
                        throw new RuntimeException('Élément trop long (300 caractères max)');
                    }
                    $defis[$i]['checklist'][] = ['item' => $nouvel, 'fait' => false];
                }
                store_backup('defis');
                store_write_atomic('defis', $defis);
            });
            flash('ok', 'Checklist enregistrée.');
        } elseif ($action === 'score_delete' || $action === 'score_purge') {
            /* --- modération du tableau des scores --- */
            store_locked(function () use ($action) {
                [$rows] = store_read('scores');
                $rows = is_array($rows) ? array_values($rows) : [];
                if ($action === 'score_purge') {
                    if (($_POST['confirm'] ?? '') !== 'VIDER') {
                        throw new RuntimeException('Tapez VIDER pour confirmer.');
                    }
                    $rows = [];
                } else {
                    $i = (int)($_POST['i'] ?? -1);
                    // On vérifie aussi pseudo + temps : l'indice a pu bouger si un score est arrivé entre-temps.
                    if (!isset($rows[$i]) || ($rows[$i]['pseudo'] ?? null) !== ($_POST['pseudo'] ?? '') || (string)($rows[$i]['time'] ?? '') !== ($_POST['time'] ?? '')) {
                        throw new RuntimeException('Ce score a bougé (nouvelle entrée ?) : rechargez et recommencez.');
                    }
                    array_splice($rows, $i, 1);
                }
                store_backup('scores');
                store_write_atomic('scores', $rows);
            });
            flash('ok', $action === 'score_purge' ? 'Tableau des scores vidé (sauvegarde dans data/.bak/).' : 'Score supprimé.');
        } else {
            throw new RuntimeException('Action inconnue');
        }
    } catch (Throwable $e) {
        flash('ko', $e->getMessage());
    }
    redirect($back);
}

/* ---------- affichage ---------- */
$tab = (string)($_GET['tab'] ?? 'dashboard');
if (!in_array($tab, ['dashboard', 'contenus', 'scores'], true)) {
    $tab = 'dashboard';
}
$flashes = $_SESSION['flash'] ?? [];
unset($_SESSION['flash']);

function ms_fmt(int $ms): string
{
    $s = intdiv($ms, 1000);
    return intdiv($s, 3600) > 0
        ? sprintf('%dh %02d:%02d', intdiv($s, 3600), intdiv($s % 3600, 60), $s % 60)
        : sprintf('%02d:%02d', intdiv($s, 60), $s % 60);
}

/* Test de fumée interne : le site vu par un navigateur et par curl. */
function smoke(bool $dev): array
{
    $host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    $okHost = in_array($host, SMOKE_HOSTS, true)
        || ($dev && preg_match('/^(127\.0\.0\.1|localhost):\d+$/', $host));
    if (!$okHost || !function_exists('curl_init')) {
        return [['Test de fumée', false, $okHost ? 'extension curl absente' : "hôte « $host » hors liste"]];
    }
    $scheme = (($_SERVER['HTTPS'] ?? '') === 'on') ? 'https' : 'http';
    $site = $scheme . '://' . $host . rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'])), '/') . '/';
    $nav = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
    $checks = [
        ['Page d\'accueil (navigateur)', '', $nav, 'text/html', fn($c, $b) => $c === 200 && str_contains($b, '<title>')],
        ['Version terminal (curl)', '', 'curl/8.5.0', '*/*', fn($c, $b) => $c === 200 && str_contains($b, 'Version terminal')],
        ['Quiz en terminal', 'quiz.html', 'curl/8.5.0', '*/*', fn($c, $b) => $c === 200 && str_contains($b, 'Question 1/')],
        ['data/quiz.json', 'data/quiz.json', $nav, '*/*', fn($c, $b) => $c === 200 && is_array(json_decode($b, true))],
        ['API scores (GET)', 'api/score.php', $nav, '*/*', fn($c, $b) => $c === 200 && is_array(json_decode($b, true))],
        ['Sauvegardes protégées', 'data/.bak/', $nav, '*/*', fn($c, $b) => in_array($c, [403, 404], true)],
        ['.htpasswd protégé', 'admin/.htpasswd', $nav, '*/*', fn($c, $b) => in_array($c, [401, 403, 404], true)],
        ['Réponses des énigmes privées', 'data/.reponses.json', $nav, '*/*', fn($c, $b) => in_array($c, [403, 404], true)],
        ['Énigmes publiques sans réponses', 'data/enigmes.json', $nav, '*/*', fn($c, $b) => $c === 200 && !preg_match('/"(answer|hints|expl)"/', $b)],
    ];
    $mh = curl_multi_init();
    $hs = [];
    foreach ($checks as $k => [$label, $path, $ua, $accept]) {
        $ch = curl_init($site . $path);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT => 2,
            CURLOPT_TIMEOUT => 4,
            CURLOPT_USERAGENT => $ua,
            CURLOPT_HTTPHEADER => ['Accept: ' . $accept],
            CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
        ]);
        curl_multi_add_handle($mh, $ch);
        $hs[$k] = $ch;
    }
    do {
        $st = curl_multi_exec($mh, $running);
        if ($running) {
            curl_multi_select($mh, 0.5);
        }
    } while ($running && $st === CURLM_OK);
    $res = [];
    foreach ($checks as $k => [$label, $path, , , $test]) {
        $ch = $hs[$k];
        $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $body = (string)curl_multi_getcontent($ch);
        $ms = (int)round(curl_getinfo($ch, CURLINFO_TOTAL_TIME) * 1000);
        $res[] = [$label, $test($code, $body), ($code ?: 'pas de réponse') . " · {$ms} ms · /" . $path];
        curl_multi_remove_handle($mh, $ch);
        curl_close($ch);
    }
    curl_multi_close($mh);
    $coh = store_ids_coherence();
    $res[] = ['Ids énigmes ↔ réponses', !$coh['sans_reponse'] && !$coh['sans_enigme'],
        $coh['sans_reponse'] || $coh['sans_enigme']
            ? 'sans réponse : ' . (implode(', ', $coh['sans_reponse']) ?: '—') . ' · sans énigme : ' . (implode(', ', $coh['sans_enigme']) ?: '—')
            : 'identiques'];
    return $res;
}

$titres = ['dashboard' => 'Tableau de bord', 'contenus' => 'Contenus', 'scores' => 'Scores'];
?>
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title><?= $h($titres[$tab]) ?> · AUBE admin</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="../css/style.css">
<link rel="stylesheet" href="admin.css">
</head>
<body class="adm">
<header class="adm-top">
  <a class="adm-brand" href="index.php">AUBE <span>admin</span></a>
  <nav class="adm-tabs" aria-label="Onglets">
    <?php foreach ($titres as $k => $t): ?>
      <a href="<?= $h(self_url(['tab' => $k])) ?>"<?= $k === $tab ? ' aria-current="page"' : '' ?>><?= $h($t) ?></a>
    <?php endforeach; ?>
  </nav>
  <span class="adm-user">👤 <?= $h($user) ?> · <a href="../" target="_blank" rel="noopener">voir le site ↗</a></span>
</header>
<main class="adm-main">
<?php foreach ($flashes as [$type, $msg]): ?>
  <div class="adm-flash adm-<?= $h($type) ?>" role="status"><?= nl2br($h($msg)) ?></div>
<?php endforeach; ?>

<?php if ($tab === 'dashboard'):
    [$defis, $defisHash] = store_read('defis');
    [$scores] = store_read('scores');
    $deploy = is_file(__DIR__ . '/deploy-info.json') ? json_decode((string)file_get_contents(__DIR__ . '/deploy-info.json'), true) : null;
    $smoke = smoke($dev);
    $bak = glob(STORE_DATA_DIR . '/.bak/*', GLOB_ONLYDIR) ?: [];
    rsort($bak);
?>
  <section class="adm-grid">
    <article class="adm-card adm-count">
      <h2>Avant le rendu</h2>
      <p class="adm-big" id="countdown" data-fin="<?= $h(FIN_NUIT) ?>" data-debut="<?= $h(DEBUT_NUIT) ?>">
        <?php $d = strtotime(FIN_NUIT) - time();
        echo $d > 0 ? $h(sprintf('%dh %02dmin', intdiv($d, 3600), intdiv($d % 3600, 60))) : 'Terminé'; ?>
      </p>
      <p class="adm-muted" id="countdown-sub">Figeage vendredi 4 décembre à 08h01 · début jeudi 16h39</p>
    </article>

    <article class="adm-card">
      <h2>État du site</h2>
      <ul class="adm-checks">
        <?php foreach ($smoke as [$label, $ok, $detail]): ?>
          <li class="<?= $ok ? 'is-ok' : 'is-ko' ?>"><span aria-hidden="true"><?= $ok ? '✔' : '✖' ?></span> <?= $h($label) ?> <small><?= $h($detail) ?></small></li>
        <?php endforeach; ?>
      </ul>
      <p><a class="adm-btn adm-btn-ghost" href="<?= $h(self_url(['tab' => 'dashboard'])) ?>">Relancer le test</a></p>
    </article>

    <article class="adm-card">
      <h2>Déploiement</h2>
      <?php if (is_array($deploy)): ?>
        <dl class="adm-dl">
          <dt>Déployé le</dt><dd><?= $h($deploy['deployed_at'] ?? '?') ?></dd>
          <dt>Dernier commit</dt><dd><code><?= $h($deploy['commit'] ?? '?') ?></code> <?= $h($deploy['subject'] ?? '') ?></dd>
          <dt>Date du commit</dt><dd><?= $h($deploy['commit_date'] ?? '?') ?></dd>
          <dt>Commits</dt><dd><?= $h($deploy['count'] ?? '?') ?><?= !empty($deploy['dirty']) ? ' · <span class="adm-warn">modifs non commitées déployées</span>' : '' ?></dd>
        </dl>
      <?php else: ?>
        <p class="adm-muted">Pas encore d'information : elle est écrite par <code>bin/deploy.sh</code>.</p>
      <?php endif; ?>
      <p class="adm-muted"><?= is_array($scores) ? count($scores) : 0 ?> score(s) · <?= count($bak) ?> sauvegarde(s)<?= $bak ? ', dernière ' . $h(basename($bak[0])) : '' ?></p>
    </article>
  </section>

  <h2 class="adm-h">Défis et éléments attendus</h2>
  <?php if (!is_array($defis)): ?>
    <div class="adm-flash adm-ko">data/defis.json illisible.</div>
  <?php else: ?>
  <section class="adm-grid">
    <?php foreach ($defis as $i => $d):
        $check = $d['checklist'] ?? [];
        $faits = count(array_filter($check, fn($c) => !empty($c['fait'])));
    ?>
      <form class="adm-card adm-defi<?= empty($d['choisi']) ? ' is-off' : '' ?>" method="post" action="index.php" data-autosubmit>
        <h3><?= $h($d['titre'] ?? '') ?></h3>
        <p class="adm-muted"><?= $h($d['partenaire'] ?? '') ?> · <?= empty($d['choisi']) ? 'non retenu' : 'retenu' ?><?= $check ? ' · ' . $faits . '/' . count($check) : '' ?></p>
        <?php if ($check): ?>
          <progress max="<?= count($check) ?>" value="<?= $faits ?>"></progress>
        <?php endif; ?>
        <ul class="adm-checklist">
          <?php foreach ($check as $k => $c): ?>
            <li><label><input type="checkbox" name="fait[]" value="<?= (int)$k ?>"<?= !empty($c['fait']) ? ' checked' : '' ?>> <?= $h($c['item'] ?? '') ?></label></li>
          <?php endforeach; ?>
        </ul>
        <div class="adm-row">
          <input type="text" name="nouvel" maxlength="300" placeholder="Ajouter un élément attendu…" aria-label="Nouvel élément pour <?= $h($d['titre'] ?? '') ?>">
          <button class="adm-btn" type="submit">Enregistrer</button>
        </div>
        <input type="hidden" name="action" value="checklist">
        <input type="hidden" name="tab" value="dashboard">
        <input type="hidden" name="defi" value="<?= (int)$i ?>">
        <input type="hidden" name="hash" value="<?= $h($defisHash) ?>">
        <input type="hidden" name="csrf" value="<?= $h($csrf) ?>">
      </form>
    <?php endforeach; ?>
  </section>
  <p class="adm-muted">Titre, partenaire, « retenu » et suppression d'éléments : onglet <a href="<?= $h(self_url(['tab' => 'contenus', 'f' => 'defis'])) ?>">Contenus → Défis</a>.</p>
  <?php endif; ?>

<?php elseif ($tab === 'contenus'):
    $f = (string)($_GET['f'] ?? 'quiz');
    if (!array_key_exists($f, STORE_EDITABLE)) {
        $f = 'quiz';
    }
    [$cur, $hash] = store_read($f);
?>
  <div class="adm-split">
    <nav class="adm-files" aria-label="Fichiers">
      <?php foreach (STORE_EDITABLE as $k => $label): ?>
        <a href="<?= $h(self_url(['tab' => 'contenus', 'f' => $k])) ?>"<?= $k === $f ? ' aria-current="page"' : '' ?>><?= $h($label) ?><small>data/<?= $h($k) ?>.json</small></a>
      <?php endforeach; ?>
    </nav>
    <section class="adm-editor">
      <h2><?= $h(STORE_EDITABLE[$f]) ?> <small>data/<?= $h($f) ?>.json</small></h2>
      <?php if ($cur === null): ?>
        <div class="adm-flash adm-ko">Fichier absent ou JSON invalide : correction manuelle nécessaire (aucune écriture possible d'ici).</div>
      <?php else: ?>
        <form method="post" action="index.php" id="editor-form">
          <div id="editor" class="adm-tree" aria-live="polite"></div>
          <details class="adm-raw" id="raw-box">
            <summary>JSON brut (avancé)</summary>
            <textarea name="json" id="raw-json" rows="20" spellcheck="false"><?= $h(store_encode($cur)) ?></textarea>
          </details>
          <script type="application/json" id="editor-doc"><?= json_encode(['schema' => store_schema_for($f, $cur)], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE) ?></script>
          <div class="adm-savebar">
            <button class="adm-btn" type="submit">Enregistrer</button>
            <span class="adm-muted">Validation de forme avant écriture · copie de l'ancienne version dans data/.bak/</span>
          </div>
          <input type="hidden" name="action" value="save">
          <input type="hidden" name="tab" value="contenus">
          <input type="hidden" name="f" value="<?= $h($f) ?>">
          <input type="hidden" name="hash" value="<?= $h($hash) ?>">
          <input type="hidden" name="csrf" value="<?= $h($csrf) ?>">
        </form>
      <?php endif; ?>
    </section>
  </div>

<?php else: /* scores */
    [$rows] = store_read('scores');
    $rows = is_array($rows) ? array_values($rows) : [];
?>
  <h2 class="adm-h">Tableau des scores <small><?= count($rows) ?> / 200</small></h2>
  <?php if (!$rows): ?>
    <p class="adm-muted">Aucun score pour l'instant.</p>
  <?php else: ?>
    <table class="adm-table">
      <thead><tr><th>#</th><th>Pseudo</th><th>Temps</th><th>Date</th><th><span class="sr-only">Action</span></th></tr></thead>
      <tbody>
      <?php foreach ($rows as $i => $r): ?>
        <tr>
          <td><?= $i + 1 ?></td>
          <td><?= $h($r['pseudo'] ?? '') ?></td>
          <td><?= is_int($r['time'] ?? null) ? $h(ms_fmt($r['time'])) : '?' ?></td>
          <td><?= !empty($r['date']) ? $h(date('d/m H:i:s', intdiv((int)$r['date'], 1000))) : '' ?></td>
          <td>
            <form method="post" action="index.php" data-confirm="Supprimer le score de « <?= $h($r['pseudo'] ?? '') ?> » ?">
              <input type="hidden" name="action" value="score_delete">
              <input type="hidden" name="tab" value="scores">
              <input type="hidden" name="i" value="<?= (int)$i ?>">
              <input type="hidden" name="pseudo" value="<?= $h($r['pseudo'] ?? '') ?>">
              <input type="hidden" name="time" value="<?= $h($r['time'] ?? '') ?>">
              <input type="hidden" name="csrf" value="<?= $h($csrf) ?>">
              <button class="adm-btn adm-btn-ko" type="submit">Supprimer</button>
            </form>
          </td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
    <form class="adm-card adm-danger" method="post" action="index.php">
      <h3>Vider le tableau</h3>
      <p class="adm-muted">Supprime tous les scores (une copie part dans data/.bak/). Tapez <strong>VIDER</strong> pour confirmer.</p>
      <div class="adm-row">
        <input type="text" name="confirm" autocomplete="off" aria-label="Confirmation" placeholder="VIDER">
        <button class="adm-btn adm-btn-ko" type="submit">Vider</button>
      </div>
      <input type="hidden" name="action" value="score_purge">
      <input type="hidden" name="tab" value="scores">
      <input type="hidden" name="csrf" value="<?= $h($csrf) ?>">
    </form>
  <?php endif; ?>
<?php endif; ?>
</main>
<script src="admin.js"></script>
</body>
</html>
