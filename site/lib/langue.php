<?php
/* Langue des réponses API (bascule FR | EN du site).
 *
 * Le front ajoute ?lang=en à ses appels api/*.php quand le visiteur lit en anglais.
 * Le français reste la langue source et par défaut : cli.php, l'admin et tout appel
 * sans ?lang=en (curl du jury compris) reçoivent exactement les textes d'avant.
 *
 *   aube_langue()          → 'en' | 'fr'
 *   aube_localiser($x)     → données (ex. entrée de .reponses.json) avec la surcouche
 *                            « en » fusionnée si anglais ; la clé « en » n'est jamais renvoyée
 *   aube_sortie($body)     → traduit les champs de MESSAGE d'une réponse JSON
 *                            (error, detail, nom de niveau, niveau) ; jamais un pseudo
 */
declare(strict_types=1);

function aube_langue(): string
{
    return (($_GET['lang'] ?? '') === 'en') ? 'en' : 'fr';
}

/* fusion de la surcouche « en » (même forme, partielle) ; listes : élément par élément */
function aube_fusion_en($fr, $en)
{
    if (is_array($fr) && is_array($en)) {
        if (array_is_list($fr) && array_is_list($en)) {
            foreach ($fr as $i => $v) {
                if (array_key_exists($i, $en) && $en[$i] !== null) {
                    $fr[$i] = aube_fusion_en($v, $en[$i]);
                }
            }
            return $fr;
        }
        foreach ($en as $k => $v) {
            $fr[$k] = array_key_exists($k, $fr) ? aube_fusion_en($fr[$k], $v) : $v;
        }
        return $fr;
    }
    return (gettype($fr) === gettype($en) || $fr === null) ? $en : $fr;
}

function aube_localiser($x, ?string $l = null)
{
    $l ??= aube_langue();
    if (!is_array($x)) {
        return $x;
    }
    $en = (!array_is_list($x) && is_array($x['en'] ?? null)) ? $x['en'] : null;
    unset($x['en']);
    foreach ($x as $k => $v) {
        $x[$k] = aube_localiser($v, $l);
    }
    return ($l === 'en' && $en !== null) ? aube_fusion_en($x, $en) : $x;
}

