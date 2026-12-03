<?php
/* Mesure d'audience MAISON — compteurs agrégés, aucune donnée personnelle.
 *
 * Ce qui est stocké (data/.audience.json, privé ; lecture publique via api/stats.php) :
 *   { "v": 1, "depuis": "AAAA-MM-JJ", "jours": { "AAAA-MM-JJ": { "<page>": <entier>, … }, … } }
 * C'est TOUT : ni IP (même hachée), ni cookie, ni identifiant, ni user-agent, ni référent,
 * ni heure précise. Une vue = +1 sur le couple (jour, page). On ne peut donc ni suivre
 * un visiteur ni le reconnaître d'une page à l'autre.
 *
 * Consentement : le navigateur n'appelle api/audience.php QUE si le visiteur a cliqué
 * « Accepter » dans le bandeau (src/lib/audience.js, choix gardé en localStorage
 * « aube.audience »). Refus ou absence de choix → aucune requête, aucun comptage.
 *
 * Conservation : jours de plus de AUDIENCE_JOURS_MAX (13 mois) purgés à chaque écriture. */

declare(strict_types=1);
require_once __DIR__ . '/store.php';

/* Liste blanche = data-page des pages du site (aucun nom libre venant du client). */
const AUDIENCE_PAGES = [
    'accueil'   => 'Accueil',
    'jeu'       => 'Escape game',
    'quiz'      => 'Quiz',
    'boutique'  => 'Caméléon (boutique)',
    'equipe'    => 'L\'équipe',
    'asso'      => 'L\'association (AEIC)',
    'mentions'  => 'Mentions légales et confidentialité',
    'jury'      => 'Espace jury',
    'traversee' => 'Mode traversée',
    'connexion' => 'Connexion',
    'espace'    => 'Espace joueur',
    'cyber'     => 'Cyber Escape',
    'stats'     => 'Statistiques',
];
const AUDIENCE_JOURS_MAX = 396;        // ≈ 13 mois
const AUDIENCE_PLAFOND_JOUR = 100000;  // par page et par jour : borne l'effet d'un abus

function audience_vide(): array
{
    return ['v' => 1, 'depuis' => date('Y-m-d'), 'jours' => []];
}

/* Lecture normalisée (fichier absent / cassé → structure vide ; clés inconnues ignorées). */
function audience_lire(): array
{
    [$d] = store_read('audience');
    if (!is_array($d) || !is_array($d['jours'] ?? null)) {
        return audience_vide();
    }
    $out = ['v' => 1, 'depuis' => is_string($d['depuis'] ?? null) ? $d['depuis'] : date('Y-m-d'), 'jours' => []];
    foreach ($d['jours'] as $jour => $pages) {
        if (!is_string($jour) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $jour) || !is_array($pages)) {
            continue;
        }
        foreach ($pages as $p => $n) {
            if (isset(AUDIENCE_PAGES[$p]) && is_int($n) && $n > 0) {
                $out['jours'][$jour][$p] = $n;
            }
        }
    }
    ksort($out['jours']);
    return $out;
}

/* +1 sur (aujourd'hui, $page). Renvoie le nouveau total du jour pour la page. */
function audience_compter(string $page): int
{
    if (!isset(AUDIENCE_PAGES[$page])) {
        throw new InvalidArgumentException('Page hors liste');
    }
    return store_locked(function () use ($page) {
        $d = audience_lire();
        $jour = date('Y-m-d');
        $n = min(AUDIENCE_PLAFOND_JOUR, ($d['jours'][$jour][$page] ?? 0) + 1);
        $d['jours'][$jour][$page] = $n;
        $limite = date('Y-m-d', strtotime('-' . AUDIENCE_JOURS_MAX . ' days'));
        foreach (array_keys($d['jours']) as $j) {
            if ($j < $limite) {
                unset($d['jours'][$j]);
            }
        }
        if ($d['depuis'] < $limite) {
            $d['depuis'] = $limite;
        }
        store_write_atomic('audience', $d);
        return $n;
    });
}

/* Vue publique (api/stats.php, cli) : totaux par page, par jour, aujourd'hui. */
function audience_stats(): array
{
    $d = audience_lire();
    $parPage = array_fill_keys(array_keys(AUDIENCE_PAGES), 0);
    $jours = [];
    $total = 0;
    foreach ($d['jours'] as $jour => $pages) {
        $t = array_sum($pages);
        $total += $t;
        foreach ($pages as $p => $n) {
            $parPage[$p] += $n;
        }
        $jours[] = ['jour' => $jour, 'total' => $t, 'pages' => $pages];
    }
    $auj = date('Y-m-d');
    return [
        'site' => 'https://aremond.ovh/ndi2026/',
        'mesure' => 'Pages vues, comptées seulement après « Accepter » dans le bandeau. Compteur maison : aucune IP, aucun cookie, aucun identifiant ; agrégats jour × page.',
        'measure' => 'Page views, counted only after "Accept" in the banner. Home-made counter: no IP, no cookie, no identifier; day × page aggregates.',
        'fuseau' => 'Europe/Paris',
        'depuis' => $d['depuis'],
        'maj' => date('c'),
        'total' => $total,
        'aujourdhui' => ['jour' => $auj, 'total' => array_sum($d['jours'][$auj] ?? []), 'pages' => (object) ($d['jours'][$auj] ?? [])],
        'pages' => array_map(fn($k, $lib) => ['page' => $k, 'libelle' => $lib, 'vues' => $parPage[$k]], array_keys(AUDIENCE_PAGES), AUDIENCE_PAGES),
        'jours' => array_reverse($jours), // plus récent d'abord
        'conservation_jours' => AUDIENCE_JOURS_MAX,
    ];
}
