# CONTRAT VITRINE — à lire AVANT de coder une section

> Projet : vitrine de 5 sections hero (Nuit de l'Info 2026). Orchestrateur : session w19:p1.
> Ce document fait foi. Toute question d'architecture se règle par lui.

## Architecture (DÉJÀ EN PLACE — ne pas modifier)

```
vitrine/
  index.html            # shells <section> vides + curseur + points + voile glitch
  src/main.js           # Lenis + GSAP + ScrollTrigger, UNE boucle rAF, init des sections
  src/config.js         # ⚠ TOUT LE CONTENU EST ICI (souplesse : adaptation 16h39 = éditer config)
  src/cursor.js         # curseur custom (fait)
  src/transitions.js    # glitch RVB (fait)
  src/styles/variables.css  # palette + typo (fait — s'y référer, ne pas créer de couleurs)
  src/styles/base.css       # reset, .hero, .apparait, curseur, points, glitch (fait)
  src/styles/hero-<cle>.css  # ← TOI
  src/sections/hero-<cle>.js # ← TOI
  public/fonts/*.woff2  # Fraunces (display) + Space Grotesk (sans) auto-hébergées
```

## Ta mission (1 section = 2 fichiers)

| Agent | Fichiers | Spec fonctionnelle |
|---|---|---|
| galerie | `src/sections/hero-galerie.js` + `src/styles/hero-galerie.css` | voir « SPEC S1 » |
| marquee | `src/sections/hero-marquee.js` + `src/styles/hero-marquee.css` | « SPEC S2 » |
| editorial | `src/sections/hero-editorial.js` + `src/styles/hero-editorial.css` | « SPEC S3 » |
| paysage | `src/sections/hero-paysage.js` + `src/styles/hero-paysage.css` | « SPEC S4 » |
| nuit | `src/sections/hero-nuit.js` + `src/styles/hero-nuit.css` | « SPEC S5 » |

## Contrat d'interface (OBLIGATOIRE)

```js
// hero-<cle>.js — export nommé exact
import { CONFIG } from '../config.js'   // ou reçoit config via ctx
export function initX(el, ctx) {
  // el = l'élément <section> ; ctx = { gsap, ScrollTrigger, lenis, reduit, mobile, config }
  // 1. construire le DOM depuis ctx.config (createElement ou innerHTML propre — JAMAIS de texte en dur)
  // 2. animations GSAP/ScrollTrigger/rAF personnelles
  // 3. IntersectionObserver : PAUSER hors écran (scenes 3D, marquee, timers lourds)
  // 4. respecter ctx.reduit (fondus au lieu de mouvement) et ctx.mobile (charges réduites)
  return {
    destroy() { /* retirer listeners/observers/renders — appelé au pagehide */ },
    initiales() { /* optionnel : renvoyer un tableau de promesses de préchargement */ }
  }
}
```

- **AUCUN texte/label en dur** : tout vient de `ctx.config` (clé = CONFIG.<cle>).
- **Aucune couleur nouvelle** : uniquement les variables de `variables.css` (+ dérivés rgba/color-mix des ces variables). Police display = `var(--font-display)`, sans = `var(--font-sans)`.
- **Zéro dépendance de plus** : three / gsap / lenis déjà installés. Rien d'autre (pas de Google Fonts, pas d'images externes — visuels générés en code).
- Ne touche à AUCUN autre fichier (main.js, config.js, index.html…). Si un contrat te manque → note-le dans `RAPPORT-<cle>.md` à la racine de vitrine/, ne modifie rien d'autre.
- **Commentaires en français pédagogiques** : l'utilisateur est étudiant et veut COMPRENDRE — explique les maths (courbe, bruit, projections caméra) là où c'est non trivial.

## Qualité (critères d'acceptation)

