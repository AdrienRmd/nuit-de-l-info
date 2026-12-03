# R3 — Verdict de fin de nuit (03/12/2026, ~02h45)

> Lu : les 7 captures fraîches. Testé **en prod** : `api/verrou.php` de bout en bout (cookie jar), brute-force, accès aux fichiers privés, Origin étrangère. Relu `api/verrou.php` et `docs/07` §6.

---

## 1. Verdict sur les captures

**v1 est sortie du « fait IA ». Verdict définitif : oui.** Elle a une voix (« On ne connaît pas encore le sujet. On a préparé le reste. », « Six verrous. Vous avez la nuit. », « Des chaussettes et un vélo gravel ne se vendent pas avec la même page »), une nav cohérente, une grille propre (escape en 3 × 2), un caméléon qui affiche de vraies données sans emoji. v2 est passée de « démo de studio » à « vitrine de l'équipe », et la brume est recousue (plus de coutures visibles).

### LE truc visible qui coince encore
**La nav mobile** (`shot-v1-accueil-mobile.png`) : « Escape game » est **coupé et passe sur 2 lignes** (« Es / ga ») au bord droit, et la pastille active « Accueil » est anormalement haute à cause de ce retour à la ligne. Rien n'indique qu'on peut faire défiler. C'est le premier écran qu'un juré voit sur son téléphone.
```css
.nav-links a { white-space: nowrap; flex: 0 0 auto; }
.nav-links { mask-image: linear-gradient(to right, #000 85%, transparent); } /* indice de défilement */
```
*(le `#000` d'un masque est un canal alpha, pas une teinte : compatible avec la règle « 0 hex hors `:root` », sinon utiliser `black`)*

### Détails de second rang (5 min au total, à faire après le réveil)
| Où | Reste |
|---|---|
| `jeu.html` | `🔒 cliquer pour ouvrir` sur les 6 verrous (l'emoji a survécu, il est sans doute généré par `game.js`). → « Fermé » / « Ouvert » |
| `boutique` (peau tech) | Kicker « VAN RYSEL **—** VÉLOS HOMME » (cadratin) ; libellés de la fiche technique en minuscules (« nombre de vitesses ») → majuscule initiale via `propre()` ; « nature**?** » sans espace insécable (donnée Decathlon) |
| v2 S3 | Kicker « ÉQUIPE **AUBE** » : AUBE est le nom du projet, pas de l'équipe. À remplacer par le vrai nom à 16h39 |
| v2 S3 (desktop) | Grand vide crème sous le kicker sur la capture : c'est la révélation au scroll, normal. Vérifier juste qu'au clavier (Page Down) le titre apparaît bien |

---

## 2. L'escape en jeu réel : testé en prod

### Résultat : ✅ ça marche de bout en bout

| Test | Attendu | Obtenu |
|---|---|---|
| `start` | session créée, état vierge | 200, `resolus:[]`, `totaux` ok |
| `check` réponse fausse | refus sans fuite | 200 `{"ok":false}`, rien d'autre ✅ |
| `indice` n=1, n=2 | texte + compteur | 200, `indices:1` puis `2` ✅ |
| `indice` n=9 | refus | 422 « Numéro d'indice invalide » ✅ |
| `fin` avant les 6 verrous | refus | 409 ✅ |
| 6 × `check` bonnes réponses | `expl` renvoyée seulement maintenant | 200 + `expl` ✅ |
| `check` « `AUBE  ` » (majuscules + espaces) | normalisé | accepté ✅ |
| `fin` pseudo `mentor-test` | score calculé par le serveur | 201, `time: 241000` (1 s de jeu + 2 × 120 s de pénalité), rang 1 ✅ |
| 2e `fin` sur la même partie | refus | 409 « Score déjà inscrit » ✅ |
| `GET data/.reponses.json` / `.ratelimit.json` | interdit | 403 / 403 ✅ |
| `enigmes.json` public : `answer`/`hints`/`expl` | 0 | 0 ✅ |
| POST avec `Origin: https://evil.example` | refus | 403 ✅ |

### Brute-force
- **Même session, 31 essais sur le verrou 4** : 20 passent, puis **429** dès le 21e ✅ (20/min/session).
- **Rotation de session (nouveau cookie à chaque essai), 30 essais** : 12 passent, puis 429 ✅. La limite IP (40/min) a pris le relais, mes essais précédents comptaient déjà.
- Capacité résiduelle d'un attaquant : 40 essais/min/IP, soit ~2 400/h. Pour un code à 4 chiffres, c'est ~4 h au pire depuis une seule IP. Acceptable pour un jeu, et c'est **mentionnable sur la page jury**.

### ⚠️ Un défaut trouvé (5 min)
**Le plancher de 60 s inclut les pénalités** (`verrou.php:296`) :
```php
$secondes = (($j['termine'] ?? time()) - $j['debut']) + PENALITE_S * $j['indices'];
if ($secondes < PLANCHER_S) …
```
Preuve : ma partie a duré **~1 s réelle** et a été acceptée, parce que 2 indices ajoutent 240 s. Quelqu'un qui connaîtrait les réponses (fuite, ou un joueur qui les partage sur le Discord) passe le plancher en demandant un seul indice. Correction :
```php
$reel = ($j['termine'] ?? time()) - $j['debut'];
if ($reel < PLANCHER_S) out(422, …);
$secondes = $reel + PENALITE_S * $j['indices'];
```

### 🧹 À nettoyer
**Mon score de test `mentor-test` (4:01) est 1er au tableau des scores de prod.** Supprime-le via l'onglet de modération de l'admin. Je n'ai pas le mot de passe et je n'écris pas dans `data/` en direct. Si un agent le fait, c'est via l'admin, pas par `sed` sur le fichier (le verrou `flock` doit être respecté).

---

## 3. Liste de contrôle de l'après-midi (11h → 16h39), dans cet ordre

| # | Créneau | Tâche | Pourquoi à cette place |
|---|---|---|---|
| 1 | 11h00-11h30 | **Vérifs humaines équipe** : inscription sur le hub IUT LCO, **qui est le chef** (seul à inscrire aux défis), comptes activés, tout le monde sur le Discord officiel, **nom d'équipe**, coordonnées pour les lots (e-mail d'équipe). Au réveil : supprimer `mentor-test` (§2) et corriger le plancher | **Bloquant et non rattrapable.** Si l'équipe n'est pas inscrite, il faut le savoir avant que l'IUT ferme les bureaux, pas à 16h39. Tout le reste en dépend (nom d'équipe → v1, v2, mentions légales) |
| 2 | 11h30-11h45 | Nav mobile + détails du §1, puis déploiement + re-capture | 15 min, le dernier défaut visible |
| 3 | 11h45-12h15 | **Fiche d'extraction du sujet** (`docs/08-sujet-2026.md` en modèle) + **grille de choix des défis** pré-notée (5 retenus + 5 réserves, colonnes : critères révélés / coût estimé / déjà prêt ? / jury local ?) | 30 min de préparation qui en font gagner 45 à 16h39, le moment où l'équipe est le plus lente (excitation + lecture à plusieurs). Avant Getlink, parce que la grille peut **déclasser** Getlink si le sujet ne s'y prête pas |
| 4 | 12h15-12h45 | Pause repas | Vraiment |
| 5 | 12h45-14h45 | **Getlink « Traversée sous la Manche »** : service worker (cache des pages, des `data/*.json` et des polices), bouton « Mode traversée » qui simule la coupure, les 5 événements (tremblement **désactivé en reduced-motion**, tunnel = mode plus sombre ou bascule vers un thème clair, EN, FR, activité famille = **le quiz**), file d'attente de l'escape déjà faite | Le plus gros morceau, et le seul qui demande du vrai dev. Les critères sont connus, et c'est le défi de **notre hub**. ⚠️ Le service worker doit **exclure `api/` et `admin/`** du cache (sinon l'escape et l'admin montrent des données périmées) et **passer en `network-first` pour `data/*.json`** (sinon les modifs faites dans l'admin pendant la nuit n'apparaissent pas). Prévoir un `?nosw=1` ou un numéro de version de cache qu'on incrémente à chaque déploiement |
| 6 | 14h45-15h15 | **Page jury** (`jury.html`, hors nav principale, liée depuis le footer) : un bloc par défi avec « comment tester en 30 s ». Escape : « les réponses ne quittent jamais le serveur, le temps est mesuré côté serveur, limite de débit » ; curl : la commande à copier ; Getlink : « cliquez sur Mode traversée » ; Caméléon : lien direct. Plus un accès admin en **lecture seule** pour le jury du sujet | Ne peut s'écrire qu'une fois Getlink fait. Squelette maintenant, remplissage à 05h-07h |
| 7 | 15h15-15h45 | **Storyboard du pitch** (6 plans × 30 s), qui filme, créneau fixé (04h-05h), musique libre de droits téléchargée **en local** | En dernier parce que ça dépend du sujet pour le fond. Seule la forme se prépare |
| 8 | 15h45-16h30 | **Marge + répétition générale** : `bin/deploy.sh` depuis un clone propre, tag `PRE-SUJET`, tout le monde a le Discord ouvert, l'environnement est prêt | Le plan de la nuit commence à 16h00 « équipe prête » |

