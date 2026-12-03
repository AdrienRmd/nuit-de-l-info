# AUBE — musée des réussites de l'Humanité

**Nuit de l'Info 2026** · sujet national : *le musée des réussites de l'Humanité* · équipe **AEIC** (IUT du Littoral Côte d'Opale, Calais)

| | |
|---|---|
| **Site en ligne** | https://aremond.ovh/ndi2026/ |
| **Dépôt Git** | https://github.com/AdrienRmd/nuit-de-l-info |
| **Espace jury** | https://aremond.ovh/ndi2026/jury.html : une commande, un lien ou un bouton par défi, avec le résultat attendu |
| **Version terminal** | `curl -s https://aremond.ovh/ndi2026/` |

## Le concept

Une IA nous a projetés en 2046. Nous revenons en 2026, quelques minutes avant la vingtième Nuit de l'Info, et nous devons transmettre ce que nous avons vu avant de l'oublier. Le site prend donc la forme d'un **musée** : un hall (« Nous revenons de 2046 »), une **visite guidée** de 8 salles et une frise 2006 → 2046. Chaque défi occupe une salle.

## Stack

| Couche | Choix | Pourquoi |
|---|---|---|
| Front | **Vite multi-pages** (13 pages HTML), JS natif, CSS à variables | Une page par salle, chacune lisible et partageable seule. Pas de framework, donc peu de JS à charger |
| Contenu | Un seul fichier `vitrine/src/config.js` (FR + bloc `i18n.en`) | Tout le texte au même endroit : on a pu changer le thème du site en une soirée sans toucher au code |
| Backend | **PHP léger sans framework** (`site/api`, `site/lib`, `site/cli.php`), stockage JSON sous `flock` | Hébergement simple, pas de base de données à administrer |
| Hors ligne | **Service worker** maison (`vitrine/src/sw/sw.js`), pages pré-cachées au build | Mode dégradé du défi Getlink |
| Dépendances | **Aucune dépendance externe à l'exécution** : pas de CDN, pas de script tiers, polices auto-hébergées (Fraunces, Space Grotesk), favicon en data-URI. three.js, GSAP et Lenis sont empaquetés dans le build | Aucun traceur ni appel tiers (défi Conforme), le site marche hors ligne |
| Qualité | Tests Playwright par défi (`npm run test:*` : traversee, cameleon, cameleon-n4, cyber, conforme, i18n, robustesse, csp, nav…), déploiement avec sauvegarde, tests bloquants et smoke `curl` | Rien n'est déployé si un test bloquant échoue |

---

## Les 5 défis

### 1. Getlink — Mission sous la Manche · salle 1 « La Traversée »

**Ce qu'on a fait** : un **mode traversée** qui simule 90 secondes de coupure réseau à bord du Shuttle (`traversee.html`). Pendant ce temps, on continue de naviguer sur tout le site et cinq événements du tunnel arrivent dans l'ordre.

| Attendu officiel | Notre réponse et le choix derrière |
|---|---|
| Fonctionner hors connexion ou en mode dégradé | Un **service worker** pré-cache toutes les pages, les assets et les polices. Les pages HTML et les `data/*.json` passent **réseau d'abord**, avec repli sur le cache au-delà de 4 s ou 3 s : une connexion instable sert la copie locale au lieu de rester bloquée. Les assets hachés passent par le cache d'abord. `api/` et `admin/` ne sont **jamais** mis en cache, pour qu'aucune donnée privée ne reste sur l'appareil |
| Garder les fonctionnalités essentielles | Hors ligne, on a toujours toutes les pages, **le quiz en entier** (explications comprises), la page Caméléon et ses données produits. Sur l'**escape game**, une réponse validée sans réseau est gardée puis envoyée au retour du réseau |
| Réagir à plusieurs événements de traversée | 5 événements : *Remous sous la Manche* (l'écran tremble), *Passage dans le tunnel* (l'interface passe en sombre), *Contrôle britannique* (l'interface passe **en anglais**), *Retour côté français*, *Pause en famille*. L'état se calcule à partir des secondes écoulées, donc la traversée continue quand on change de page |
| Messages clairs | Un bandeau d'état annonce le départ (« le site continue depuis la copie locale »), l'état « hors ligne » et l'arrivée. La page affiche aussi l'état de l'appareil : copie hors ligne prête ou non, réseau, version du cache |
| Lien avec le sujet principal | La traversée est la **salle 1** du musée : « le trajet du retour de 2046 ; le musée reste ouvert même sans réseau » |
| Familial et bilingue | Événement *Pause en famille* qui propose un quiz de 5 minutes jouable sans réseau. Site **intégralement FR/EN** : l'événement *Contrôle britannique* montre la bascule de langue en direct |

La simulation coupe le réseau dans ce navigateur seulement. Pour un test réel, on coupe le réseau (mode avion) sur l'escape game et on valide une réponse.

### 2. Decathlon Digital — Description produit Caméléon · salle 5 « Boutique du musée »

**Ce qu'on a fait** : une fiche produit qui **change de peau** selon le produit (`boutique.html`). Elle couvre **5 produits réels** dont les données viennent des fiches Decathlon : chaussettes RS 100, chaussettes de tennis RS 500 (lot de 3), vélo gravel GRVL AF Apex, vélo gravel GRVL AF Discover et roller junior Rollerblade Swerve.

| Niveau | Livré | Choix |
|---|---|---|
| **N1** Interface à géométrie variable | 2 peaux sur un **même canevas** : une peau chaleureuse (papier) pour les produits simples, une peau technique (nuit) pour les produits experts. Le moteur choisit la peau selon le produit et affiche le score qui a décidé. **Un modèle 3D interactif par produit**, teinté par coloris (le roller est généré par code) | La peau décide de l'apparence, le canevas décide du contenu : on ajoute un produit sans écrire une nouvelle page |
| **N2** Créativité UX | **Guide des tailles intelligent** : pour les chaussettes, pointure + séances par semaine → taille, conseil de lots et résistance ; pour le vélo, taille en cm → cadre XS–XL + largeur de cintre, avec un avertissement « entre deux tailles ». Bloc **Seconde vie** : faire durer, repriser, recycler, atelier, garanties, occasion | Réponse en direct à chaque frappe (`aria-live`), sans bouton « valider ». Pas d'éco-score affiché : il est absent des données du défi et nous ne l'avons pas inventé |
| **N3** Accessibilité augmentée | **Lecture épurée** (interrupteur `aria-pressed`) : retire la 3D, le fond animé et les transitions ; texte d'au moins 18 px avec un interligne de 1,7 ; contrastes renforcés (les tons secondaires passent à l'encre pleine). Le choix est gardé d'une visite à l'autre | Contre la surcharge cognitive : une seule bascule, qui garde le focus clavier |
| **N4** Contextualisation intelligente | **Moteur déterministe** dans le navigateur, sans API LLM. Bascule **Débutant ↔ Expert** : le registre proposé par défaut dépend du produit, puis le choix du visiteur s'applique à tous les produits. **Tri intelligent des avis** : un score d'utilité de 0 à 100, expliqué sur chaque carte (vécu terrain, détail, nuance, votes, récence, même niveau que le lecteur), filtres par note, terrain, niveau et thème, 4 ordres de tri | Choix explicable, gratuit, disponible hors ligne et sans envoyer de données à un tiers. L'échantillon d'avis du tri a été rédigé, et la page le dit |

Tout est en FR et en EN. Chaque fiche affiche son prix avec la date du relevé, et les photos sont auto-hébergées en WebP.

### 3. Othila Academy — curl-moi ça

**Ce qu'on a fait** : le site entier se lit dans un terminal, avec le même contenu et les mêmes données que la version navigateur, en 80 colonnes et en UTF-8. On peut aussi y répondre au quiz.

**Commandes à taper :**

```bash
# Sommaire (bannière ASCII, couleurs ANSI de la charte)
curl -s https://aremond.ovh/ndi2026/

# Parcours : au moins 3 écrans de vrai contenu
curl -s https://aremond.ovh/ndi2026/quiz
curl -s https://aremond.ovh/ndi2026/quiz/2
curl -s https://aremond.ovh/ndi2026/boutique     # tableau ASCII des produits (notes ★, avis)
curl -s https://aremond.ovh/ndi2026/jeu
curl -s https://aremond.ovh/ndi2026/equipe
curl -s https://aremond.ovh/ndi2026/traversee
curl -s https://aremond.ovh/ndi2026/jury

# Interaction : un POST modifie l'état, visible dans le terminal ET sur le web
curl -s -d reponse=b https://aremond.ovh/ndi2026/quiz/2

# Sans couleurs, et pour faire défiler
curl -s "https://aremond.ovh/ndi2026/quiz?couleur=0"
curl -s https://aremond.ovh/ndi2026/ | less -R
```

| Critère du barème | Notre réponse |
|---|---|
| Accueil en texte | Le serveur reconnaît curl, Wget, HTTPie, xh et aria2 par l'**User-Agent** (et toute requête dont l'en-tête `Accept` ne contient pas `text/html`), puis sert `cli.php` en texte. Un **navigateur** reçoit une **302** vers la page HTML correspondante (`/quiz` → `quiz.html`). Les anciennes URL (`*.html`, `?page=`) marchent toujours |
| Parcours | 9 chemins propres : `/quiz`, `/quiz/N`, `/boutique`, `/equipe`, `/jeu`, `/defis`, `/joueurs`, `/jury`, `/traversee`. Navigation ← → affichée en bas de chaque écran |
| Interaction | `curl -d reponse=…` : la réponse est corrigée par le serveur et comptée dans `data/terminal.json` (totaux publics, aucun identifiant, écriture sous `flock`). Le même compteur s'affiche sur `quiz.html`, rafraîchi toutes les 15 s. Anti-rejeu : une réponse retenue par IP et par question (empreinte salée, fichier privé en 403), 1 POST toutes les 2 s (429). Une réponse illisible renvoie **400** et l'état ne change pas |
| Panache | Couleurs ANSI truecolor tirées de la palette du site, cadres et tableaux ASCII `┌┬┐`, barres de taux `█░`, bannière AUBE. `?couleur=0` donne du texte brut |
| Contraintes | Réponse en environ 0,05 à 0,07 s, 80 colonnes vérifiées sur toutes les pages, sans authentification |

