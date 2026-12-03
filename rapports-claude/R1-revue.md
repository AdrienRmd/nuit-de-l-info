# R1 — Revue mentor (03/12/2026, ~02h00, J-0)

> Sources lues : `site/*.html`, `site/js/{quiz,game,produits,countdown,app}.js`, `site/css/style.css`, `vitrine/{README,RAPPORT-*}.md`, `vitrine/src/config.js`, `vitrine/index.html`, `docs/00,01,07,08`, défis Getlink et curl-moi ça (`docs/02`), config Apache du VPS.
> Ton : franc, comme demandé. Je classe par rentabilité, pas par politesse.

---

## 0. Le constat en 5 lignes

1. **v1 ne s'adresse pas à un utilisateur, elle parle d'elle-même au jury.** Elle décrit ce qu'elle *fera* (« bloc prêt à recevoir », « formulaire prêt à brancher », « le jury évalue aussi… »). Le premier signal « IA » est là, avant même les emojis.
2. **v2, c'est une démo d'effets avec du faux contenu de studio** (« Maison éditoriale », « âmes insaisissables », « 12 collections éphémères »). Techniquement solide, mais elle ne raconte rien sur la Nuit, ni sur l'équipe, ni sur la cause.
3. **Deux marques coexistent** : v1 en polices système + Tokyo Night, v2 en Fraunces/Space Grotesk + crème + N&B + glitch. Le jury ne doit voir **qu'un seul produit, à une seule URL**.
4. **Rien n'a été vu dans un vrai navigateur** : les 5 RAPPORT disent « non testé en navigateur » et le CDP était HS. C'est le risque n°1 de v2, avant tout souci de design.
5. **Point fort à exploiter** : Apache sur `/var/www/html` a `AllowOverride All` + `mod_php` + `mod_rewrite` + `mod_headers` (vérifié). On peut donc faire du `.htaccess`, du PHP, curl-moi ça et un admin **sans toucher à la conf serveur** (zone rouge évitée).

---

## 1. DIAGNOSTIC « trop IA » — v1

### 1.0 D'abord, trier ce qui vaut la peine d'être corrigé

Ce qui part de toute façon à 16h39 (bloc « La cause », bloc « Agir », questions du quiz) : **on ne le polit pas, on retire juste la méta-prose ce soir**. Le reste doit sonner juste dès maintenant parce qu'il survit à la nuit : nav, footer, `jeu.html`, `boutique.html`, `a-propos.html`, composants.

> ⚠️ `AGENTS.md` dit « Contenu = design seul : textes inchangés ». Ce qui suit modifie des textes. **Il faut lever cette règle explicitement** (ou la limiter aux agents design), sinon le prochain agent va annuler les corrections.

### 1.1 Les tics transverses (dans tous les fichiers)

