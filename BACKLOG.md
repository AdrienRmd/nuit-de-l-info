# BACKLOG — boucle Claude (auto-alimenté, coché = fait+déployé)

## Règles pour les missions
- Une seule case à la fois (la boucle prend la première non cochée).
- En fin de mission : ajouter au MAXIMUM 3 nouvelles cases sobres et réellement utiles (jamais de refonte, jamais hors charte AGENTS.md).
- Les tâches humaines (inscriptions, nom d'équipe, contenu réel) sont INTERDITES ici : elles vont dans « Réservé humain ».

## À faire
- [x] **Audit code complet** — lecture de tout `vitrine/src/**` + `site/{api,lib}/*.php` + `js` porté : bugs, doublons, trous (validation, XSS, fuites), dette. Écrire `~/rapports/<ts>_claude_audit-code.md` puis ajouter les correctifs trouvés comme nouvelles cases SOUPESSEMENT.
- [x] **Méta og: + og-image** — balises og:title/description/image sur les 6 pages (config.js → plugin rendu), og-image générée en code (SVG/canvas → PNG data-URI ou /assets, 1200×630, palette charte, zéro ressource externe).
- [x] **Robots de partage → HTML, pas cli.php** — `site/.htaccess` sert cli.php à tout client sans `text/html` dans Accept : facebookexternalhit, Twitterbot, Discordbot (Accept `*/*`) reçoivent le texte ASCII → og: invisibles. Exclure ces UA (`facebookexternalhit|Twitterbot|Discordbot|Slackbot|LinkedInBot|WhatsApp|TelegramBot`) des 2 RewriteCond ; vérif `curl -A Discordbot -H 'Accept: */*'` contient `og:image`.
- [x] **Smoke test og dans deploy-pivot.sh** — après rsync : `og-image.png` en 200 `image/png` et `og:image` présent dans les 6 pages (`?html=1`), sinon rollback.
- [x] **Régénérer l'og-image après 16h39** — mettre à jour `meta.og.visuel` (nom d'équipe / mot du sujet) dans `config.js` puis `cd vitrine && npm run og && npm run build`.
- [x] **Brume : couture bas de hero + grain** — corriger la couture visible en bas du hero (masque dégradé) et affiner le grain (moins de taches floues, « écran sale ») ; GARDER l'animation (directive utilisateur : fond animé) mais intensité réduite sur les pages modules.
- [x] **Mobile : nav points masquée + topbar « L'équipe » coupé** — masquer la navigation par points sous 640px ; éviter la coupure du dernier item de la barre (masque de défilement propre).
- [x] **FPS adaptatif du fond animé** — mesurer le framerate ; si < 40 fps soutenu → basculer automatiquement sur le repli prêt (20 Hz ou 2 nappes) ; reduced-motion déjà OK.
- [x] **Page jury (squelette)** — `jury.html` dans le projet Vite : un bloc par défi « comment tester en 30 s » (escape : réponses jamais côté client/temps serveur ; curl : commande à copier ; Caméléon : lien ; Getlink : bouton traversée), style v2 sobre, lien discret dans le pied de page.
- [x] **Getlink v1** — service worker : cache pages+polices, network-first sur `data/*.json`, JAMAIS `api/` ni `admin/`, version de cache incrémentée par le build ; bouton « Mode traversée » (simulation coupure réseau, 5 événements, tremblement off en reduced-motion) sur une page ou section dédiée.
- [x] **Ménage prod v1** — vérifier les dépendances de admin (css/style.css ?), puis proposer la liste EXACTE des fichiers v1 morts à retirer de /var/www (la boucle exécutera via un ticket dédié, pas cette case).
- [x] **Exécuter le ménage v1 (ticket ops)** — appliquer `RAPPORT-menage-v1.md` §3/§5 : backup tar, `rm` des 8 fichiers v1 (`js/*`, `css/boutique.css`, `style.css` racine) + 46 assets orphelins (liste à recalculer si redéploiement entre-temps) ; GARDER `css/style.css` (admin) ; vérif `css/style.css` 200, admin 401, smoke `deploy-pivot.sh --no-build`.
- [x] **deploy-pivot.sh : livrer css/style.css + purger les assets orphelins** — ajouter `rsync site/css/style.css "$PROD/css/"` (l'admin en dépend, aujourd'hui reliquat v1 non déployé) + smoke `css/style.css` 200 ; après rsync dist, supprimer les `assets/*` absents de `vitrine/dist/assets` (pas de `--delete` global : data/ et backend doivent rester).
- [x] **Vestiges v1 toujours en prod** — la case « Exécuter le ménage v1 » est cochée mais `js/*`, `css/boutique.css` et `style.css` racine sont encore dans /var/www/html/ndi2026 (constat 03/12) : ticket ops (backup tar puis `rm` ciblé), vérif admin 401 + `css/style.css` 200.
- [ ] **Robustesse runtime front (audit 08h59)** — `main.js` pagehide : ne rien détruire si `e.persisted` (retour arrière bfcache = sections 3D mortes) ; `cursor.js` : stopper la boucle rAF à convergence, relancer au pointermove ; `boutique.js` : défauts si avis/images/note absents + href produit limité à `^https?://` ; `quiz.js:215` : ne remplacer les questions que si `i===0 && !locked`. Rapport `~/rapports/20261203-0859_claude_audit-code.md`.
- [ ] **En-têtes sécurité pages publiques (ticket ops, site/.htaccess)** — ajouter X-Frame-Options SAMEORIGIN, Referrer-Policy same-origin, CSP prudente (default-src 'self' ; img-src 'self' data: contents.mediadecathlon.com ; style-src 'self' 'unsafe-inline' ; script-src 'self') ; vérifier les 6 pages + admin + console sans violation avant déploiement.
- [ ] **Images produits locales** — copier les 2×N images Decathlon utilisées (boutique) dans `vitrine/public/produits/` (WebP ≤ 80 Ko) et pointer l'embarqué dessus ; charte « zéro externe » + prérequis Getlink hors ligne (repli : URL distante si le local manque).
- [x] **Banc de test local versionné** — script `vitrine/banc.sh` (dist + backend `site/` en liens dans `vitrine/.banc/ndi2026`, `php -S 127.0.0.1:8099`, `.banc` ignoré par git) pour que `shot-pivot.mjs`/`shot-brume.mjs` tournent sans reconstitution manuelle à chaque boucle.
- [ ] **Brancher le bouton jury sur Getlink** — une fois le mode traversée livré : activer `#jury-traversee` (`jury.html`, retirer `disabled` + la note `pages.jury.getlink.bientot`) pour lancer la simulation, même comportement que le bouton de la page dédiée.
- [ ] **Smoke jury dans deploy-pivot.sh** — ajouter `jury.html` aux deux boucles de pages (200 + `og:image`) et vérifier que les commandes affichées tiennent leur promesse (`.reponses.json` → 403, POST `api/score.php` → 410).
- [ ] **Smoke Getlink dans deploy-pivot.sh** — après rsync : `sw.js` en 200 `javascript` contenant `const VERSION = '<12 hex>'` (version ≠ celle du backup = cache bien renouvelé) et `traversee.html` en 200 + `og:image` ; sinon rollback. Test complet local : `node vitrine/test-traversee.mjs` (banc 8099).
- [ ] **Traversée lisible au curl (ticket backend site/)** — ajouter `traversee` (et `jury`) à la RewriteRule de `site/.htaccess` + un rendu texte dans `cli.php` (5 événements, ce qui marche hors ligne) ; aujourd'hui curl reçoit le HTML brut de ces deux pages.
- [ ] **Anglais étendu aux libellés JS** — pendant « Contrôle britannique », les textes posés par JS (quiz : Suivant/verdicts ; jeu : messages `pages.jeu.msg`) restent en français : ajouter leurs clés à `CONFIG.i18n.en` et les lire via `texte()` de `lib/traversee.js` (écoute `aube:langue`).
- [ ] **Gate test:robustesse avant déploiement** — dans `deploy-pivot.sh`, après `npm run build` et avant rsync : `cd vitrine && npm run test:robustesse` (vite preview :8097, 13 tests : boutique données corrompues, quiz tardif, pagehide persisted) ; échec → abandon sans toucher la prod.

## Réservé humain (bloquant, ne PAS faire)
- Inscription équipe hub IUT LCO + chef d'équipe + comptes + Discord officiel (avant 12h si possible)
- Nom d'équipe + e-mail de contact + membres → `data/equipe.json` via admin (page L'équipe vide aujourd'hui)
- Pitch : qui filme, créneau 04h-05h
