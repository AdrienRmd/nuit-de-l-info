# R2 — Revue mentor (03/12/2026, ~02h15)

> J'ai regardé les 7 captures fournies, puis j'ai refait **mes propres rendus de la prod** avec Playwright (`/tmp/claude-1000/r2/*.png` : boutique desktop et mobile, jeu mobile, a-propos, v2 haut / éditorial / nuit). J'ai relu tous les `site/*.html`, `js/game.js`, `api/score.php`, `lib/store.php`, `.htaccess` et `admin/.htaccess`, et testé `curl` sur la prod.

## ⏰ D'abord, l'horloge

Le brief dit « ~01h45, figeage 08h01 ». **Le figeage est vendredi 08h01, pas ce matin.** Le sujet tombe **aujourd'hui jeudi à 16h39**. Il reste donc environ 14h30 avant le lancement, puis 15h22 de nuit blanche.
→ Les « 3 prochaines heures » (§3) doivent se terminer par **dormir**. Une équipe qui arrive à 16h39 après une nuit blanche perd plus que tout ce qu'on peut préparer maintenant.

---

## 1. Les captures

### 1.1 v1 sort-elle du « fait IA » ? **Oui, en grande partie.**
L'accueil est méconnaissable, et en mieux. Le H1 en Fraunces (« On ne connaît pas encore le sujet. On a préparé le reste. ») a une voix, il n'y a plus de méta-discours, les 3 cartes sont sobres et utiles, la topbar est factuelle. Le jeu a un vrai ton. **Ce qui fait encore « IA » : des incohérences et des trous, plus des tics de rédaction.**

### 1.2 Défauts visibles, par gravité