| # | Tic | Où | Correction |
|---|---|---|---|
| T1 | **Méta-discours** : le site décrit ce qu'il fera ou parle au jury | index (4 occurrences), quiz `.adapt`, a-propos `.adapt`, boutique (pied) | Supprimer **toute** phrase qui contient « prêt à brancher », « à personnaliser », « ce bloc », « le jury », « critère de victoire », « adaptable ». Un site parle à son visiteur. Si un module n'existe pas encore, il n'apparaît pas. |
| T2 | **Emojis plaqués en guise d'icônes** : 📍 🔐 ▶ 🤝 ❤️ 📣 ✍ € 🎁 🏆 💡 ❓ 🧦 🚲 🏋️ 👩‍💻 👨‍🎨 ✍️ 🎮 🧭 🌙 ☀️ | partout | Règle : **0 emoji dans l'UI**. Exception tolérée : 1 ou 2 dans le jeu, côté narration (pas dans les boutons). Remplacer ▶ / → par rien : le libellé suffit. Les `🧦/🚲` de la boutique deviennent des **vignettes produit** (les images sont déjà dans le JSON Decathlon). |
| T3 | **Triades systématiques** : « sensibiliser, découvrir, agir », « comprendre, ressentir, agir », « S'engager / Soutenir / Partager » × 2 puces chacun, « ni la même interface, ni le même discours, ni les mêmes fonctionnalités » | index, boutique | Casser le rythme : 2 ou 4 éléments, des listes de longueurs inégales. Une vraie équipe n'écrit pas en triades parfaites. |
| T4 | **Tiret cadratin « — » à toutes les lignes** (le marqueur IA n°1 en français) | ~40 occurrences, titres compris | En garder ≤ 1 par page. Le remplacer par un point, deux-points ou des parenthèses. Dans les `<title>` : « Quiz · AUBE ». |
| T5 | **Même gabarit pour toutes les sections** : `h2` + paragraphe + grille de `.card` (index : 4 sections sur 4, a-propos : 3 sur 3) | index, a-propos | Varier : une section en **texte seul** (pas de carte), une en **liste** pleine largeur, une en **média**. Garder les cartes là où elles sont cliquables (modules). |
| T6 | **Kicker « ◆ »** + gros hero + compte à rebours + topbar : le gabarit landing SaaS générique | index, jeu | Retirer les `◆`. Ne garder le compte à rebours que sur l'index, et le passer en compte à rebours vers **08h01** dès 16h39 (plus utile au jury que « 🌙 LA NUIT EST LANCÉE »). |
| T7 | **Métaphore « aube » partout** : AUBE, Aube Rouge, « Le message de l'aube », « avant l'aube », LUNE-NOIRE, et en v2 « Chapitres d'aube », VEILLEUR, « L'aube se mérite » | v1 + v2 | Garder « AUBE » (c'est le nom, et il colle au 16h39 → 08h01) mais **une seule fois par écran**. Le reste en langage concret. |
| T8 | **Formules creuses / aphorismes** | voir fichier par fichier | Les remplacer par un fait, un chiffre, ou une phrase de la voix de l'équipe. |
| T9 | **Aucune trace humaine** : pas de prénom, pas de photo, pas de nom d'équipe, pas de ville, pas d'humour, pas d'erreur assumée | a-propos surtout | Voir 1.6. C'est le correctif le plus rentable de tout le rapport. |

### 1.2 `index.html`

| Élément actuel | Problème | Correction proposée |
|---|---|---|
| `<title>AUBE — Nuit de l'Info 2026 · IUT du Littoral Côte d'Opale</title>` | OK sur le fond, tiret cadratin | `AUBE · Nuit de l'Info 2026 · IUT Littoral (Calais)` |
| meta description « sensibiliser, découvrir, agir — plus un Cyber Escape Challenge » | triade + tiret | « Ce qu'on a codé entre 16h39 et 08h01 à l'IUT du Littoral, à Calais. » (à réécrire à 16h39 avec la cause) |
| Topbar `📍 Nuit de l'Info 2026 · …` + « Sujet national secret — révélation au lancement » | emoji, redite du hero | `IUT du Littoral · Calais · 16h39 → 08h01`. À 16h39 : « Sujet : <nom du partenaire> ». |
| Kicker `◆ Nuit de l'Info 2026` | gabarit | Supprimer (déjà dans la topbar). |
| H1 « Une application au service d'une cause, codée en une nuit. » | slogan générique, valable pour les 903 équipes | Avant 16h39 : « On ne connaît pas encore le sujet. On a préparé le reste. » Après 16h39 : le **problème du partenaire en une phrase** (ex. style 2024 : « 80 % des plastiques en mer viennent de la terre. »). |
| Lead « Chaque édition, une association ou une fondation porte le sujet : préserver les océans… et un petit quelque chose en plus » | cours sur la Nuit, « petit quelque chose en plus » = remplissage | Supprimer. 1 phrase max : « Ce soir, une asso nous confie un vrai problème. Demain 8h01, on rend une appli qui marche. » |
| `→ lancement du sujet national : jeudi 3 décembre…` sous le compte à rebours | redite (3e fois) | Supprimer. |
| CTA `▶ Découvrir le module sensibilisation` / `🔐 Essayer le Cyber Escape` | emojis, jargon « module » | `Faire le quiz` / `Jouer à l'escape game` |
| Section « La cause » (carte « Le sujet 2026, bientôt ici » + tags `contenu/storytelling/données fournies`) | 100 % méta, des tags qui ne servent à rien | **Supprimer la section avant 16h39.** La recréer à 16h39 avec le vrai contenu. La liste « éditions passées » peut aller sur a-propos (c'est de la culture, pas de la cause). |
| « Quatre façons d'y entrer » + « Module 1…4 » + « Le jury évalue aussi la capacité de l'appli à faire bouger les choses » | numérotation scolaire, adresse au jury | Titre : « Dans l'appli ». 3 cartes cliquables (Quiz, Escape, Caméléon), sans « Module N ». **Supprimer la carte « Agir »** tant qu'elle mène à une ancre vide. Texte des cartes : ce que fait l'utilisateur, en ≤ 12 mots (« 5 questions, 2 minutes, et on vous explique chaque réponse. »). |
| Section « Le Cyber Escape, c'est maintenant » | doublon avec la carte module + jeu.html | Supprimer, ou la réduire au terminal seul (qui a un vrai style) avec un lien. |
| Section « Agir » (3 cartes × 2 puces, « Une application de sensibilisation qui ne mène nulle part est un échec », « la viralité est un critère de victoire », « kit de communication intégré » qui n'existe pas) | promesses non tenues, adresse au jury, faux contenu | **Supprimer avant 16h39.** À 16h39, la reconstruire avec les **vrais** liens du partenaire (don, bénévolat), sinon rien. Une fonctionnalité promise et absente coûte plus cher que pas de fonctionnalité. |
| Footer « Équipe — IUT du Littoral Côte d'Opale » | anonyme | « Fait à Calais par <Nom d'équipe> : Prénom, Prénom, Prénom… · code sur GitHub · mentions légales » |

### 1.3 `quiz.html` + `js/quiz.js`

| Élément | Correction |
|---|---|
| H2 « Découvrir — le quiz de sensibilisation » | « Le quiz » (ou, après 16h39, une question accrocheuse sur la cause) |
| « Un format éprouvé : une question, trois réponses, une explication. » | Supprimer (on voit le format en jouant). |
| `.adapt` « Démo de préparation — les vraies questions… Le moteur est prêt : remplacer le contenu suffit. » | Supprimer **tout de suite** (le jury ne verra jamais cette version, mais l'utilisateur oui ce soir). |
| Q1 sur « qui porte le sujet de la Nuit de l'Info » | auto-référentiel ; toutes les questions seront remplacées → ne pas y passer de temps, juste ne pas citer le défi « Conforme by design » dans une explication (Q5 : encore une adresse au jury). |
| « Quiz terminé ! » / `↻ Rejouer` | Message de fin qui dépend du score (« 5/5. Vous pourriez l'écrire, ce quiz. » / « 2/5. Normal, c'est fait pour ça. »). C'est 10 lignes de JS et ça donne une voix. |
| Il manque `</body>` (aussi dans `jeu.html`, `a-propos.html`) | Corriger (le validateur HTML ne pardonne pas, et certains jurés regardent le code). |

### 1.4 `jeu.html` + `js/game.js`

Le jeu est **la partie la plus « humaine » de v1** : il a un scénario, des énigmes réelles et un easter egg (`<!-- Le sixième verrou murmure -->`). À garder, juste à resserrer :

| Élément | Correction |
|---|---|
| Kicker `◆ Défi Cyber Escape Challenge — Aman Technologies` | Pas dans le hero. Mettre « Défi Aman Technologies » en petit dans le footer de la page. Le joueur entre dans une **fiction**, pas dans une fiche de défi. |
| Lead « Une seule équipe de réponse peut reprendre le contrôle avant l'aube — la vôtre. Cryptographie, sécurité web, forensique, réseau, reverse… tout y passera. » | Trop « bande-annonce ». Proposition : « 23h41. Le serveur de l'asso ne répond plus. Six verrous. Vous avez la nuit. » Les catégories apparaissent déjà sur chaque verrou. |
| `cat` en anglais (« Cryptography », « Web Security »…) au milieu d'un site en français | Les mettre en français (Crypto, Web, Forensique, Réseau, Reverse, Enquête) ou garder l'anglais **assumé** comme jargon CTF, mais pas un mélange. |
| `❓` devant chaque question, `💡 Indice`, `🏆 Serveur repris — mission accomplie !` | Retirer ❓ et 🏆. Garder « Indice (+2 min) » : le coût est plus parlant que l'ampoule. |
| Texte de victoire « vous savez maintenant repenser comme un attaquant — pour mieux défendre » | Leçon de morale finale = tic IA. Remplacer par le temps et un clin d'œil : « Serveur repris en 18 min 32. L'intrus a laissé un mot : “la prochaine fois, change le mot de passe de l'admin.” » |
| Scoreboard en `localStorage` | Un tableau des scores **partagé** (PHP + JSON, cf. §4) change tout : le jury voit des pseudos réels de la nuit (l'équipe, les autres équipes du hub). C'est de la preuve sociale gratuite. |

### 1.5 `boutique.html` + `js/produits.js`

| Élément | Correction |
|---|---|
| Kicker `🏋️ Défi Decathlon Digital — hub IUT du Littoral Côte d'Opale` | Retirer l'emoji. Garder « Défi Decathlon Digital » (le jury Decathlon doit le trouver tout de suite). |
| Boutons `🧦 Chaussettes RS 100` / `🚲 Vélo gravel Van Rysel` | Vignettes image (champ `models[].media` du JSON) + nom. Plus crédible et plus Decathlon. |
| « en toute simplicité, comme ce produit », « en toute transparence », « Le moule n'… », « jamais le même moule », « Philosophie » | Formules marketing vides. La section « Comment la page choisit sa peau » est **le vrai argument du défi** : la garder, mais en faits (« 6 927 avis + niveau débutant + 4 bénéfices → peau simple »). Supprimer la carte « Philosophie ». |
| Pied « intégrera “de la manière la plus naturelle possible” au sujet national 2026 » | Adresse au jury → supprimer. |
| `href` « Voir chez Decathlon → » | OK. Vérifier qu'il ouvre bien la vraie fiche (le jury Decathlon cliquera). |

### 1.6 `a-propos.html` : la page qui crie « IA »

C'est la page qui pèse le plus dans le verdict « fait IA » : 6 cartes anonymes avec avatar emoji, des rôles génériques (« Architecture, base de données, API »), une carte « Vous ? », un titre « Notre approche » en deux listes miroir de 5 puces, et une erreur de langue (« Un **true** serious game »).

**À faire (30-45 min, et ça ne peut venir que de l'équipe) :**
- **Nom d'équipe** (les jurés retiennent les noms, cf. `docs/07` §4 : « Les guignols de l'info », 2e en 2025 au même IUT).
- **Vrais prénoms + 1 photo de groupe** prise ce soir dans la salle (une seule photo vaut mieux que 6 avatars). Pas de photo ? Alors prénoms + initiales en monogramme CSS, **pas d'emoji**.
- **Une ligne humaine par personne**, pas une fiche de poste : « Thomas, 2e année info. A écrit l'énigme du port 4444 à 3h du matin. » La version « 3h du matin » s'écrit **pendant** la nuit. Prévoir l'emplacement.
- **Remplacer « Notre approche »** (miroir de 5 puces = tic IA) par un **journal de nuit** court et horodaté : `16h39 sujet lu · 17h20 défis choisis · 23h00 premier déploiement · 03h12 on a cassé la prod · 07h30 figé`. C'est vrai, c'est drôle, ça prouve le travail, et c'est **exactement** ce que vise le défi Making-of (CAPCOD) si on le prend en réserve.
- **Supprimer la carte « Vous ? »** (incohérente : l'équipe est close).
- Section « La Nuit de l'Info » : corriger « true serious game ». Garder les chiffres 2025, ajouter **une** phrase locale : « L'IUT a fini 2e en 2025 sur “Nettoyez le web”. On vise mieux. »
- Ajouter : lien GitHub, **mentions légales** (obligatoires dès qu'on publie des noms, et c'est le socle du défi « Conforme by design »).

### 1.7 Ce qui n'est PAS « IA » et qu'il faut garder

- La palette Tokyo Night et les matériaux (nav translucide) sont sobres et cohérents.
- Les énigmes du jeu (vraies, jouables, avec un easter egg dans le source).
- Le moteur caméléon (vraie lecture des données, vraie justification affichée).
- Le compte à rebours (avec la bascule vers 08h01, cf. T6).

---

## 2. AMÉLIORATIONS v2 (priorisées)

### 2.0 La décision qui conditionne tout le reste
**v2 = page d'accueil narrative de l'appli, v1 = l'appli.** Une seule URL au jury (`/ndi2026/`), v2 en entrée, et chaque section de v2 mène à un module v1. Aujourd'hui, v2 est un îlot : aucun lien vers quiz, escape ou caméléon (le README dit « à brancher », ce n'est pas fait), et le bouton éditorial n'a pas de cible (RAPPORT-editorial, point ouvert 2).

### 2.1 Rapid wins (avant 16h39, ≤ 30 min chacun)

| P | Action | Pourquoi | Effort |
|---|---|---|---|
| **P0** | **Test visuel réel** : ton téléphone + un laptop, sur https://aremond.ovh/ndi2026/v2/ ; si le CDP est toujours HS, `npx playwright screenshot` en headless (pas besoin de CDP externe) à 390 et 1440 px | Aucune section n'a été vue rendue. Deux scènes WebGL + 9000 particules + Lenis + glitch sur mobile = risque réel | 20 min |
| P1 | **Remplacer le faux contenu de studio** de `config.js` par du contenu Nuit/équipe (cf. tableau 2.3). Même avant le sujet, ça doit parler de **vous** | « Maison éditoriale », « âmes insaisissables » = contenu de template Awwwards, c'est ce qui fait « IA » en v2 | 20 min |
| P2 | **Coordonnées vraies** : `50.5105° N 3.2017° E` (près de Lille), `48.5734° N 7.7521° E` (Strasbourg) ne correspondent à rien. Mettre **Calais** (IUT, ≈ 50.95° N 1.86° E) et/ou **Mulhouse** (≈ 47.75° N 7.34° E, la ville dont le coucher et le lever du soleil fixent 16h39 et 08h01) | Un détail vrai vaut dix détails décoratifs. Mulhouse, c'est une histoire réelle à raconter. | 5 min |
| P3 | Ajouter `lienBouton` et des `boutons[].action` vers les **pages v1** (quiz.html, jeu.html, boutique.html) | La vitrine doit mener quelque part | 15 min |
| P4 | **Libellés manquants** (`marquee.libelles`, `nuit.navLabel`, bouton pause du paysage) | WCAG 2.2.2, RAPPORT marquee/paysage/nuit | 15 min |
| P5 | **Supprimer le curseur personnalisé et réduire le glitch** (une transition au plus, ou aucune) | Contradiction directe avec la charte « Apple : restraint ». Le curseur custom + glitch RVB, c'est le combo « démo de portfolio » | 10 min (config `global`) |

### 2.2 Structurer pour 16h39 (avant le lancement si possible, sinon dans la 1re heure)

| P | Action | Détail |
|---|---|---|
| P6 | **Donner un rôle narratif fixe à chaque section** (écrit dans `config.js` en commentaire), pour que 16h39 ne soit que du remplissage | S1 galerie = **visuels/faits du partenaire** (12 cartes = 12 chiffres ou photos) · S2 marquee = **le mot-clé du sujet** · S3 éditorial = **le problème + LE chiffre clé** (le compteur est fait pour ça) · S4 paysage = **le terrain** (où ça se passe, données) · S5 nuit = **appel à l'action + nav vers les modules** |
| P7 | **Passer de 5 à 4 sections, voire 3** | S2 (mot géant) et S5 (mot géant lettre par lettre) font le même effet. Cinq heros d'affilée, c'est un showreel. Je couperais S2 ou fusionnerais le mot géant dans S5. À trancher après le sujet (si le sujet est visuel ou géographique, S4 reste) |
| P8 | **Une seule identité visuelle** : soit v1 adopte Fraunces pour les titres, soit v2 revient aux polices système. Je recommande **Fraunces pour les H1/H2 partout + système pour le texte** : ça donne à v1 la personnalité qui lui manque, pour ~70 ko de police déjà auto-hébergée. La section crème (S3) doit rester dans la palette (dérivés `rgba` de `--text`), sinon elle sort de la charte §12 | |
| P9 | **Contenu lu au runtime** : `main.js` fait `fetch('content/vitrine.json')` avec `CONFIG` en repli | Sans ça, chaque faute de frappe à 4h du matin = `npm run build` + déploiement. Avec ça, l'admin (§4) édite v2 sans rebuild |

### 2.3 Proposition de `config.js` « avant sujet » (exemple)

```js
galerie:  { kicker: 'NUIT DE L\'INFO 2026 · CALAIS', titre: 'On ne connaît pas encore le sujet',
            accroche: 'Mais on sait déjà qu\'on le rendra à 08h01.',
            texteCartes: ['16h39','Sujet','Café','Défis','Premier commit','Pizza','00h00','Bug','Fix','03h12','Café','Figé','08h01','Jury'] },
marquee:  { marque: 'NUIT DE L\'INFO', coins: { hautGauche: '50.95° N · 1.86° E — Calais',
            hautDroite: 'Coucher du soleil à Mulhouse : 16h39', basGauche: '2 / 5', basDroite: 'Lever : 08h01' } },
editorial:{ surtitre: 'IUT DU LITTORAL · ÉQUIPE <NOM>', titreLignes: ['UNE NUIT,', 'UNE ASSO,', 'UNE APPLI'],
            texte: 'À 16h39, une association nous confie un vrai problème. On a 15 h 22 pour lui rendre un outil qui marche.',
            chiffre: { valeur: 922, suffixe: ' min', libelle: 'entre le sujet et le figeage' } },
paysage:  { texte: 'Pendant ce temps, 6 000 étudiants font pareil dans 79 villes.', etiquette: 'HUB · IUT DU LITTORAL' },
nuit:     { mot: 'AUBE', texteGauche: 'RENDU À 08H01. ON DORMIRA APRÈS.' }
```
*(922 min = 16h39 → 08h01. À vérifier/ajuster ; le chiffre 2025 « 6177 participants / 79 hubs » vient de `docs/01`.)*

### 2.4 Plus tard (pendant la nuit, si le temps le permet)
- Code-split three.js (725 ko → chargé seulement à l'approche de S4/S5).
- Mode « jury pressé » : un lien « Passer l'intro » en haut de v2 qui saute directement aux modules.
- Vérifier le scroll clavier (Espace, Page Down) avec Lenis : un juré au clavier ne doit pas rester bloqué.

---

## 3. PRÉPARATION AVANT 16h39 (les 9 plus rentables)

Classées par rapport gain/temps. Le re-scrape est exclu (déjà automatisé).

| # | Quoi | Pourquoi c'est rentable | Temps |
|---|---|---|---|
| **1** | **Vérifs bloquantes humaines** (`docs/07` §1) : équipe inscrite sur le hub IUT LCO ? qui est le chef (seul à inscrire aux défis) ? comptes activés ? Discord rejoint ? **Nom d'équipe** et coordonnées pour les lots | Sans ça, aucun défi ne peut être soumis. Zéro code, 100 % bloquant | 15 min |
| **2** | **Sortir le contenu du code** : `site/data/{quiz,enigmes,cause,equipe,defis}.json` lus par `quiz.js`, `game.js`, v2 et le rendu curl | C'est **la colonne vertébrale** : curl-moi ça l'exige (« même contenu, mêmes données »), l'admin en dépend, et à 16h39 on remplit des JSON au lieu d'éditer du JS. ⚠️ Respecter les contrats d'ID (`#q-*`, `#p-*`…) | 1h30 |
| **3** | **Script de déploiement fiable** `bin/deploy.sh` : `rsync -a` (sans `--delete`, qui revient à faire du `rm` dans `/var/www`, zone rouge) de `site/` + `vitrine/dist/` → `/var/www/html/ndi2026/`, `chown www-data`, **exclusion de `data/`** si l'admin écrit en prod, puis smoke test `curl` (navigateur + UA curl) | ⚠️ **Piège actuel : `cp -r site/*` ne copie PAS les fichiers cachés → un `.htaccess` ne serait jamais déployé.** curl-moi ça tomberait en silence | 30 min |
| **4** | **Squelette curl-moi ça** : `.htaccess` (`RewriteCond %{HTTP_USER_AGENT} ^(curl\|Wget\|HTTPie) [NC]` ou Accept sans `text/html` → `cli.php`) + `cli.php` qui rend `data/*.json` en `text/plain; charset=utf-8` sur 80 colonnes (cadres ASCII, sommaire, `?page=quiz`) | Apache le permet sans toucher la conf (AllowOverride All, vérifié). Le défi dit littéralement : « une appli qui sépare ses données de leur affichage reçoit une version terminal en quelques heures ». Avec le #2, c'est 1h30 la nuit au lieu de 4h | 1h |
| **5** | **Moteur « Traversée sous la Manche »** (Getlink, **notre hub**) : service worker (cache des pages + JSON), bouton « mode traversée » qui simule la coupure, et 5 événements déjà spécifiés : tremblement (CSS `@keyframes`, désactivé en reduced-motion), mode sombre (on est déjà sombre → prévoir un **mode clair** par défaut, ou un « tunnel » plus sombre), **bascule EN** (dictionnaire `i18n/en.json` des libellés UI), retour FR, activité hors ligne = **le quiz ou l'escape déjà faits** | Défi local, critères connus dès maintenant, et l'activité « famille » existe déjà. Rien ne dépend du sujet sauf les textes | 2h |
| **6** | **Page « Pour le jury »** (`/ndi2026/jury.html` ou section d'a-propos) : sujet en 2 lignes, **un bloc par défi choisi** avec « comment le tester en 30 s » (lien direct, commande curl à copier, bouton « couper le réseau »…), équipe, dépôt, crédits | Chaque jury de défi a peu de temps. Celui qui trouve sa preuve en 30 s note mieux. C'est le **seul endroit** où parler au jury est légitime, donc tout le méta-discours de v1 doit migrer ici | 30 min (squelette) |
| **7** | **Pitch SI4P** : storyboard de 180 s en 6 plans de 30 s, qui filme (téléphone), où (salle, couloir de nuit), musique libre de droits choisie, outil de montage installé. Créneau fixé (ex. 04h00-05h00, heures creuses) | Toujours gagnable, mais **tout le monde le rate par manque de temps à 7h**. Préparé, il prend 1h | 20 min |
| **8** | **Fiche d'extraction du sujet** (modèle `docs/08-sujet-2026.md` pré-rempli : partenaire / problème / public / éléments attendus / contraintes / ressources / chiffres clés / ton) + **grille de choix des défis** déjà notée pour les 5 + 5 réserves | À 16h39 la lecture collective va 2× plus vite, et la décision sur les défis se prend en 20 min au lieu de 60 | 20 min |
| **9** | **Mentions légales + confidentialité** (une page) | Obligatoire dès qu'on publie des noms et un formulaire ; c'est aussi le socle de « Conforme by design » si le sujet le rend pertinent | 15 min |

**Rappel figeage** : tag git `FIGEAGE`, plus que du cosmétique après 07h30 (`docs/07` §5). Et le dépôt doit être **pérenne** : le jury visite vendredi, donc **pas de redéploiement de v2 en build cassé à 07h55**.

> Point à trancher par l'utilisateur : les messages de commit et `vitrine/README.md` affichent « équipe 5 agents Claude » / « construit par une équipe de 5 agents ». Si le dépôt GitHub est **public** (je n'ai pas pu le vérifier, `gh` absent), c'est ce que le jury lira en premier en ouvrant le repo, et ça contredit l'objectif « pas fait IA ». Je ne dis pas de le cacher : je dis de **décider** comment vous le présentez (ex. une ligne honnête dans la page jury : « on a préparé le socle avec des assistants IA, la nuit est à nous »).

---

## 4. ADMIN / « SaaS » : le périmètre rentable

### 4.1 Ma recommandation : un back-office **éditeur de contenu**, rien de plus

**`/ndi2026/admin/`, en PHP sans framework, qui édite les fichiers `data/*.json`** du §3 #2. Trois écrans :

1. **Contenus** : un éditeur **générique** qui transforme n'importe quel JSON en formulaire (objet → fieldset, tableau → liste avec ajouter/supprimer/réordonner, chaîne longue → textarea). **Un seul composant** sert le quiz, les énigmes, la cause, l'équipe, les textes de v2. Ne surtout pas coder un CRUD par entité.
2. **Tableau des scores** de l'escape : `api/score.php` (POST pseudo + temps, validation stricte, `flock`), et dans l'admin la modération (supprimer un pseudo douteux, c'est inévitable sur un site public).
3. **Tableau de bord de la nuit** (lecture seule) : compte à rebours vers 08h01, défis choisis avec leur checklist « éléments attendus » cochable (`data/defis.json`), état du site (smoke test curl navigateur + UA curl), nombre de commits et dernier déploiement. Ça donne l'aspect « SaaS » que veut l'utilisateur, et si on le rend visible, c'est **le matériau brut du journal de nuit** (a-propos) et du défi Making-of.

**Garde-fous (non négociables : un juré du Cyber Escape va forcément essayer `/admin`) :**
- Auth HTTP Basic via `.htaccess` + `.htpasswd` **hors** de `/var/www` (ou au minimum interdit au téléchargement).
- Liste blanche des fichiers éditables (aucun paramètre `?file=` libre → pas de traversée de chemin), jeton CSRF, `json_decode` + validation de forme avant écriture, `htmlspecialchars` en sortie.
- Écriture atomique : `flock` + fichier temporaire + `rename`, et **copie horodatée** `data/.bak/` à chaque sauvegarde (même logique que la règle backup du CLAUDE.md).
- Pas d'upload de fichiers. Pas de MySQL (3306 = prod AEIC, interdit ici, et inutile).
- `data/` en `www-data`, **exclu du `rsync` de déploiement** (sinon chaque déploiement écrase les modifs faites dans l'admin). Un bouton « exporter » (ou un `bin/pull-data.sh` lancé par l'ops) recopie `data/` dans le dépôt git avant le figeage.

**Coût : ~2h30 à 3h** (éditeur générique 1h30, scores 30 min, tableau de bord 45 min) **si le §3 #2 est fait avant**. Sans le #2, l'admin n'a rien à éditer.

### 4.2 Pourquoi ça aide VRAIMENT pendant la nuit
- **Découple contenu et code** : la personne « contenu » corrige les textes de la cause, du quiz et de v2 pendant que les devs codent, **sans rebuild, sans git, sans attendre un dev**. C'est le vrai goulot d'étranglement entre 01h et 06h.
- **Argument jury pour le sujet principal** : les sujets sont portés par des associations qui n'ont pas de développeur. « L'association met à jour ses contenus elle-même, sans nous » est un argument fort pour le jury du sujet. Une démo en lecture seule (compte `jury` / mot de passe affiché sur la page jury, droits sans écriture) se montre en 20 s.
- **Le scoreboard partagé** fait vivre l'escape pendant la nuit (les autres équipes du hub jouent → vraies données au matin).

### 4.3 Ce qui ferait perdre la nuit : à refuser
| Tentation | Pourquoi non |
|---|---|
| Comptes utilisateurs, rôles, inscription, mot de passe oublié | 3-4h pour une fonctionnalité qu'aucun jury ne demande |
| Multi-tenant / « vrai SaaS » avec abonnements | Hors sujet de la Nuit, aucun critère ne le récompense |
| Kanban/TODO d'équipe maison | GitHub Issues, Discord ou un tableau blanc font mieux, et pour rien |
| Éditeur WYSIWYG, upload d'images, médiathèque | Gros risques de sécurité, faible gain |
| Base MySQL | Interdit (3306 = prod), et du JSON suffit largement pour < 1 000 enregistrements |
| Admin pour éditer le CSS/design | Le design est figé par la charte, rien à éditer |
| Back-office en Next/Laravel | Nouvelle stack à 4h du matin : non. PHP natif tient en 300 lignes |

**Seule exception** : si le **sujet national** demande lui-même une gestion (inscriptions de bénévoles, signalements, carte de points…), l'admin s'étend à **cette** entité, avec le même éditeur générique et un `data/<entite>.json`. On le décide à 16h55, pas avant.

---

## 5. Pour le round 2, apporte-moi
1. Des captures réelles de v2 (mobile 390 px + desktop) et de v1 après le nettoyage du §1.
2. Le nom d'équipe, les prénoms et la ligne « humaine » de chacun : je relirai la voix.
3. La décision v1/v2 (une URL ? quelles sections gardées ?) et l'état de `data/*.json`.
4. Si c'est fait : la sortie de `curl -sL https://aremond.ovh/ndi2026/ | head -40`.