### 4. Aman Technologies — Cyber Escape Challenge · salle 3 « Salle Cyber Escape »

**Ce qu'on a fait** : une section `cyber.html` **intégrée à l'application** (onglet de navigation, salle de la visite). Ce n'est pas une application à part. Elle repose sur un scénario et **6 énigmes**.

**Scénario** : le rançongiciel **ECLIPSE** verrouille le musée AUBE (une éclipse contre l'aube). Une note de rançon s'affiche, la mission est de ne pas payer, et il faut reprendre les 6 salles du plan dans l'ordre.

| # | Salle | Thème | Mécanique |
|---|---|---|---|
| 01 | Administration | Mot de passe | choisir le bon parmi 4 candidats |
| 02 | Messagerie | Hameçonnage | survoler ou toucher le bouton du mail pour voir l'URL réelle, puis saisir le vrai domaine |
| 03 | Hall d'accueil | Wi-Fi public piège (jumeau maléfique) | choisir parmi 4 réseaux selon la sécurité et le signal |
| 04 | Entrée du personnel | Ingénierie sociale (faux technicien) | trouver le bon numéro à rappeler : la carte de visite est un leurre, le registre est la bonne source |
| 05 | Archives · billetterie | Fuite de données par une API | lire une réponse JSON et un journal, puis saisir le champ de trop |
| 06 | Entrée principale | Code d'alarme | clavier dont 3 touches sont usées, plus un post-it |

**Choix**
- **Réponses vérifiables** avec des retours ciblés : « presque » (adresse complète), « leurre », « bonnes touches, mauvais code »… La saisie est normalisée (casse, accents, `https://`, `www.`).
- **Indices** : 2 par énigme, puis « Voir la solution ». Après chaque énigme, un encadré **« Pourquoi »** donne le réflexe à retenir.
- **Progression** : chrono, étoiles (3 moins les indices utilisés), points et bonus de vitesse. L'écran de victoire récapitule chaque salle, et le meilleur score est gardé dans le navigateur.
- **Bonus graphique** : le clavier d'alarme, le mail avec sa barre d'état et le post-it sont dessinés en CSS.
- La salle 2, « Salle des énigmes » (`jeu.html`), propose en plus un escape game de **6 verrous vérifiés côté serveur** : le fichier des réponses est refusé (403) et un score forgé est rejeté. Les commandes de vérification sont sur l'espace jury.

### 5. IUT de Bayonne — Conforme by design

**Ce qu'on a fait** : un site sans aucun traceur tiers, avec une mesure d'audience maison qui fonctionne et dont les statistiques sont publiques.

| Attendu officiel | Notre réponse |
|---|---|
| Mesure d'audience qui fonctionne | **Compteur maison** (`site/lib/audience.php`) : agrégats jour × page uniquement, **aucune IP, aucun cookie, aucun user-agent** enregistré. Il accepte seulement les POST de même origine (corps ≤ 256 octets, liste blanche de pages), écrit sous `flock` de façon atomique, plafonne par jour et purge après 13 mois |
| Statistiques lisibles | **Statistiques publiques** : `stats.html` (salle « Fréquentation du musée ») et `curl -s https://aremond.ovh/ndi2026/api/stats.php` (JSON en lecture seule, GET uniquement) |
| Aucun traceur avant le choix | Aucune requête de mesure avant un « Accepter ». Le choix est gardé 6 mois et peut être retiré depuis le pied de chaque page |
| Refuser aussi simple qu'accepter | **Bandeau symétrique** non bloquant : *Refuser* et *Accepter* côte à côte, même style, un clic chacun |
| Partage sur au moins 2 réseaux | 3 réseaux (LinkedIn, Facebook, Bluesky) en **simples liens**, sans script tiers ni requête avant le clic (`rel="noopener noreferrer"`) |
| Mentions et politique de confidentialité qui décrivent le site | `mentions-legales.html` : un traitement par section (hébergeur, comptes, scores, cookies techniques, audience, partage, stockage local détaillé clé par clé, droits, CNIL), en FR et en EN |
| PDF de 4 pages maximum | [`docs/conforme-registre.pdf`](docs/conforme-registre.pdf) : **3 pages**, avec l'URL, les statistiques, le **registre des traitements** et des captures en preuve. Il est régénéré par `npm run pdf:registre`, qui refuse de dépasser 4 pages |

---

## Accessibilité et ergonomie (sur tout le site)

| Point | Mise en œuvre |
|---|---|
| **Contrastes** | Palette unique (Tokyo Night + crème/papier, uniquement en variables CSS). Texte sur fonds animés au moins à 4,73:1. `prefers-contrast: more` est pris en compte (bordures en `currentColor`, tons renforcés) |
| **Clavier** | `focus-visible` conservé partout, ordre de tabulation testé (par exemple sélecteur produit → niveau → lecture épurée), focus gardé quand on bascule une option |
| **Mouvement** | `prefers-reduced-motion` respecté : animations remplacées par des fondus ou coupées, 3D et fonds animés désactivables, bouton pause sur les bandeaux animés |
| **Mobile** | Champs de saisie d'au moins 16 px (pas de zoom forcé sur iOS), cibles d'au moins 44 px, 0 débordement horizontal à 375 et 390 px (testé), barre d'onglets basse sur mobile |
| **Lecture épurée** | Mode anti-surcharge de la boutique : sans 3D ni animations, typo agrandie et aérée, contrastes pleins |
| **Bilingue intégral** | Bascule **FR / EN** sur toutes les pages, y compris les textes générés en JS, les données serveur et la version terminal. Un test de balayage vérifie qu'il ne reste aucun texte français en mode EN |
| **Lisible sans JS** | Visite guidée en simples liens `<a>` (`<nav aria-label>`). Pages et mentions rendues au build |
| **Annonces** | Résultats du guide des tailles, compteur d'avis et états de traversée annoncés via `aria-live` |

---

## Guide express du site

### Les salles (visite guidée)
Chaque salle porte un **cartel** (numéro, période, notice), un plan « vous êtes ici » et un lien **« Salle suivante »** en haut et en bas de page.

| # | Salle | Page | Défi |
|---|---|---|---|
| — | Le hall | `index.html` | sujet national : « Nous revenons de 2046 », frise 2006 → 2046 |
| 1 | La Traversée | `traversee.html` | Getlink |
| 2 | Salle des énigmes | `jeu.html` | escape game de 6 verrous (vérifiés côté serveur) |
| 3 | Salle Cyber Escape | `cyber.html` | Aman Technologies |
| 4 | Salle interactive | `quiz.html` | quiz de 15 questions en 3 catégories, plus le compteur des réponses envoyées par curl |
| 5 | Boutique du musée | `boutique.html` | Decathlon Caméléon |
| 6 | Les conservateurs | `a-propos.html` | l'équipe |
| 7 | L'association | `asso.html` | l'AEIC |
| 8 | Fréquentation du musée | `stats.html` | Conforme by design (statistiques publiques) |
| hors parcours | Espace jury · Règlement du musée | `jury.html` · `mentions-legales.html` | vérification des défis · confidentialité |

### La traversée (2 minutes)
1. Ouvrir **La Traversée** et toucher **« Mode traversée »** : le réseau est coupé pour 90 s, dans ce navigateur seulement.
2. Continuer la visite : les 5 événements arrivent (remous, tunnel sombre, contrôle britannique en anglais, retour en français, pause en famille avec le quiz).
3. Toucher un événement de la liste pour y aller directement, ou **« Arrêter la traversée »**.

### Le terminal (1 minute)
```bash
curl -s https://aremond.ovh/ndi2026/                  # sommaire
curl -s https://aremond.ovh/ndi2026/quiz/1            # une question
curl -s -d reponse=b https://aremond.ovh/ndi2026/quiz/1   # y répondre
```
Le compteur évolue aussi sur https://aremond.ovh/ndi2026/quiz.html (bloc « Depuis un terminal »).

---

## Organisation du dépôt

| Dossier | Contenu |
|---|---|
| `vitrine/` | Le site : projet Vite multi-pages, `src/config.js` (tout le contenu FR/EN), tests `test-*.mjs` |
| `site/` | Le backend PHP : `api/`, `lib/`, `data/`, `admin/`, `cli.php` (version terminal), `.htaccess` |
| `docs/` | Recherche sur l'événement, attendus des défis, registre Conforme (PDF) |
| `bin/` | Scripts de déploiement (sauvegarde, tests bloquants, smoke curl) |

```bash
cd vitrine && npm install && npm run build   # build statique → dist/
npm run dev                                  # serveur de développement
```