**Si le temps manque, on coupe dans cet ordre** : 7 (le pitch se storyboarde à 23h) → 6 (squelette seulement) → réduire 5 (service worker + bascule de langue, sans le tremblement). **On ne coupe jamais 1 ni 3.**

---

## 4. Ajustements du plan de nuit (`docs/07` §6)

Le plan est bon. Il a été écrit **avant** l'admin, le contenu en JSON et l'escape côté serveur, ce qui change la répartition du travail. Ajustements :

| Créneau | Plan actuel | Ajustement |
|---|---|---|
| 16h39-16h55 | Lecture complète en groupe | **Inchangé**, mais une personne remplit la fiche d'extraction (§3 #3) **en direct**, pendant que l'ops lance `bin/rescrape-defis.sh` |
| 16h55-17h40 | Cadrage + sélection des défis | Ajouter une **décision explicite à 17h15** : « Le sujet demande-t-il une gestion côté asso ? » Si oui, une entité de plus dans l'admin (même éditeur générique, `data/<entite>.json` + liste blanche dans `lib/store.php`). Si non, on ne touche plus à l'admin de la nuit |
| 17h40-18h10 | Inscription défis + squelette en ligne | Le squelette **existe déjà**. Ce créneau devient : **remplir `content/vitrine.json` (v2) et `data/cause.json` + `data/quiz.json`** via l'admin. À 18h10, le site parle déjà du sujet. C'est 2 h de gagnées par rapport au plan d'origine |
| 18h10-00h30 | Dev MVP | **Séparer les rôles par fichier, pas par page** (règle « un seul écrivain ») : <br>• **contenu** = admin uniquement (aucun commit, les données vivent en prod) ; <br>• **dev sujet** = nouvelles pages/modules dans `site/` ; <br>• **dev défis** = Getlink, curl (`cli.php` doit suivre les nouvelles pages : ajouter chaque nouvelle page à la `RewriteRule` et au rendu texte) ; <br>• **ops** = seul à lancer `bin/deploy.sh` |
| 00h30-01h00 | Bilan mi-nuit | Ajouter **`bin/pull-data.sh`** (ou le bouton d'export de l'admin) : rapatrier `data/` de la prod dans git **à chaque bilan**, pas seulement à la fin. Sinon tout le contenu écrit dans l'admin n'existe qu'en prod, et un mauvais `rsync` peut l'effacer |
| 01h00-05h00 | Dev + défis | Pitch tourné **04h-05h** (heures creuses, salle calme). Le **journal de nuit** de l'a-propos s'alimente au fil de l'eau (1 ligne par événement, par la personne contenu) |
| 05h00-07h00 | Polish | Ajouter : **test complet de l'escape** sur un téléphone en 4G (cookie `SameSite=Strict` + `Secure`, à vérifier hors Wi-Fi de l'IUT) ; **test curl depuis un autre réseau** (exigence explicite du défi) ; remplissage de la page jury ; **purge des scores de test** via l'admin |
| 07h00-07h30 | Dépôt + figeage | Ordre : `pull-data.sh` → commit → `deploy.sh` (gardes anti-placeholder + 17 smoke tests) → tag `FIGEAGE` → dépôt sur nuitdelinfo.com. **Après 07h30 : plus aucune écriture dans l'admin** (le contenu de prod doit être celui du tag) |
| 07h30-08h01 | Marge | Inchangé. Personne ne touche à rien |

**Deux risques nouveaux, propres à l'architecture actuelle :**
1. **La prod contient des données qui ne sont pas dans git** (contenu de l'admin, scores). Parade : `pull-data.sh` à chaque bilan, et `deploy.sh` n'écrase jamais `data/` (déjà le cas, à garder).
2. **Service worker + données éditées en direct** = contenu périmé chez le jury. Parade : `network-first` sur `data/`, version de cache incrémentée par `deploy.sh`, `api/` et `admin/` jamais en cache.

---

## Pour finir
Travail sérieux cette nuit : le site a changé de nature entre R1 et R3, et l'escape est maintenant vraiment sécurisé, avec des preuves. Il reste 1 défaut visible (nav mobile), 1 correctif de 5 min (plancher) et 1 nettoyage (`mentor-test`). Va dormir.

R3 TERMINÉ
