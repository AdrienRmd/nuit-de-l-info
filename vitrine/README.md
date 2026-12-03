# AUBE — Vitrine (5 sections hero immersives)

> Nuit de l'Info 2026 · IUT du Littoral Côte d'Opale · construit en une nuit par une équipe de 5 agents.
> **En ligne : https://aremond.ovh/ndi2026/v2/** (l'appli AUBE v1 reste sur /ndi2026/)

## Lancer le projet
```bash
cd vitrine
npm install        # vite, three, gsap, lenis
npm run dev        # dev server (port 5180)
npm run build      # build statique → dist/ (base './' : déployable partout)
```
Déploiement : `sudo cp -r dist/* /var/www/html/ndi2026/v2/ && sudo chown -R www-data:www-data /var/www/html/ndi2026/v2`

## Architecture — la souplesse AVANT TOUT
**Tout le contenu (textes, chiffres, liens, libellés accessibles, densités) vit dans `src/config.js`.**
Adapter le site au sujet national (révélation jeudi 03/12 16h39) = éditer ce fichier UNIQUEMENT.

### Éditer le contenu SANS rebuild : `content/vitrine.json`
Au démarrage, `src/main.js` charge `content/vitrine.json` (à côté de `index.html`) et le **fusionne en profondeur** dans `CONFIG` :
- un objet ne remplace que les clés qu'il donne (ex. `{"editorial":{"bouton":"…"}}` suffit) ;
- un tableau ou une valeur simple remplace entièrement l'ancien ;
- fichier absent, JSON invalide ou réponse > 1,5 s → repli silencieux sur la `CONFIG` embarquée.

Source : `public/content/vitrine.json` (Vite le copie tel quel dans `dist/content/`).
En prod, éditer directement `/var/www/html/ndi2026/v2/content/vitrine.json` (`sudo`, puis `chown www-data`). C'est pris en compte au rechargement, sans build (`cache: no-cache`).
⚠ Le JSON **prime** sur `config.js` : si vous modifiez `config.js` puis faites un build, régénérez le JSON (sinon l'ancien JSON écrase vos changements) :
```bash
node -e "import('./src/config.js').then(m=>require('fs').writeFileSync('public/content/vitrine.json',JSON.stringify(m.CONFIG,null,2)+'\n'))"
```

### Liens vers l'appli v1
v2 est servi sous `/ndi2026/v2/` : les modules v1 sont en `../quiz.html`, `../jeu.html`, `../boutique.html`, `../a-propos.html`.
`galerie.boutons[].action`, `editorial.lienBouton` et `nuit.navigation[]` (`{ libelle, action }`) acceptent une URL ou une ancre `#hero-n`.

```
index.html              shells de sections (vides) + curseur + points + voile glitch (curseur et glitch désactivés : `global.curseurPersonnalise` / `global.glitch`)
src/main.js             Lenis + GSAP + ScrollTrigger — UNE boucle rAF (gsap.ticker)
src/config.js           ⬅ TOUT LE CONTENU (repli embarqué)
public/content/vitrine.json ⬅ surcharge lue au runtime (édition sans rebuild)
src/cursor.js           curseur custom (pointer fine + motion OK)
src/transitions.js      glitch RVB entre sections
src/styles/variables.css palette (registre ~/CHARTES-COULEURS.md §12 + extension vitrine)
src/styles/base.css     reset, .hero, .apparait, points, glitch
src/sections/hero-*.js  1 section = 1 module initX(el, ctx) → { destroy() }
src/styles/hero-*.css   1 section = 1 feuille
public/fonts/           Fraunces + Space Grotesk (auto-hébergées — zéro dépendance runtime)
RAPPORT-*.md            1 rapport par section : choix techniques et maths expliquées
```

## Les 5 sections (détails dans RAPPORT-<section>.md)
1. **Galerie courbée** — cartes sur un cylindre CSS 3D (`rotateY(θ) translateZ(−R)`), défilement infini, glisser inertiel, survol qui ralentit.
2. **Marquee typographique** — mot géant en boucle, collines SVG + brume fBm canvas, vitesse pilotée par la vélocité du scroll (s'inverse en remontant).
3. **Éditorial crème** — titre révélé ligne par ligne (masque overflow), formes organiques `clip-path` (série de Fourier), compteur indexé sur la progression du scroll.
4. **Paysage 3D brumeux** — terrain Three.js déformé par bruit simplex « ridged fBm », FogExp2, particules ondulantes, caméra sur Bézier pilotée au scroll + parallaxe souris.
5. **Nuit cinématique** — temple low-poly, lune + halo, torches vacillantes (PointLights), mot géant révélé lettre par lettre en glitch, orbite caméra au scroll.

## Performance & accessibilité (contrat commun)
- UNE boucle rAF (Lenis dans `gsap.ticker`) · scènes pausées hors écran (IntersectionObserver) · `devicePixelRatio` ≤ 2 · charges réduites sur mobile (`ctx.mobile`) · `destroy()` partout
- `prefers-reduced-motion` : versions fondu/statique · `prefers-reduced-transparency` · `prefers-contrast` · vrais boutons, focus visible, labels
- Zéro dépendance runtime externe (polices auto-hébergées, visuels générés en code)

## Adapter au sujet (checklist 16h39)
1. Lire le sujet → `docs/08-sujet-2026.md` (capture par `bin/rescrape-defis.sh`)
2. `src/config.js` : titre/accroche (S1), marque+coins (S2), surtitre/titre/textes/chiffre (S3), textes+étiquettes (S4), mot/texte/nav (S5)
3. Liens vers les modules v1 : déjà branchés (voir « Liens vers l'appli v1 »)
4. Petit changement de texte → `content/vitrine.json` en prod, sans build. Sinon `npm run build` (après régénération du JSON) + déploiement

## Notes
- Bundle 725 ko (202 ko gzip — three+gsap) : acceptable pour une vitrine ; code-split possible plus tard
- Le canal CDP de Chrome est HS sur la machine cette nuit (cf. intercom) → validations par smoke test jsdom + curl
