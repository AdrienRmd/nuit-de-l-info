# Rapport : validation serveur de l'escape game (R2 §4.1-4.4)

Date : 03/12/2026, ~01h40 (J-0). Travail dans `~/nuit-de-linfo/site/` et `bin/` uniquement. **Rien n'a été écrit dans `/var/www`. Pas de git, pas de MySQL.** HTML, CSS et le commentaire `LUNE-NOIRE` de `jeu.html` (qui fait partie de l'énigme 6) sont intacts.

## 0. En une phrase
Le navigateur n'a plus aucune réponse. `api/verrou.php` valide, distribue les indices, mesure le temps et inscrit le score, et `api/score.php` n'accepte plus d'écriture. Le `curl -d '{"pseudo":"jury","time":1000}'` du R2 §4.1 renvoie maintenant **410**.

## 1. Fichiers

| Fichier | Changement |
|---|---|
| `site/api/verrou.php` | **nouveau** : l'API ci-dessous |
| `site/data/.reponses.json` | **nouveau, privé** : `[{id, answer[], hints[], expl}]` pour les 6 énigmes, extrait de `enigmes.json` sans perte |
| `site/data/enigmes.json` | ne garde que `id, num, cat, titre, story, content, question` |
| `site/js/game.js` | refonte : API serveur, file d'attente hors ligne, repli `EMBARQUE` sans secrets (copie exacte du JSON public) |
| `site/api/score.php` | **lecture seule** : GET (et HEAD sans corps), POST → 410 |
| `site/.htaccess` | refus explicite des fichiers commençant par un point (`<FilesMatch "^\.">`) + `<Files ".reponses.json">`, en plus de la règle de réécriture « segment caché » et du vhost |
| `site/lib/store.php` | fichiers privés (`reponses` → `.reponses.json`, `ratelimit` → `.ratelimit.json`), `store_norm_answer()`, `store_pseudo()`, `store_scores_clean()`, validation métier `reponses`, contrôle de cohérence des ids ; **correction** d'un bug de ma mission précédente : le chemin affiché dans les erreurs de validation était faux, avec des warnings PHP |
| `site/cli.php` | la page `jeu` n'affiche plus d'indices (`&indices=1` supprimé) |
| `site/admin/index.php` | nouvel onglet « Réponses, indices, explications (privé) » ; l'éditeur refuse `answer/hints/expl` dans `enigmes.json` ; tableau de bord : `.reponses.json` → 403, `enigmes.json` sans secrets, ids énigmes ↔ réponses identiques |
| `bin/deploy.sh` | vérifie avant copie que `.reponses.json` existe et que `enigmes.json` est sans secrets ; 5 smoke tests de plus (17 au total) |

## 2. Contrat de l'API `api/verrou.php`

Toutes les requêtes POST doivent remplir ces conditions :
- `Content-Type: application/json` (sinon 415) ;
- corps de 1 Kio au plus (sinon 413) ;
- `Origin` égale à l'hôte si elle est présente, `Sec-Fetch-Site` égal à `same-origin` ou `none` s'il est présent (sinon 403).

Cookie de session `aube_jeu` : `HttpOnly`, `Secure` (dès que la requête est en HTTPS), `SameSite=Strict`, `path=/ndi2026/api/`, 24 h. Les sessions sont rangées dans `sys_get_temp_dir()/aube-sessions`, parce que le nettoyage d'Ubuntu supprime les sessions au bout de 24 min et qu'une partie peut durer la nuit.

