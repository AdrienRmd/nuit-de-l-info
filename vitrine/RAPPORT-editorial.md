# RAPPORT — section éditorial (S3)

- **Fait** : `src/sections/hero-editorial.js` (export `initEditorial`) + `src/styles/hero-editorial.css`. Titre révélé ligne par ligne (masque overflow, yPercent 110→0, décalage 90 ms, courbe « ressort critique » normalisée), 3 formes à masque organique (clip-path polygon recalculé sur `gsap.ticker`), compteur 0→valeur indexé sur la progression ScrollTrigger (ease-out cubique, `textContent`, tabular-nums), parallaxe scrub par forme, bouton pilule noir.
- **Maths commentées** : contour polaire r(θ,t) = 1 + Σ a_k·sin(kθ+φ_k+ω_k·t) (série de Fourier, k≥2, Σa<1 donc pas d'auto-intersection) ; ressort critique x(t)=1−(1+ωt)e^(−ωt).
- **Apple** : appui au pointer-down (classe `.est-presse`, scale 0,97 en 100 ms, relâchement par ressort), tracking −0,035em sur le titre et +0,16em sur le surtitre, plaque du chiffre en matériau translucide (backdrop-filter + liseré clair), repli opaque pour reduced-transparency et contraste renforcé.
- **Reduced-motion** (`ctx.reduit`) : titre en fondu, formes figées (une frame), compteur affiché directement à la valeur, pas de parallaxe.
- **Perf** : IntersectionObserver coupe le ticker hors écran ; 28 sommets par forme sur mobile, 44 sur desktop ; DOM écrit seulement quand le nombre change ; `destroy()` lance `gsap.context().revert()`, retire les listeners et l'observer.
- **Adapter via config.js** (`CONFIG.editorial`) : surtitre, titreLignes (2-3), texte, bouton, chiffre {valeur, suffixe, libelle}, nbFormes (au plus 3, une recette d'harmoniques par forme).
- **Point ouvert 1** : `index.html` ne charge aucune feuille de section, donc la CSS est importée depuis le JS (`import '../styles/hero-editorial.css'`, géré par Vite). À uniformiser par l'orchestrateur si un `<link>` est préféré.
- **Point ouvert 2** : la config n'a pas de cible pour le bouton. Le code accepte une clé optionnelle `lienBouton` (le bouton devient alors un `<a href>`) ; sans elle c'est un `<button>` sans action.
- **Non testé dans un navigateur** (pas de build, comme demandé) : seulement `node --check` OK et un calcul de bornes des masques (rayon max 0,97 de la boîte).