1. **Performance** : 60 fps visés — pauser via IntersectionObserver (`el` hors écran → pas de render), `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`, charges mobiles réduites via `ctx.mobile`.
2. **Accessibilité** : vrais `<button>`/`<a>`, `aria-label` si icônes seules, contrastes AA (encre sur clair, texte sur sombre), `prefers-reduced-motion` via `ctx.reduit` (versions fondu/statique).
3. **Responsive** : testé en pensée 390px — typographie `clamp()`, pas de débordement (`overflow-x:hidden` global déjà posé).
4. **Jamais** de `scrollIntoView()`/scroll automatique au chargement initial.
5. Validation avant de rendre : `node --check src/sections/hero-<cle>.js` (syntaxe) — PAS de `npm run build` (l'orchestrateur build).
6. Livrer aussi `RAPPORT-<cle>.md` : 10 lignes max — ce qui est fait, choix, comment adapter depuis config.js, points ouverts.

## SPEC S1 — Galerie courbée (fond clair, CSS 3D)
- Fond `var(--paper)`, kicker + titre display + accroche + 2 boutons (styles à toi, cohérents base.css).
- 12-15 cartes (nb = `config.nbCartes`) sur une **courbe concave** : imagine un cylindre virtuel, chaque carte = `rotateY(θ) translateZ(-R)` ; les cartes des bords sont plus grandes ET inclinées vers le centre (`perspective` sur le conteneur, cartés en `transform-style: preserve-3d`). Répartition : `θ = i / nb * 2π`.
- Défilement **infini lent** (`config.vitesseBase`) : incrément d'angle par frame ; wrap modulo 2π (jamais de croissance infinie).
- Interaction : glisser (Pointer Events + capture, vitesse du doigt = inertie à la libération, amortissement ~0.95) ; scroll Lenis sur la section accélère aussi le défilement (`lenis.on('scroll')` ou ScrollTrigger onUpdate → vitesse cible).
- Survol d'une carte : éclaircir + ralentir la vitesse cible (×0.35).
- `ctx.reduit` : pas d'auto-défilement, cartes statiques en arc.

## SPEC S2 — Bandeau typographique géant (N&B)
- Paysage plein écran **noir et blanc brumeux** généré en code : collines SVG ondulées (`<path>` avec `feTurbulence`/`feGaussianBlur` pour la brume) ou canvas — légère dérive lente.
- Mot de marque (`config.marque`) en lettres géantes fines (clamp jusqu'à ~18vw, `var(--font-display)` weight 300, blanc), répété avec séparateur `config.separateur`, **marquee infini** : deux copies côte à côte, `translateX` bouclé modulo largeur.
- Vitesse pilotée par la **vélocité du scroll** (Lenis `velocity`) — s'inverse en remontant. Interpoler doucement (lerp 0.08) pour éviter les à-coups.
- Textes techniques 4 coins (`config.coins`), mono/petit, gris.
- `ctx.reduit` : vitesse nulle, position statique.

## SPEC S3 — Éditorial (fond crème, magazine)
- Fond `var(--paper)`, surtitre, titre énorme 2-3 lignes (`config.titreLignes`) en display gras, bouton pilule noir.
- **Révélation ligne par ligne** : chaque ligne dans un wrapper `overflow:hidden`, translateY(110%) → 0 au ScrollTrigger d'entrée de section (stagger 90ms).
- Colonne gauche : 3 formes (`config.nbFormes`) **découpées par masques organiques** : `clip-path` avec des courbes animées (animer des points du polygon via rAF lent OU plusieurs keyframes CSS) — déformation douce continue.
- Grand chiffre `config.chiffre.valeur` : **compteur 0 → valeur** sur la progression du ScrollTrigger de la section (texte via `textContent`, tabular-nums).
- `ctx.reduit` : apparitions en fondu, compteur direct à la valeur.

## SPEC S4 — Paysage 3D brumeux (Three.js)
- Import `import * as THREE from 'three'` — renderer WebGL sur canvas plein écran de la section.
- **Terrain** : `PlaneGeometry` (segments ~140×140 desktop / 80 mobile), déplacement des vertices par bruit **Simplex/Perlin implémenté en JS** (fonction maison ~30 lignes, commentée — ou import 'three/examples/jsm/utils/...' interdit, code la tienne), relief style montagnes, matériau `MeshStandardMaterial` gris-bleu froid.
- **Brouillard dense** : `scene.fog = new THREE.FogExp2(couleur, config.brume)` ; lumière froide (DirectionalLight bleutée + faible ambient).
- **Particules** premier plan : `THREE.Points` (nb selon `ctx.mobile` → `config.particulesMobile/Desktop`), ondulation par vertex shader simple OU mise à jour CPU des positions (sinusoïdes + bruit) — commente les maths.
- **Caméra** : parallaxe souris (lerp 0.05) + **avance au scroll** (progression ScrollTrigger de la section → position caméra sur une trajectoire douce, ex. courbe de Bézier).
- Texte minimal superposé + repères fins (grille de coins, traits 1px, étiquettes `config.repere`/`config.etiquette`) — en HTML/CSS par-dessus le canvas.
- **Pause** hors écran (IntersectionObserver → pas de `renderer.render`) ; `ctx.reduit` : statique, 1 seule frame rendue.

## SPEC S5 — Scène nocturne cinématique (Three.js)
- Scène sombre : **monolithe/temple low-poly** composé de `BoxGeometry`/`CylinderGeometry` (5-15 volumes empilés, style mégalithe), lune (sphère émissive + halo `Sprite` ou shader disque), étoiles (`Points` lointains).
- **Torches vacillantes** : 2-4 `PointLight` avec intensité animée (bruit + sin, flicker), couleurs chaudes (warn) contre le bleu nuit.
- **Mot géant** `config.mot` en bas : révélation **lettre par lettre** avec effet glitch (spans par lettre, keyframes CSS de décalage/clip) déclenchées au scroll (stagger).
- Texte poétique gauche (`config.texteGauche`, majuscules, petit espacé) + barre navigation basse (`config.navigation`).
- **Scroll** : la caméra descend/tourne lentement autour du bâtiment (progression ScrollTrigger → angle orbitale).
- Pause hors écran + reduced-motion comme S4.

## Rappels de comportement
- Tu es une session Claude dans un space Herdr dédié — travaille seule dans TES 2-3 fichiers, ne lance pas de process long, pas de git, pas de build.
- Termine par écrire `RAPPORT-<cle>.md` puis affiche « TERMINÉ » + le chemin du rapport.