| Appel | Réponse |
|---|---|
| `GET` | `{ok, actif, resolus[], indices, vus{id:n}, totaux{id:nb}, textes{id:{hints[] débloqués, expl si résolu}}, ecoule (s), penalite (s), termine, fini}`. Sert à reprendre la partie. Sans cookie, aucune session n'est créée. |
| `HEAD` | 200, corps vide |
| `POST {action:"start"}` | Nouvelle partie (`session_regenerate_id`) : `debut=time()`, `resolus=[]`, `indices=0`. Renvoie l'état. |
| `POST {action:"check", id, reponse}` | Juste : `{ok:true, id, expl, resolus, termine}`. Faux : `{ok:false}`, sans rien d'autre. Id inconnu : 404. Débit dépassé : 429 avec `{attente}` et en-tête `Retry-After`. |
| `POST {action:"indice", id, n}` | `{ok, n, texte, indices, total}`. Le 1er affichage de l'indice n compte +1 (+120 s). Le revoir est gratuit. Il faut demander les indices dans l'ordre (422 sinon), et on n'en obtient plus sur un verrou déjà ouvert (409). |
| `POST {action:"fin", pseudo}` | 201 `{ok, time (ms), penalite, meilleur, rang, scores[top 10]}`. 409 si aucune partie n'est en cours, si les 6 verrous ne sont pas ouverts, ou si le score de cette partie est déjà inscrit. 422 si le pseudo est invalide ou si le temps est inférieur à 60 s. |
| `POST {action:"reset"}` | Abandonne la partie (ajout de ma part : le bouton « Réinitialiser » du jeu doit aussi vider la session, sinon la reprise ramènerait la progression). |

**Normalisation** : identique à l'ancien `norm()` de game.js (NFD sans diacritiques, minuscules, espaces et `' " # ; , _ - .` ignorés), comparaison par `hash_equals`.

**Temps** : `(termine − debut) + 120 × indices`, en secondes, puis × 1000 en ms dans `scores.json`. **Écart volontaire avec la spec** : le chrono s'arrête au **dernier verrou ouvert** (`termine`), et non au moment de l'appel `fin`. Sinon, le temps passé à taper son pseudo serait compté. Le temps reste calculé uniquement par le serveur, la sécurité est la même.

**Garde-fous R2 §4.3** :
- 1 `fin` par partie ;
- `check` limité à **20/min par session** et **40/min par IP**. Le compteur est `data/.ratelimit.json` (IP hachée en sha256, fenêtre glissante, écriture sous `flock`) ;
- plancher de 60 s ;
- dédoublonnage par pseudo, sans tenir compte de la casse : une ligne par pseudo, le meilleur temps est gardé ;
- 200 entrées au plus, triées par temps croissant ;
- écriture via `store_locked` + `store_write_atomic`.

## 3. Comportement de game.js
- **Contrats DOM intacts** : `#verrous #panel #p-* #g-*`, mêmes classes, mêmes libellés. Le seul ajout est un `<p aria-live>` créé dans `#g-win` pour les messages d'inscription du score.
- **Validation** : POST `check`. Pendant la requête, le bouton est désactivé et le message « Vérification… » s'affiche. L'explication n'arrive qu'après une réponse juste.
- **Indices** : POST `indice`, le texte vient du serveur. Les compteurs `#g-hints` et la pénalité suivent les valeurs du serveur.
- **Victoire** : après le 6e verrou, un `GET` récupère le temps figé par le serveur. L'affichage indique « (mesuré par le serveur) ». « Inscrire au tableau » envoie `fin`, et le score affiché est celui que renvoie le serveur, avec le rang.
- **Reprise** : au chargement, `GET` resynchronise verrous, indices, explications et chrono depuis la session. Si la session a expiré, la progression locale est effacée, puisque le serveur ne la garantit plus.
- **Hors ligne (R2 §4.4)** :
  - message : « 📡 Connexion requise pour valider. Votre réponse est gardée et partira au retour du réseau. » ;
  - la réponse est mise en file dans `localStorage` et le verrou affiche « 📡 réponse en attente de réseau » ;
  - la file est renvoyée à l'événement `online`, au chargement et toutes les 20 s. Une réponse refusée au retour du réseau est signalée à la réouverture du verrou ;
  - une partie lancée hors ligne démarre sa session au retour du réseau ;
  - un score inscrit hors ligne est gardé et envoyé au retour du réseau.