| # | Gravité | Où | Constat | Correction |
|---|---|---|---|---|
| V1 | **Haute** | `jeu.html`, `boutique.html` | **La nav et le footer n'ont pas été mis à jour** : « Découvrir / Cyber Escape » et « Équipe — IUT du Littoral » ici, « Quiz / Escape game » et « fait à Calais » ailleurs. Le jury change de page et le menu change de noms : c'est exactement l'effet « assemblé par morceaux » | Copier la nav et le footer de `index.html` dans les 2 pages. Idéalement, les injecter depuis `app.js` (une seule source) |
| V2 | **Haute** | `a-propos.html` (rendu prod) | La page est **à moitié vide** : deux sections avec un titre, une phrase, puis du vide. Le texte « (complétez via l'admin) » et « Alimenté depuis l'admin, au fil de la nuit » est **visible du public**. C'est le méta-discours du R1 qui revient par la porte de l'admin | **Règle : une donnée vide = un bloc absent.** Si `membres` est vide, on masque la grille. Si `journal` n'a qu'une entrée, on ne montre que cette ligne. Jamais le mot « admin » côté public. Avant 16h39, mettre au moins le journal de la préparation (vrai : « 02/12 23h35 recherche sur les 33 défis », « 03/12 01h00 le site arrête de parler comme une IA »…) |
| V3 | **Haute** | Mobile 390 px, toutes les pages v1 | **La nav passe sur 2 lignes (accueil) ou 3 lignes (jeu)** et mange 135 px avant le contenu, plus la topbar sur 2 lignes. Le compte à rebours casse en 3 + 1 (« secondes » seul sur sa ligne) | Nav mobile : `.nav-links { overflow-x:auto; flex-wrap:nowrap; scrollbar-width:none }` (défilement horizontal, le plus simple) ; topbar en une ligne (masquer le 1er `span` sous 480 px) ; compte à rebours `grid-template-columns: repeat(4, 1fr)` avec des cellules plus étroites sur mobile |
| V4 | Moyenne | v2, section 1 | Au chargement, **le H1 est gris clair sur crème** pendant plus de 1,5 s (révélation trop lente ; mesuré : la couleur finale `#191d29` arrive bien, mais tard). Le jury voit d'abord un titre délavé | Révélation du 1er écran en ≤ 500 ms, ou pas d'animation du tout sur le H1 du haut de page (l'œil doit lire tout de suite) |
| V5 | Moyenne | v2, section 2 (marquee) | **La brume a des coutures verticales visibles** : rectangles plus clairs ou plus sombres à bords droits (desktop vers x ≈ 690, 783-1013, 1092 ; mobile vers x ≈ 217 et 267). On dirait un bug d'affichage, ce qui gâche la plus belle section | Vérifier la largeur des canvas de brume (les tuiles ne se raccordent pas, ou le canvas est plus étroit que la section), et adoucir les bords horizontaux avec un `mask-image: linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)` |
| V6 | Moyenne | v2, section 3 (éditorial) | **Les blobs dégradés bleu-violet et orange sont le cliché visuel n°1 des landings générées** (« AI gradient blob »). Ils annulent l'effort de dé-IA-isation. Gros vide à droite au-dessus du texte | Remplacer les 3 formes par **une photo de l'équipe dans la salle** prise à 16h30 (masque organique conservé, c'est joli sur une photo), ou une seule forme unie. En attendant : `nbFormes: 1` et une couleur pleine |
| V7 | Moyenne | v2 → v1 | Le bouton de l'éditorial (« une nuit, une asso, une appli ») mène au **Caméléon**, qui est un défi Decathlon et pas « l'appli de l'asso ». Rupture de récit | Le pointer vers l'accueil v1 (ou le quiz). Le Caméléon a sa place dans la nav de S5 |
| V8 | Basse | v2, S5 | Nav en bas de la scène : « Cyber Escape » alors que v1 dit maintenant « Escape game » ; « Accueil » est ambigu (accueil de v1 ? haut de v2 ?) | Mêmes libellés qu'en v1 ; « Accueil » → « L'appli » |
| V9 | Basse | v2, points de nav | Sur les sections crème, les points de navigation (cercles clairs) sont presque invisibles | Contour en `var(--bg)` à 50 % sur les sections claires (classe sur le `body` selon la section active) |
| V10 | Basse | `boutique` (peau simple) | Données Decathlon brutes non nettoyées : « hautes **rs 100** » (casse), « joueur de tennis **DEBUTANT** », « coton **,** » ; restes d'emojis 💛 et 👤 dans `produits.js` | Petite fonction `propre()` : capitalisation des noms de modèle, `DEBUTANT` → « débutant », espace avant virgule supprimée. Remplacer 💛/👤 par rien ou un pictogramme SVG |
| V11 | Basse | `jeu` | `▶ Lancer la mission` / `↻ Réinitialiser` / `🔒 cliquer pour ouvrir` : glyphes restants. Grille 4 + 2 avec la carte 2 désalignée (son titre tient sur 2 lignes et les autres sont centrées verticalement) | Retirer ▶ ↻ 🔒 ; « cliquer pour ouvrir » → « fermé » / « ouvert » ; grille en `repeat(3, 1fr)` et `align-items: start` |

✅ **Fausse alerte dans tes captures** : `shot-v1-boutique-*.png` (01h10) montrent la vignette du bouton affichée sur 1 000 px. Mon rendu actuel est correct (vignettes de 34 px) : la règle CSS est arrivée après la capture. **Re-capture toujours après le dernier déploiement**, sinon on corrige des bugs qui n'existent plus.

---

## 2. Les textes : tics restants

Relevé par fichier (texte rendu, balises retirées) :

| Fichier | Reste | Proposition |
|---|---|---|
| `boutique.html` | **La triade du R1 est toujours là** : « ni la même interface, ni le même discours, ni les mêmes fonctionnalités » (en gras, en plus) | « Une paire de chaussettes à 8 € et un vélo gravel à 1 500 € ne se vendent pas avec la même page. Changez de produit : la page change avec. » (prix à prendre dans le JSON, ou les retirer) |
| `boutique.html` | Pied : « Données : JSON Decathlon fourni pour le défi (...) **—** enrichissable librement » | « Données : le JSON fourni par Decathlon pour le défi (lien). » La fin est du remplissage |
| `boutique.html`, `jeu.html` | Footer « Équipe **—** IUT du Littoral Côte d'Opale » | Le footer commun (V1) |
| `index.html` | « Des chaussettes de tennis au vélo gravel : la fiche produit lit ses données et choisit son interface. **Pourquoi, est affiché.** » | Faute de syntaxe. « … et choisit son interface, en affichant pourquoi. » |
| `index.html` | « Le format ne changera pas, les questions porteront sur la cause du partenaire. » | Encore du méta (acceptable jusqu'à 16h39). **À remplacer à 16h39** par le thème réel |
| `index.html`, `mentions-legales.html` | « Équipe : à compléter cette nuit », « à compléter pendant la nuit (adresse e-mail de l'équipe) » | Même règle que V2 : vide = absent. **Avant figeage : `grep -rn "compléter\|admin\|TODO" site/*.html site/data/` doit renvoyer 0 ligne côté public** (à mettre dans `bin/deploy.sh` en garde bloquante) |
| `a-propos.html` | « On vise **bien**. » | Sonne faux. « On vise plus haut. » ou « Cette année, on vise la première. » |
| `a-propos.html` | « Le nom, on le choisit en début de nuit. » | Bien, ça a une voix. À garder jusqu'à 16h39, puis le nom |
| `jeu.html` | « Revoir le quiz de sensibilisation → » | « Faire le quiz » (on ne le « revoit » pas forcément, et « sensibilisation », c'est du jargon de dossier) |
| `game.js` | « Aucun score enregistré **—** soyez la première légende. » | « Personne n'a encore fini. Le premier nom s'écrit ici. » |
| `mentions-legales.html` | « Transparence : le socle technique… préparé avec l'aide d'assistants IA ; le sujet, les contenus et les choix de la nuit sont ceux de l'équipe. » | **Très bien**, honnête et à sa place. Ne rien changer |

**Cadratins** : il en reste dans le texte public (boutique ×2, jeu ×1 footer, game.js), et beaucoup dans `data/enigmes.json` (« Il est court **—** et visiblement… »). Dans la narration du jeu, c'est tolérable (style polar). Partout ailleurs : `grep -n "—" site/*.html site/js/*.js` et passe manuelle.

---

## 3. Priorités des 3 prochaines heures (02h15 → ~05h15, puis dodo)

Ordre strict. Ce qui a une ⚠️ est **bloquant pour la sécurité ou la nuit**.

| # | Durée | Tâche | Pourquoi maintenant |
|---|---|---|---|
| 1 | 5 min | ⚠️ **Créer `.gitignore` à la racine** : `site/admin/.htpasswd`, `site/data/.bak/`, `site/data/.write.lock`, `vitrine/*.mjs` (scripts de debug), `.env` | `site/admin/.htpasswd` est **non suivi mais pas ignoré**. Au prochain `git add -A`, le hash part sur GitHub. Le dépôt n'a pas de `.gitignore` racine |
| 2 | 45 min | ⚠️ **Escape game : sortir les réponses du client** (cf. §4.1) | **Les 6 réponses sont en clair dans `data/enigmes.json` (servi en 200) et dans `game.js`.** Le jury d'un défi *cybersécurité* ouvre l'onglet Réseau en premier. Aujourd'hui, l'escape se résout en 10 secondes sans jouer, et c'est le défi qu'on considère comme « déjà fait » |
| 3 | 20 min | **Finir `bin/deploy.sh`** avec 3 gardes : (a) `rsync` **sans `--delete`** et **en excluant `data/scores.json` et `data/.bak/`** (sinon chaque déploiement remet le tableau des scores à `[]` et écrase les modifs faites dans l'admin), (b) le `grep` anti-placeholder du §2, (c) un smoke test `curl -sL` (doit renvoyer du `text/plain`) + navigateur (`text/html`) | Aujourd'hui `curl -sL https://aremond.ovh/ndi2026/` renvoie encore le HTML : le `.htaccess` n'est pas en prod. Normal, c'est en cours, mais à vérifier en fin de déploiement |
| 4 | 30 min | **V1 + V3 (nav/footer uniques + nav mobile)** | C'est le défaut que le jury voit en 2 clics, sur téléphone comme sur ordi |
| 5 | 20 min | **V2 (blocs vides = absents) + textes du §2** | Fin du méta-discours visible |
| 6 | 20 min | **V5 (coutures de brume) + V4 (révélation du H1) + V6 (`nbFormes:1`, couleur unie)** puis rebuild de v2 | Les 3 défauts visibles de v2 |
| 7 | 15 min | **Re-capture de tout après déploiement** (desktop + 390 px), puis commit | Pour le R3 et pour ne plus corriger d'anciens bugs |
| — | **Stop** | **Dormir.** Réveil vers 11h-12h, test des 5 points du R1 §3 restants l'après-midi (Getlink offline, page jury, fiche d'extraction du sujet, pitch) | Le Getlink et la page jury se préparent mieux reposé, et ne dépendent pas de cette nuit |

**À ne PAS faire cette nuit** : de nouvelles sections v2, refaire l'admin plus beau, du code-split three.js. Rien de tout ça ne change la note.

---

## 4. Le tableau des scores partagé : revue de l'API

### 4.1 Le vrai problème n'est pas dans `score.php`, il est dans le modèle de confiance

`score.php` est **propre sur la forme** : validation stricte, `flock` + écriture atomique, liste blanche des fichiers, contrôle d'Origin, `Content-Type: application/json` imposé, corps limité à 1 Kio, échappement du pseudo à l'affichage (`escapeHtml` dans `game.js`). Bon travail.

**Mais le serveur croit le client sur parole**, et dans un défi cyber c'est la première chose qu'un juré va tester :

```
curl -X POST -H 'Content-Type: application/json' \
     -d '{"pseudo":"jury","time":1000}' https://aremond.ovh/ndi2026/api/score.php
```
→ 1re place en 1 seconde, sans jouer. Plus besoin d'ailleurs : les réponses sont dans `data/enigmes.json`.

### 4.2 Le design que je recommande : une seule API qui règle les deux problèmes

**`api/verrou.php`, avec une session PHP côté serveur** (cookie `HttpOnly; Secure; SameSite=Strict`) :

| Appel | Effet serveur |
|---|---|
| `POST {action:"start"}` | Nouvelle session : `debut = time()`, `resolus = []`, `indices = 0` |
| `POST {action:"check", id, reponse}` | Normalise (minuscules, sans accents, trim) et compare au **fichier de réponses privé** (`lib/reponses.php` ou `data/.reponses.json`, refusé par le `.htaccess` grâce à la règle « segment caché »). Si c'est juste : ajoute `id` à `resolus` et **renvoie `expl`** (l'explication contient elle aussi la réponse, elle ne doit pas partir avant) |
| `POST {action:"indice", id, n}` | Renvoie l'indice n, `indices++` (la pénalité est comptée côté serveur) |
| `POST {action:"fin", pseudo}` | N'accepte que si `resolus` contient les 6 ids. **Le temps est calculé par le serveur** : `time() - debut + 120 × indices`. Écrit dans `scores.json` (le code d'écriture de `score.php` se réutilise tel quel) |

Ce qu'on retire du client : `answer`, `hints` et `expl` de `data/enigmes.json` et du repli `EMBARQUE` de `game.js`. Le JSON public garde `id / num / cat / titre / story / content / question`.

**Coût** : ~45 min (le stockage et la validation existent déjà dans `lib/store.php`). **Gain** : l'escape devient *réellement* sécurisé. C'est un argument que le jury Aman Technologies voit, et tu peux l'écrire sur la page jury (« les réponses ne quittent jamais le serveur, le temps est mesuré côté serveur »).

### 4.3 Garde-fous complémentaires (10 min)
- **Limite de débit** : 1 `fin` par session, et au plus ~20 `check` par minute et par IP (fichier compteur à côté de `scores.json`, haché). Sinon un juré peut brute-forcer le verrou 4 (port, 5 chiffres) avec 65 535 requêtes.
- **`SCORE_MIN_MS` = 1 s, c'est trop bas** : avec le temps calculé par le serveur, ça devient moins critique, mais mets un plancher réaliste (~60 s).
- **200 entrées max, triées par temps** : OK. Ajoute un **dédoublonnage par pseudo** (on garde le meilleur temps), sinon un même joueur occupe tout le podium.
- `HEAD` renvoie un corps : sans gravité, mais `if ($method==='HEAD') exit;` après les en-têtes.
- Aucun `Access-Control-*` : correct, on reste en same-origin.

### 4.4 Tension avec le défi Getlink (hors ligne)
Une vérification côté serveur ne marche pas **hors connexion**. Deux options :
- **Recommandée** : en mode « traversée », l'activité famille est le **quiz** (100 % local, aucun enjeu de triche). L'escape affiche « Connexion requise pour valider. Vos réponses sont gardées et partiront au retour du réseau » (file d'attente dans `localStorage`, renvoyée au retour en ligne). C'est **pile** le critère Getlink « clarté des messages / reprise ».
- Repli : en hors ligne, validation locale par hash SHA-256 salé (`crypto.subtle`), score marqué « hors ligne, non classé ».

---

## 5. Points de sécurité relevés en passant
- ✅ `admin/.htaccess` : Basic Auth + `X-Frame-Options DENY` + `no-store`. Bien. Vérifie que `admin/index.php` exige aussi un **jeton CSRF** sur chaque POST (Basic Auth seul ne protège pas du CSRF : le navigateur renvoie automatiquement les identifiants).
- ✅ `.htaccess` racine : refus des segments cachés, `Vary: User-Agent, Accept`. Bien. Le `RewriteCond %{HTTP_ACCEPT} !text/html` enverra aussi la version texte aux **robots** et aux aperçus de liens (Discord, Slack) qui n'envoient pas `text/html` : l'aperçu du lien collé sur le Discord de la Nuit montrera du texte brut. Teste le collage du lien dans Discord une fois déployé ; si c'est moche, restreins la règle au seul User-Agent.
- `.htpasswd` dans le webroot : refusé par le vhost, donc acceptable, mais le placer hors de `/var/www` (ex. `/etc/apache2/ndi2026.htpasswd`) est plus sûr. **Attention, c'est de la zone sudo** : décision d'Adrien, pas d'un agent.

---

## Pour le R3, apporte-moi
1. Les re-captures après déploiement (desktop + 390 px) : accueil, jeu, a-propos, v2 S2 et S3.
2. `curl -sL https://aremond.ovh/ndi2026/ | head -40` et `curl -s https://aremond.ovh/ndi2026/data/enigmes.json | grep -c answer` (attendu : **0**).
3. La sortie de `bin/deploy.sh` (gardes comprises).
4. Après 16h39 : le sujet. Le R3 servira à cadrer la nuit.

R2 TERMINÉ
