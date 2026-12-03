# AUBE — le site (vitrine 5 sections + pages modules)

> Nuit de l'Info 2026 · IUT du Littoral Côte d'Opale.
> **Pivot 03/12 : ce projet Vite EST le site**, servi à la racine **https://aremond.ovh/ndi2026/**.
> Le front v1 (`site/*.html`, `site/js`, `site/css`) est abandonné ; seul son backend (`api/`, `lib/`, `data/`, `admin/`, `cli.php`, `.htaccess`) est conservé.

## Pages (entrées Vite multi-pages)
| URL | Fichier | Module | Données |
|---|---|---|---|
| `index.html` | vitrine 5 sections | `src/main.js` | `config.js` |
| `jeu.html` | escape game 6 verrous | `src/pages/jeu.js` | `data/enigmes.json` + `api/verrou.php` (repli embarqué sans secrets) |
| `quiz.html` | quiz | `src/pages/quiz.js` | `data/quiz.json` (repli embarqué) |
| `boutique.html` | caméléon (2 peaux) | `src/pages/boutique.js` | `data/produits.json` (repli `src/data/produits-embarques.js`) |
| `a-propos.html` | l'équipe + journal | `src/pages/equipe.js` | `data/equipe.json` |
| `mentions-legales.html` | mentions | `src/pages/equipe.js` | `config.js` + contact `data/equipe.json` |

Chrome commun (barre + compte à rebours `#countdown/#cd-j…#cd-s/#topbar-status`, pied) : rendu **au build** depuis `config.js` par le plugin `aube-contenu` (`vite.config.js` → `src/lib/rendu.js`) ; logique runtime dans `src/commun.js`. Dans les `.html`, `{{pages.x.y}}` = texte de config (échappé + typo française), `<!--aube:entete:CLE-->` / `<!--aube:pied-->` = fragments.

## Lancer le projet
```bash
cd vitrine
npm install        # vite, three, gsap, lenis
npm run dev        # dev server (port 5180)
npm run build      # build statique → dist/ (base './' : déployable partout)
```
Déploiement (ops uniquement) : backend `site/{api,lib,data,admin,cli.php,.htaccess}` puis `dist/*` → `/var/www/html/ndi2026/`, `chown www-data`, vérif `curl` (L10). ⚠ Ne jamais écraser `data/` de prod (contenu admin + scores).
Tests : banc local `php -S` (dist + backend copiés) puis `node shot-pivot.mjs [base]` → captures `../shots-pivot/` + parcours escape/quiz/caméléon/compte à rebours.

## Architecture — la souplesse AVANT TOUT
**Tout le contenu (textes, chiffres, liens, libellés accessibles, densités) vit dans `src/config.js`.**
Adapter le site au sujet national (révélation jeudi 03/12 16h39) = éditer ce fichier UNIQUEMENT.

### Correctif à chaud SANS rebuild : `content/vitrine.json`
`src/commun.js` charge `content/vitrine.json` (vide `{}` par défaut) et le **fusionne en profondeur** dans `CONFIG` (vitrine ET pages : les éléments `[data-t="pages.x.y"]` sont réécrits). Un objet ne remplace que les clés qu'il donne (`{"pages":{"quiz":{"titre":"…"}}}` suffit). Absent / invalide / > 0,8 s → `CONFIG` embarquée. Après un correctif à chaud, reporter la valeur dans `config.js` et remettre `{}` (une seule source).

### Liens
Le site vit à la racine : tous les liens sont relatifs (`./quiz.html`, `api/…`, `data/…`).

```
index.html              shells de sections (vides) + barre + points + pied
*.html                  pages modules (structure + IDs contrats ; textes = {{config}})
src/main.js             Lenis + GSAP + ScrollTrigger — UNE boucle rAF (gsap.ticker) ; paysage+nuit (three.js) en import dynamique
src/config.js           ⬅ TOUT LE CONTENU (vitrine + site + pages)
src/commun.js           contenu runtime, compte à rebours, ton de barre, révélations, appui
src/lib/typo.js         espaces insécables, retrait des emoji, échappement
src/lib/rendu.js        fragments rendus au build (barre, pied, faits, mentions)
src/pages/*.js          un module par page
src/styles/site.css     chrome commun ; pages.css langage des pages ; jeu/quiz/boutique/equipe.css
public/content/vitrine.json ⬅ surcharge runtime ({} par défaut)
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
2. `src/config.js` : titre/accroche (S1), marque+coins (S2), surtitre « L'ÉQUIPE » → vrai nom (S3), textes (S4), mot/texte (S5), puis `pages.*` (kickers/titres/chapos des pages) et `site.pied`
3. Admin (données) : `data/equipe.json` (nom, membres, contact), `data/quiz.json`, `data/cause.json`
4. `npm run build` + déploiement ops. Petit texte urgent → `content/vitrine.json` en prod (puis report dans `config.js`)

## Notes
- three.js (548 ko, 135 ko gzip) isolé et chargé après le premier écran de la vitrine ; les pages modules n'en chargent rien (≈ 20 ko JS chacune)
- Le canal CDP de Chrome est HS sur la machine cette nuit (cf. intercom) → validations par smoke test jsdom + curl