- **Tableau des scores** : `GET api/score.php`. En repli, c'est le tableau `localStorage`, avec la mention « Tableau local (hors ligne, non classé) » et « · local » sur chaque ligne.
- **Divers** : avec `prefers-reduced-motion`, le défilement est instantané au lieu de doux. La clé `localStorage` passe à `aube_jeu_v2` (nouveau format) et l'ancienne `aube_jeu_v1` est supprimée. Cela corrige aussi le bug noté dans RAPPORT-extraction §4.3 : le temps gonflait au rechargement d'une partie finie.

## 4. Tests effectués (tous OK)
- `php -l` passe sur tous les `.php`, `node --check js/game.js` aussi, `bash -n bin/deploy.sh` aussi.
- `php -S 127.0.0.1:5182` sur une **copie** de `site/` (scratchpad), pour ne pas écrire de scores ni de compteurs dans le dépôt. Un routeur reproduit les règles du `.htaccess` ; `php -S` seul ne lit pas `.htaccess`. Serveurs arrêtés à la fin.
- `data/.reponses.json` → **403** (routeur local) **et 403 sur la vraie prod Apache** (`curl https://aremond.ovh/ndi2026/data/.reponses.json`, le vhost refuse déjà les fichiers commençant par un point). `.ratelimit.json` → 403. `enigmes.json` : 0 occurrence de `answer/hints/expl`.
- Protocole :
  - erreurs : form-encoded → 415, Origin étrangère → 403, `Sec-Fetch-Site: cross-site` → 403, corps de plus de 1 Kio → 413 ;
  - `HEAD` → 200 avec 0 octet ;
  - POST direct sur `score.php` → **410**.
- Partie avec cookie jar :
  - `start` ; cookie `HttpOnly; SameSite=Strict` vérifié ;
  - mauvaise réponse → `{ok:false}` ; « `  AÜBE `» accepté ;
  - id inconnu → 404 ; indice 2 avant 1 → 422 ; indice 1 → texte, et le revoir est gratuit ; indice sur un verrou résolu → 409 ;
  - `fin` incomplète → 409 ; 6 verrous ouverts → `fin` 201 (120 s : 0 s + 1 indice) ; 2e `fin` → 409.
- Plancher : une partie sans indice finie en 0 s est refusée (422).
- Dédoublonnage : « zoé » avec 241 s ne remplace pas « Zoé » avec 120 s, une seule ligne reste.
- **Force brute** : 25 `check` dans une session donnent 20 × 200 puis 5 × 429, et la bonne réponse elle-même est bloquée pendant la limite (`Retry-After: 60`). 45 `check` **sans cookie** (une nouvelle session à chaque requête) sont bloqués par la limite par IP.
- **Chrome réel (Playwright)**, parcours complet :
  - mauvaise réponse, indice (« Indice (1/2, +2 min) »), bonne réponse + explication ;
  - **réseau coupé** → message et file `[{id:"websec"…}]` ; **réseau rétabli** → « ✔ Réponse validée au retour du réseau » ;
  - rechargement → progression reprise depuis le serveur ;
  - victoire « 02:09 (mesuré par le serveur) », inscription « rang 2 », rechargement → « ✔ Enregistré » ;
  - `game.js` + `enigmes.json` reçus par le navigateur ne contiennent ni réponse ni explication ;
  - seule erreur console : la requête coupée volontairement (`ERR_INTERNET_DISCONNECTED`).
- Admin :
  - les 10 vérifications du tableau de bord passent ;
  - aller-retour sans modification accepté pour `enigmes` et `reponses`, avec la copie `.bak` ;
  - refusés : `answer` remis dans `enigmes.json`, une réponse vide dans `reponses`.
- `deploy.sh` vers une « prod » simulée qui a déjà `data/` avec l'**ancien** `enigmes.json` : le smoke test échoue avec « contient encore les réponses → relancer avec FORCE_DATA=1 ». Avec `FORCE_DATA=1`, les 17 tests passent, après sauvegarde de l'ancienne prod.

