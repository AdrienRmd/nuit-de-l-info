# DEFIS-PC -- Audit pre-gel des 5 defis souscrits

> Branche : `lane-pc-defis` -- Base : `cbc19ab` -- Genere le 04/12/2026 05h32 Paris (UTC+1)
> Gel des rendus : 08h01 Paris. Temps restant ~2h30.

---

## Tableau de synthese

| # | Defi | Partenaire | Verdict | Emplacement principal | Action de rattrapage |
|---|------|------------|---------|-----------------------|----------------------|
| 1 | Description Produit Cameleon | Decathlon Digital | **PARTIEL** | `vitrine/boutique.html` + `vitrine/src/pages/boutique.js` | N3b (synthese audio) absent -- ajouter `SpeechSynthesis` sur le bouton lecture epuree (30 min) |
| 2 | Mission sous la Manche | Getlink | **LIVRE** | `vitrine/traversee.html` + `vitrine/src/lib/traversee.js` + `vitrine/src/sw/sw.js` | Aucune -- 6/6 criteres complets |
| 3 | curl-moi ca | Othila Academy | **LIVRE** | `site/cli.php` + `site/.htaccess` | Aucune -- 4/4 paliers complets |
| 4 | Cyber Escape Challenge | Aman Technologies | **LIVRE** | `vitrine/cyber.html` + `vitrine/src/pages/cyber.js` | Aucune -- 6 enigmes (au-dela des 2-3 demandees) |
| 5 | Conforme by design | IUT Bayonne | **LIVRE** | `vitrine/mentions-legales.html` + `site/api/stats.php` + `docs/conforme-registre.pdf` | Aucune -- 6/6 criteres + PDF 3 pages |

**Bilan : 4 LIVRE, 1 PARTIEL (Decathlon N3b).**

---

## Detail par defi

### 1. Decathlon -- Description Produit Cameleon (Smart description)

**Page jury** : `vitrine/boutique.html` (accede via navigation "La Boutique" / "Salle des innovations")

| Niveau | Critere | Fichiers cles | Statut | Preuve visible |
|--------|---------|---------------|--------|----------------|
| N1 | Interface a geometrie variable | `boutique.js:100-119` (analyse()), `config.js:690`, `boutique.css` | LIVRE | Chaussettes = skin chaleureuse ; Velo Gravel = skin technique. Score affiche en bas. Transition 240ms. |
| N2a | Guide des tailles intelligent | `boutique.js:196-291`, `config.js:364-436` | LIVRE | Champ numerique par produit (pointure ou taille cm). Reponse temps reel, 5 grilles differentes. |
| N2b | Seconde Vie / reparabilite | `boutique.js:293-302`, `config.js:438-465` | LIVRE | 3 items par produit (Atelier/Garantie/Occasion pour velos, Reprisez/Recyclez pour chaussettes). |
| N3a | Lecture epuree | `boutique.js:22-31,868-879`, `boutique.html:40`, `boutique.css` | LIVRE | Bouton toggle #lecture-epuree. Desactive 3D/animations. Persiste localStorage. |
| N3b | Synthese audio | -- | **ABSENT** | Aucune implementation SpeechSynthesis ou Web Audio API detectee. |
| N3c | Ajustement typographique | `vitrine/src/lib/typo.js:19-31` | LIVRE | Espaces fines insecables, apostrophes typographiques, adapte FR/EN. Universel. |
| N4a | Debutant / Expert | `boutique.js:33-41,676-722`, `config.js:467-615`, `boutique.html:35-39` | LIVRE | Toggle Debutant/Expert. Moteur deterministe (score >= 12 = expert par defaut). Persiste localStorage. |
| N4b | Tri intelligent des avis | `vitrine/src/lib/moteur-avis.js`, `boutique.js:723-833`, `config.js:617-688` | LIVRE | Score 0-100 (longueur, terrain, nuance, votes, recence). Filtres note/terrain/niveau/themes. 6-8 avis demo/produit. FLIP animation. |

**Donnees** : `site/data/produits.json` (5 produits), `vitrine/src/data/produits-embarques.js` (fallback offline), `decathlon-data/` (JSON sources Decathlon).

**Tests** : `vitrine/test-cameleon.mjs` (N1-N2, 193 assertions), `vitrine/test-cameleon-n4.mjs` (N4, 125 lignes).

**ECART** : N3b (synthese audio) non implemente. Seul element manquant du defi.

