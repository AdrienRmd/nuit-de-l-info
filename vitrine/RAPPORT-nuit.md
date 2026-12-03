# RAPPORT — Section 5 « nuit » (hero-nuit.js + hero-nuit.css)
1. **Fait** : temple low-poly de 13 volumes (3 marches octogonales, monolithe, 3 trilithes), sol, lune émissive + halo Sprite (texture canvas), 2600 étoiles (900 mobile), FogExp2, 3 torches (2 mobile) PointLight + flamme + halo, vacillement bruit 1D + sinus.
2. **Caméra** : progression ScrollTrigger → orbite cylindrique (θ +144°, descente 9→3, rapprochement 17→13), lissée par un ressort critiquement amorti (ζ=1, réponse 0,7 s) ; parallaxe souris desktop (lerp 0,05 indépendant du framerate).
3. **Mot** : spans par lettre, glitch CSS (clip-path par paliers + canaux ::before/::after cyan/rose), stagger 75 ms, posé à l'entrée et retiré en remontant ; taille auto selon le nombre de lettres (`128vw / n`, plafond 15rem).
4. **Apple** : press state au pointer-down (`.presse`), barre de nav en matériau translucide (backdrop-filter, liseré haut), tracking négatif sur le mot / positif sur le petit texte, cibles 44 px, reduced-motion (1 frame fixe + fondu), reduced-transparency, contrast-more.
5. **Perf** : rendu sur le ticker GSAP (rAF unique), pause IntersectionObserver + `document.hidden`, pixelRatio ≤ 2 (1,5 mobile), pas d'antialias mobile ; destroy() libère géométries/matériaux/contexte WebGL.
6. **Couleurs** : lues au runtime depuis les variables CSS (`--bg-deep`, `--bg`, `--border`/`--muted`, `--text`, `--accent`, `--accent2`, `--warn`, `--ko`) ; 0 hex. Repli `.nuit--sans-webgl` en dégradé CSS.
7. **Adapter via config.js** : `nuit.mot` (taille auto), `nuit.texteGauche`, `nuit.navigation[i]` → lien vers `#hero-(i+1)` (le lien de la section courante reçoit `aria-current`).
8. **Point ouvert — CSS** : index.html ne lie pas les feuilles de section → le JS fait `import '../styles/hero-nuit.css'` (Vite). À harmoniser si l'orchestrateur préfère un `<link>`.
9. **Point ouvert — a11y** : le `<nav>` n'a pas d'aria-label (aucun libellé dans config) ; ajouter p. ex. `nuit.navLabel` si souhaité.
10. **Validé** : `node --check` OK ; non testé en navigateur (pas de build/serveur, conformément aux consignes).