## 5. Comment tester (après déploiement)
```bash
U=https://aremond.ovh/ndi2026; A=$U/api/verrou.php; J='Content-Type: application/json'
curl -s -o /dev/null -w '%{http_code}\n' $U/data/.reponses.json          # 403
curl -s -X POST -H "$J" -d '{"pseudo":"jury","time":1000}' $U/api/score.php   # 410
curl -s -c /tmp/cj -b /tmp/cj -X POST -H "$J" -d '{"action":"start"}' $A
curl -s -c /tmp/cj -b /tmp/cj -X POST -H "$J" -d '{"action":"check","id":"crypto","reponse":"nope"}' $A   # {"ok":false}
for i in $(seq 25); do curl -s -o /dev/null -w '%{http_code} ' -c /tmp/cj -b /tmp/cj -X POST -H "$J" \
  -d "{\"action\":\"check\",\"id\":\"network\",\"reponse\":\"$i\"}" $A; done; echo   # … 429
```
Phrase pour la page jury : « Les réponses ne quittent jamais le serveur, le temps est mesuré côté serveur, la validation est limitée en débit (anti-force-brute) et le jeu reste jouable hors ligne avec une file d'attente. »

## 6. Points ouverts (à trancher par l'orchestrateur)
1. **⚠️ Déploiement : `FORCE_DATA=1` obligatoire la prochaine fois.** La prod a déjà un `data/` (copié vers 01h08 par `cp`), avec l'ancien `enigmes.json` qui contient les réponses. Un `bin/deploy.sh` normal conserve le `data/` de prod : le smoke test le signale et sort en code 1. `FORCE_DATA=1` sauvegarde la prod dans `data/.bak/deploy-…/` puis l'écrase, y compris `scores.json`, qui est vide en prod pour l'instant.
   - Au passage, la prod actuelle a un `admin/` **vide** : `cp -r site/*` ne copie pas les fichiers cachés. L'admin renvoie donc 403, sans danger, mais il faut passer par `deploy.sh`.
2. **Dépôt GitHub** :
   - `.reponses.json` est dans `.gitignore`, déjà ajouté par quelqu'un d'autre pendant ma mission. Il n'est donc pas versionné : en garder une copie (les `.bak` de l'admin ou `bin/pull-data.sh`, qui le rapatrie aussi).
   - Les réponses **actuelles** restent lisibles dans l'historique git (`game.js` de c67e2f0 et d6ca86b). Ce n'est grave que si les énigmes ne changent pas : à 16h39, les nouvelles énigmes n'iront que dans `.reponses.json`.
   - `RAPPORT-admin.md` (qui contient le mot de passe admin) **n'est plus** dans le `.gitignore` réécrit.
3. **Limite par IP à 40/min** : toute la salle du hub IUT sort probablement par la même IP. 40 `check`/min partagés, c'est confortable pour une dizaine de joueurs qui jouent normalement, mais ça peut gêner en cas d'affluence. Les constantes `RL_IP` et `RL_SESSION` sont en tête de `verrou.php`. Avec 40/min, une force brute du port à 4 chiffres prend jusqu'à environ 2 h.
4. **Recommencer une partie remet le chrono à zéro.** Quelqu'un qui connaît les réponses (une 2e partie, un complice) peut enchaîner `start` puis 6 `check` en quelques secondes. Le plancher de 60 s limite l'effet, mais un score de 60 à 90 s reste possible. Pour aller plus loin : délai minimal par verrou, ou plancher plus haut.
5. **Énigme 6** : la réponse `LUNE-NOIRE` est dans un commentaire de `jeu.html`, **par conception** (c'est l'énigme). Je n'y ai pas touché.
6. **Adapter les énigmes à 16h39** : dans l'admin, éditer « Énigmes (public) » **et** « Réponses (privé) » avec les **mêmes ids**. Le tableau de bord affiche « Ids énigmes ↔ réponses ». Si un id manque d'un côté, la partie ne peut pas se terminer (`fin` exige tous les ids de `.reponses.json`). Après une refonte, penser à changer la clé `aube_jeu_v2` si des joueurs ont une partie en cours.
7. **Sessions** : avec `PrivateTmp` d'Apache, elles vivent dans le `/tmp` privé du service. Un redémarrage d'Apache les efface et les parties en cours repartent de zéro. C'est acceptable pour une nuit.

VERROU TERMINÉ