**Rattrapage possible** : Brancher `window.speechSynthesis.speak()` sur le contenu texte de la fiche produit quand le mode lecture epuree est actif. ~30 min de dev + test. Priorite moyenne (bonus N3).

---

### 2. Getlink -- Mission sous la Manche

**Page jury** : `vitrine/traversee.html` (accede via navigation "La Traversee" / "Salle du voyage")

| Critere officiel | Fichiers cles | Statut | Preuve visible |
|------------------|---------------|--------|----------------|
| Hors-connexion / degrade | `vitrine/src/sw/sw.js` (precache multi-tier, 4s timeout network-first), `traversee.js` | LIVRE | SW enregistre au build. Quiz, escape, boutique jouables offline. `?nosw=1` pour desactiver. |
| Maintien fonctionnalites essentielles | `sw.js` (cache pages + data/*.json + assets), `traversee.js` | LIVRE | Quiz 15 questions, escape game, produits, navigation -- tout en cache local. |
| Reaction a plusieurs evenements (5) | `config.js:1160-1180`, `traversee.js`, `train.js` | LIVRE | 5 evenements sur 90s : Remous (5s, tremblement), Tunnel (18s, mode sombre), Anglais (34s, force EN), Francais (50s, retour langue), Famille (62s, lien quiz). |
| Messages clairs | `traversee.js:101-204`, `config.js`, `traversee.css` | LIVRE | Bandeau translucide : titre + explication a chaque evenement. Point colore (orange=simu, rouge=reel). Barre de progression + mini-train. `role="status" aria-live="polite"`. |
| Integration sujet principal | `traversee.html`, `jury.html`, `config.js` (visite.salles) | LIVRE | Salle 1 du musee ("Le trajet du retour"). Lien pied de page global. Etat traverse les pages. Page jury avec instructions de test. |
| Familial + bilingue | `config.js` (FR+EN complet), `langue.js`, `traversee.js` | LIVRE | Contenu familial (aventure positive). Evenement "Pause en famille" (quiz). FR/EN complet. Evenement "Controle britannique" force EN. |

**Tests** : `vitrine/test-traversee.mjs` (screenshots 5 evenements, verification offline quiz).

**ECART** : Aucun. 6/6 criteres satisfaits.

---

### 3. Othila -- curl-moi ca

**Point d'entree jury** : `curl -s https://aremond.ovh/ndi2026/`

| Palier | Fichiers cles | Statut | Preuve visible |
|--------|---------------|--------|----------------|
| Accueil (eliminatoire) | `cli.php:765-779`, `.htaccess:32-40` | LIVRE | Texte brut (Content-Type: text/plain). Logo ASCII, description 3 lignes, liste des commandes curl. Detection UA (curl/wget/httpie/xh). |
| Parcours (6 pts) | `cli.php:369-785`, `.htaccess:42-54` | LIVRE | 8 ecrans : `/quiz`, `/jeu`, `/equipe`, `/boutique`, `/joueurs`, `/traversee`, `/jury`, `/` (accueil). Contenu reel du site. |
| Interaction (6 pts) | `cli.php:443-482`, `site/data/terminal.json`, `vitrine/src/pages/quiz-terminal.js` | LIVRE | `curl -d reponse=b URL/quiz/2` modifie terminal.json. Visible terminal (tableau ascii) ET web (encart quiz-terminal). Anti-rejeu + rate-limit 2s. |
| Panache (6 pts) | `cli.php` (integral) | LIVRE | Palette ANSI Tokyo Night (6 couleurs RGB). Box drawing (double + arrondi). Barres de progression (bloc/shade). Etoiles produits. Emojis sections. 80 col strict, word-wrap unicode-aware. |

**Tests** : Commit 7bf3bb5 confirme deploiement.

**ECART** : Aucun. 4/4 paliers + lien sujet national.

---

### 4. Aman -- Cyber Escape Challenge

**Page jury** : `vitrine/cyber.html` (accede via navigation "La Salle forte" / "Salle 8 du musee")

| Critere officiel | Fichiers cles | Statut | Preuve visible |
|------------------|---------------|--------|----------------|
| Section dans l'appli principale | `vitrine/cyber.html`, `vitrine/src/pages/cyber.js` | LIVRE | Integre dans le menu principal. Salle 8 du musee. Pas d'appli independante. |
| 2-3 enigmes | `cyber.js:30-50`, `config.js:904-1098` | LIVRE (x2) | **6 enigmes** : mot de passe, hameconnage, Wi-Fi public, ingenierie sociale, fuite API, code alarme. Depasse le minimum 2-3. |
| Reponses verifiables | `cyber.js:292-415` (6 fonctions de verification) | LIVRE | Verification 100% front-end. Feedback instantane (vert = juste, rouge = rate). 2 indices + solution par enigme. |
| Lien contexte appli | `config.js:913-921` | LIVRE | Scenario ransomware ECLIPSE dans le musee (03/12/2026 22h10). Salles = vrais lieux du musee. Liens quiz.html + jeu.html. |
| Bonus graphique 2D/3D | `cyber.html`, `cyber.css` (604 lignes) | LIVRE | 7 elements visuels : clavier alarme interactif, affiche Wi-Fi, carte de visite, terminal API, post-it, email phishing, registre papier. Animations CSS (entree 520ms, refus 380ms). |

**Extras** : Scoring (3 etoiles/salle, bonus vitesse), progression lineaire 6 salles, chrono live, record localStorage, bilingue FR/EN complet.

**Tests** : Commit 7c402f2 confirme deploiement.

**ECART** : Aucun. Tous criteres satisfaits + bonus graphique.

---

### 5. IUT Bayonne -- Conforme by design

**Pages jury** : `vitrine/mentions-legales.html` + `vitrine/stats.html` + `docs/conforme-registre.pdf`

| Critere officiel | Fichiers cles | Statut | Preuve visible |
|------------------|---------------|--------|----------------|
| Mentions legales + confidentialite | `config.js:1100-1123` (FR), `config.js:2367-2386` (EN), `mentions-legales.html` | LIVRE | 13 sections : editeur (IUT LCO), hebergeur (OVH Gravelines), 4 traitements decrits, droits RGPD. Bilingue. |
| Partage >= 2 reseaux | `config.js:186-195` (FR), `config.js:1580-1585` (EN), `rendu.js` | LIVRE | 3 reseaux : LinkedIn, Facebook, Bluesky. Liens simples (pas de script externe, 0 traceur). |
| Mesure d'audience fonctionnelle | `site/lib/audience.php`, `site/api/audience.php`, `site/api/stats.php`, `vitrine/src/lib/audience.js`, `vitrine/stats.html` | LIVRE | Compteur maison : jour + page → compteur. Zero IP, zero cookie, zero identifiant. API publique JSON. Page stats.html avec tableaux. Retention 13 mois. |
| Aucun traceur avant choix | `audience.js:44-54`, `site/.htaccess:71` (CSP strict) | LIVRE | 0 requete avant "Accepter". CSP `default-src 'self'`. Teste : 0 requetes cross-origin sur 11 pages. |
| Refus = acceptation (symetrie) | `audience.js:82-86`, `test-conforme.mjs:71-74` | LIVRE | Boutons 120x40 px identiques (taille, fond, police, bordure). 1 clic chacun. Lien pied de page pour revenir sur son choix. |
| PDF <= 4 pages | `docs/conforme-registre.pdf` (3 pages, 1.3 Mo) | LIVRE | P1 : URL + visite temoin + captures bandeau. P2 : Registre art. 30 RGPD (4 traitements). P3 : Preuves code + 54 tests auto + commandes curl. |

**Tests** : `vitrine/test-conforme.mjs` (54 assertions OK), `vitrine/test-csp.mjs` (0 violation CSP). Commit fbf1d39.

**ECART** : Aucun. 6/6 criteres satisfaits.

---

## Sujet national : "Musee des reussites de l'Humanite" (2026)

Le retheme narratif est deploye (commits 0b351f3 + merge 1f29bb3) : hall d'entree "revenus de 2046", 7 salles thematiques + visite guidee FR/EN. Chaque defi est une salle du musee. Service Worker renouvele.

---

## Resume des ecarts

| Ecart | Defi | Gravite | Rattrapage avant 08h01 |
|-------|------|---------|------------------------|
| N3b synthese audio absente | Decathlon Cameleon | Faible (bonus N3) | Oui : `SpeechSynthesis` API sur bouton lecture epuree (~30 min) |

**Aucun autre ecart detecte sur les 5 defis.**

---

## SHA du rapport

Branche : `lane-pc-defis`
Base : `cbc19ab1f8eb1d4b763438fa0dfe04f752b94b2c`
SHA du commit de ce rapport : _a remplir apres push_
