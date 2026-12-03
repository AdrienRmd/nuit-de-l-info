# RAPPORT — correctifs v2 (R1 §2 : P1→P5, P9)

**Fait**
- **P1+P2 — `src/config.js`** : contenu réel avant sujet, d'après R1 §2.3. Calais 50.95° N 1.86° E ; Mulhouse 47.75° N 7.34° E (coucher 16h39, lever 08h01) ; les 14 cartes ; compteur 922 min (16h39 → 08h01 = 15 h 22, vérifié) ; mot AUBE ; « 6 177 étudiants, 79 hubs » (chiffres 2025 de `docs/01`). J'ai retiré l'altitude inventée. Les rôles narratifs des sections sont en commentaires (P6). La **structure de clés est conservée** (seuls des ajouts, que les sections lisent de façon optionnelle).
- **P3 — liens vers la v1** : la galerie rendait déjà `action` en `<a href>` (une URL passe en navigation normale) ; c'est configuré vers quiz et jeu. Éditorial : `lienBouton: '../boutique.html'` (déjà géré). Nuit : `navigation[]` accepte maintenant `{ libelle, action }`, et le clic n'est intercepté par Lenis que pour les ancres `#…` (avant, `querySelector('')` aurait levé une exception sur une URL). La nav mène à Accueil, Quiz, Cyber Escape, Caméléon et Équipe.
- **P4 — accessibilité** : `marquee.libelles` (le repli codé en dur n'est plus utilisé) ; `nuit.navLabel` → `aria-label` du `<nav>` ; paysage : **nouveau bouton pause** (WCAG 2.2.2, `aria-pressed`, `aria-label` tiré de `paysage.libelles`), qui fige l'ondulation des particules tandis que la caméra reste pilotée par le scroll. Il est absent en mode réduit et sans WebGL (dans ces cas rien ne bouge). Verre sombre, appui au pointer-down, cible de 44 px, en bas à gauche sur mobile.
- **P5 — restraint** : `global.curseurPersonnalise: false`, nouvelle clé `global.glitch: false`. Dans `transitions.js`, une garde renvoie une API inerte `{ declencher(){} }` : avant, l'absence de voile renvoyait `undefined` et `transitions.declencher()` plantait. Les points de navigation font un défilement immédiat en reduced-motion.
- **P9 — runtime** : `main.js` charge `content/vitrine.json` (fetch no-cache, abandon à 1,5 s), le fusionne en profondeur **dans** `CONFIG` (ce qui couvre aussi cursor.js et transitions.js), avec repli sur la CONFIG embarquée, puis applique `meta.titre/description`. Pas de top-level await (cible es2020). Le JSON est généré depuis config.js dans `public/content/` → `dist/content/`. Le README documente l'édition en prod et la régénération.

**Validé** : `node --check` OK sur les 6 fichiers JS modifiés ; `npx vite build` OK (727 ko / 202 ko gzip). Smoke test jsdom sur `dist/` servi en HTTP : liens galerie, éditorial et nav nuit corrects, `aria-label` présents, une surcharge JSON de test bien appliquée, titre d'onglet mis à jour, 0 section en secours (seules erreurs : WebGL absent dans jsdom, ce qui est attendu).

**Points ouverts**
- **P8 non traité** (hors liste numérotée) : Fraunces pour les titres de la v1, et la section crème S3 (`--paper`) qui sort de §12. C'est une décision de charte qui touche `site/` → à trancher par l'orchestrateur.
- `index.html` contient encore les nœuds `#curseur` et `#glitch-voile` (inertes) ; on peut les supprimer.
- Le JSON prime sur config.js : il faut le régénérer avant chaque build (commande dans le README).
- Pas encore de test visuel dans un vrai navigateur (P0) ; pas de déploiement (rôle ops).

---

# R2 : correctifs V4 → V9 (+ §2 textes)

- **V4, H1 lent** : le H1 de la galerie n'a plus de révélation (plus de `.apparait`), il est lisible dès la première frame où la section existe. Le délai de `content/vitrine.json` passe de 1,5 s à 0,8 s (le premier écran attend ce fetch avant de se construire ; sur le même serveur il prend quelques dizaines de ms).
- **V5, coutures de brume (cause trouvée)** : `base.css` pose `svg, canvas { max-width: 100% }`. Les couches de 200 % de large (2 périodes) étaient réduites à 1 période, donc après un décalage de 50 % on voyait leur bord droit. Les collines étaient touchées aussi. Correction : `.mq-couche { max-width: none }`. Génération : chaque octave a maintenant son propre décalage (entier en x pour rester tuilable), sinon leurs lignes de grille s'alignent et se renforcent en bandes verticales. Bords : chaque nappe est dans un cadre fixe `.mq-brume-cadre` qui porte le `mask-image` (fondu de 10 % à gauche et à droite), et le canvas défile dedans.
- **V6, blobs** : `nbFormes: 1`, couleurs pleines dérivées de la palette (color-mix accent/paper-2), plus aucun dégradé. Quand la forme est seule, elle occupe la colonne et le texte est centré verticalement (le vide au-dessus du texte disparaît). Nouvelle clé `editorial.photo` (ex. `content/equipe.jpg`) : elle remplit la forme avec le masque organique, prête pour la photo de 16h30 (déposer le fichier dans `/var/www/html/ndi2026/v2/content/` et éditer le JSON, sans rebuild).
- **V7** : bouton éditorial « Faire le quiz » → `../quiz.html`.
- **V8** : nav S5 alignée sur la v1 (libellés et ordre) : L'appli, Quiz, Caméléon, Escape game, L'équipe. Le 2ᵉ bouton de la galerie dit aussi « Jouer à l'Escape game ».
- **V9, points** : `main.js` pose `body.section-claire` quand la galerie ou l'éditorial est la section active, et `base.css` donne alors aux points un contour `color-mix(var(--bg) 50 %)` (survol : `--bg`, actif : accent inchangé).
- **§2, cadratins** : il n'en reste aucun dans le contenu de la vitrine (titre, description, coins S2, repère S4 → « · » ou « : »).

**Validé** : `node --check` OK sur `main.js`, `config.js`, `transitions.js` et les 5 sections ; `npx vite build` OK ; JSON régénéré depuis `config.js`. Smoke test jsdom sur `dist/` : H1 sans classe d'animation, 2 cadres de brume, 1 forme (`data-formes=1`), liens et libellés conformes.

**Points ouverts** : les coutures V5 n'ont été vérifiées qu'à la lecture du code (jsdom n'a pas de canvas) → **re-capture visuelle** à 390 et 1440 px après le déploiement, comme le recommande R2. Le `<title>` statique de `index.html` reste « AUBE — Vitrine » jusqu'à l'exécution du JS (hors `src/`, pas touché). Pas de déploiement (rôle ops) ni de git.