/* Messages serveur FR → EN. Clés exactes, puis motifs (valeurs variables). */
const AUBE_EN = [
    // communs
    'Méthode non autorisée' => 'Method not allowed',
    'Origine refusée' => 'Origin refused',
    'Requête inter-sites refusée' => 'Cross-site request refused',
    'Content-Type application/json attendu' => 'Content-Type application/json expected',
    'Corps trop volumineux (1 Kio max)' => 'Body too large (1 KiB max)',
    'JSON invalide' => 'Invalid JSON',
    'Objet {action, …} attendu' => 'Object {action, …} expected',
    'Action inconnue' => 'Unknown action',
    'Erreur serveur' => 'Server error',
    // escape game (api/verrou.php)
    'Jeu indisponible (réponses absentes côté serveur)' => 'Game unavailable (answers missing on the server)',
    'Énigme inconnue' => 'Unknown puzzle',
    'Réponse invalide' => 'Invalid answer',
    'Trop de tentatives : patientez avant de réessayer.' => 'Too many attempts: wait before trying again.',
    'Numéro d\'indice invalide' => 'Invalid hint number',
    'Verrou déjà ouvert : plus besoin d\'indice' => 'Lock already open: no hint needed',
    'Les indices se débloquent dans l\'ordre' => 'Hints unlock in order',
    'Aucune partie en cours' => 'No game in progress',
    'Score déjà inscrit pour cette partie' => 'Score already recorded for this game',
    'Les six verrous ne sont pas tous ouverts' => 'Not all six locks are open',
    'Pseudo invalide (1-20 caractères : lettres, chiffres, espace . _ -)' => 'Invalid name (1-20 characters: letters, digits, space . _ -)',
    // espace joueur (api/joueur.php)
    'Pseudo ou mot de passe incorrect.' => 'Wrong name or password.',
    'Pseudo : 3 à 30 caractères (lettres, chiffres, espace . _ -), en commençant par une lettre ou un chiffre.' => 'Name: 3 to 30 characters (letters, digits, space . _ -), starting with a letter or a digit.',
    'Mot de passe : 10 caractères au moins (72 octets au plus).' => 'Password: at least 10 characters (72 bytes at most).',
    'Adresse e-mail invalide (ou laissez le champ vide).' => 'Invalid email address (or leave the field empty).',
    'Ce pseudo est déjà pris.' => 'This name is already taken.',
    'Inscriptions complètes pour cette nuit.' => 'Sign-ups are full for tonight.',
    'Connectez-vous pour gagner de l\'XP.' => 'Sign in to earn XP.',
    'Quiz indisponible côté serveur.' => 'Quiz unavailable on the server.',
    'Les questions ont changé entre-temps : rechargez le quiz.' => 'The questions changed in the meantime: reload the quiz.',
    'Réponses invalides.' => 'Invalid answers.',
    'Session expirée : reconnectez-vous.' => 'Session expired: sign in again.',
    'Mot de passe incorrect.' => 'Wrong password.',
    // guide du musée (api/llm.php)
    'Corps trop volumineux (4 Kio max)' => 'Body too large (4 KiB max)',
    'Objet {question, …} attendu' => 'Object {question, …} expected',
    'Question vide ou trop longue (500 caractères max)' => 'Question empty or too long (500 characters max)',
    'Trop de questions : patientez un instant.' => 'Too many questions: please wait a moment.',
    'Le guide est indisponible pour le moment.' => 'The guide is unavailable right now.',
    'Le guide n\'a pas trouvé de réponse.' => 'The guide could not find an answer.',
    // historique (stocké en français dans data/.joueurs.json)
    'Compte créé' => 'Account created',
    // niveaux (lib/joueur.php JOUEUR_NIVEAUX)
    'Nuit' => 'Night',
    'Veille' => 'Watch',
    'Lueur' => 'Glimmer',
    'Aurore' => 'Daybreak',
    'Aube' => 'Dawn',
    'Lever' => 'Sunrise',
];
const AUBE_EN_MOTIFS = [
    '/^Temps non crédible \(moins de (\d+) s\) : score refusé$/u' => 'Time not credible (under $1 s): score rejected',
    '/^Trop de tentatives\. Réessayez dans (\d+) s\.$/u' => 'Too many attempts. Try again in $1 s.',
    '/^Un instant : quiz envoyé il y a moins de (\d+) s\.$/u' => 'One moment: quiz sent less than $1 s ago.',
    '/^Quiz : (\d+)\/(\d+) \(questions déjà acquises\)$/u' => 'Quiz: $1/$2 (questions already earned)',
    '/^Quiz : (\d+)\/(\d+)$/u' => 'Quiz: $1/$2',
    '/^Escape game en ([\d:h ]+) \(XP déjà créditée il y a moins de 10 min\)$/u' => 'Escape game in $1 (XP already credited less than 10 min ago)',
    '/^Escape game en ([\d:h ]+) · top 10 \((\d+)(?:re|e)\)$/u' => 'Escape game in $1 · top 10 (#$2)',
    '/^Escape game en ([\d:h ]+)$/u' => 'Escape game in $1',
];

function aube_en(string $fr): string
{
    if (isset(AUBE_EN[$fr])) {
        return AUBE_EN[$fr];
    }
    foreach (AUBE_EN_MOTIFS as $re => $rempl) {
        if (preg_match($re, $fr)) {
            return (string)preg_replace($re, $rempl, $fr);
        }
    }
    return $fr;
}

/* champs de message traduits ; les autres (pseudo, ids…) jamais */
function aube_sortie(array $body): array
{
    if (aube_langue() !== 'en') {
        return $body;
    }
    $f = function ($v, $k) use (&$f) {
        if (is_array($v)) {
            foreach ($v as $kk => $vv) {
                $v[$kk] = $f($vv, $kk);
            }
            return $v;
        }
        return (is_string($v) && in_array($k, ['error', 'detail', 'nom', 'niveau'], true)) ? aube_en($v) : $v;
    };
    return $f($body, '');
}
