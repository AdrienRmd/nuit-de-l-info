/* ============================================================
   SECTION 4 — PAYSAGE 3D BRUMEUX (Three.js)
   ------------------------------------------------------------
   Ce qu'on construit :
   1. un TERRAIN : une grille plate (PlaneGeometry) dont on
      soulève chaque sommet selon un BRUIT SIMPLEX codé ici même ;
   2. un BROUILLARD exponentiel (FogExp2) qui noie le lointain ;
   3. des PARTICULES (THREE.Points) qui ondulent au premier plan,
      animées par un petit vertex shader ;
   4. une CAMÉRA qui avance sur une courbe de Bézier au rythme du
      scroll, avec une légère parallaxe qui suit la souris ;
   5. une surcouche HTML (texte + repères fins) par-dessus le canvas.

   Contraintes du contrat : tout le texte vient de ctx.config,
   toutes les couleurs des variables CSS (lues au démarrage),
   UNE seule boucle d'animation (le ticker GSAP de main.js),
   pause hors écran, version statique si ctx.reduit.
   ============================================================ */
import * as THREE from 'three'
import { texte as texteI18n } from '../lib/langue.js'   // alias : une variable locale « texte » (surcouche) masquerait la fonction
import '../styles/hero-paysage.css' // Vite injecte la feuille (index.html n'a pas de <link> par section)

/* ------------------------------------------------------------
   0. Outils
   ------------------------------------------------------------ */

/* Lit une variable CSS de :root et la convertit en THREE.Color.
   Ainsi aucune couleur n'est écrite en dur dans ce fichier :
   si la palette change dans variables.css, la 3D suit. */
function couleurCSS(nom, repli = '#808080') {
  const brut = getComputedStyle(document.documentElement).getPropertyValue(nom).trim()
  return new THREE.Color(brut || repli)
}

/* Générateur pseudo-aléatoire « mulberry32 » : à graine fixe, il
   renvoie toujours la même suite de nombres dans [0, 1[. On s'en
   sert pour que le relief soit identique à chaque visite (un
   paysage qui change à chaque rechargement paraîtrait instable). */
function aleatoireGraine(graine) {
  let a = graine >>> 0
  return function () {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* Lissage indépendant du nombre d'images par seconde.
   Un « lerp » classique  x += (cible - x) * k  appliqué à chaque
   frame va deux fois plus vite sur un écran 120 Hz que sur 60 Hz.
   Correction : on calcule le facteur équivalent pour la durée dt
   réellement écoulée :  k_dt = 1 - (1 - k)^(dt · 60).
   (k est donc « la part du chemin parcourue en 1/60 s ».) */
function facteurLissage(k, dt) {
  return 1 - Math.pow(1 - k, dt * 60)
}

/* smoothstep : transition douce de 0 à 1 entre a et b
   (polynôme 3t² − 2t³, dérivée nulle aux deux bouts → pas de cassure). */
function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/* ------------------------------------------------------------
   1. BRUIT SIMPLEX 2D (version maison, d'après S. Gustavson)
   ------------------------------------------------------------
   Idée : un bruit « cohérent » donne des valeurs aléatoires mais
   CONTINUES — deux points proches ont des valeurs proches. C'est
   ce qui fait des collines plutôt que de la neige télé.

   Perlin découpe le plan en carrés ; Simplex le découpe en
   TRIANGLES équilatéraux (le « simplexe » en 2D). Avantage :
   3 coins à interroger au lieu de 4, et moins d'artefacts alignés.

   Étapes pour un point (x, y) :
   a) on « déforme » le plan (facteur F2) pour que la grille de
      triangles devienne une grille de carrés → on trouve la case (i, j) ;
   b) on revient dans le vrai plan (facteur G2) pour connaître la
      position du point relativement aux 3 coins du triangle ;
   c) chaque coin possède un vecteur gradient pseudo-aléatoire (tiré
      dans la table de permutation) ; sa contribution vaut
         (0.5 − d²)⁴ × (gradient · vecteur_coin→point)
      → le noyau (0.5 − d²)⁴ s'éteint en douceur à distance √0.5 ;
   d) on somme les 3 contributions et on met à l'échelle (×70)
      pour obtenir à peu près [-1, 1].
   ------------------------------------------------------------ */
function creerSimplex2D(graine = 1) {
  const alea = aleatoireGraine(graine)
  // table de permutation : les entiers 0..255 mélangés (Fisher-Yates)
  const p = new Uint8Array(256)
  for (let i = 0; i < 256; i++) p[i] = i
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1))
    const tmp = p[i]; p[i] = p[j]; p[j] = tmp
  }
  // doublée (512) pour éviter les « & 255 » dans les accès imbriqués
  const perm = new Uint8Array(512)
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255]

  // 8 directions de gradient (diagonales + axes)
  const GX = [1, -1, 1, -1, 1, -1, 0, 0]
  const GY = [1, 1, -1, -1, 0, 0, 1, -1]
  const F2 = 0.5 * (Math.sqrt(3) - 1)   // ≈ 0.366 : plan → grille carrée
  const G2 = (3 - Math.sqrt(3)) / 6     // ≈ 0.211 : grille carrée → plan

  // contribution d'un coin : noyau radial × produit scalaire gradient·distance
  function coin(dx, dy, h) {
    let t = 0.5 - dx * dx - dy * dy
    if (t <= 0) return 0
    t *= t
    return t * t * (GX[h & 7] * dx + GY[h & 7] * dy)
  }

  return function bruit(x, y) {
    const s = (x + y) * F2                      // a) déformation
    const i = Math.floor(x + s)
    const j = Math.floor(y + s)
    const t = (i + j) * G2                      // b) retour dans le plan
    const x0 = x - (i - t)
    const y0 = y - (j - t)
    // quel triangle de la case ? (celui du bas si x0 > y0)
    const i1 = x0 > y0 ? 1 : 0
    const j1 = x0 > y0 ? 0 : 1
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2
    const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2
    const ii = i & 255, jj = j & 255
    return 70 * (                               // c) + d)
      coin(x0, y0, perm[ii + perm[jj]]) +
      coin(x1, y1, perm[ii + i1 + perm[jj + j1]]) +
      coin(x2, y2, perm[ii + 1 + perm[jj + 1]])
    )
  }
}

/* ------------------------------------------------------------
   2. RELIEF : du bruit aux montagnes
   ------------------------------------------------------------
   • Bruit « ridged » (crêtes) : r = 1 − |n|. Là où le bruit passe
     par 0, |n| fait un « V » → 1 − |n| fait un pic pointu : une
     arête de montagne. On élève au carré pour affûter les crêtes.
   • fBm (fractional Brownian motion) : on superpose plusieurs
     « octaves » ; à chaque octave la fréquence double (détails plus
     fins) et l'amplitude est divisée par 2 (détails plus discrets).
     Somme ≈ Σ (1/2)^k · bruit(2^k · p) — comme un vrai relief :
     grandes masses + rides de plus en plus petites.
   • Chaque octave est pondérée par la précédente (« poids ») :
     les détails apparaissent surtout sur les crêtes, les vallées
     restent lisses — c'est ce qui donne l'aspect alpin.
   • Vallée centrale : la caméra vole le long de l'axe z (x ≈ 0).
     On multiplie la hauteur par un facteur qui vaut 0.22 au centre
     et remonte à 1 vers |x| = 22 → un couloir dégagé pour voler.
   ------------------------------------------------------------ */
function creerRelief(bruit, octaves) {
  const ECHELLE = 0.028    // fréquence de base : ~1 grande montagne tous les 35 m
  const AMPLITUDE = 15     // hauteur max approximative (unités de scène)
  return function hauteur(x, z) {
    let somme = 0, freq = ECHELLE, amp = 1, poids = 1, norme = 0
    for (let o = 0; o < octaves; o++) {
      let r = 1 - Math.abs(bruit(x * freq, z * freq))
      r *= r                 // crête affûtée
      r *= poids             // détail modulé par l'octave précédente
      poids = Math.min(1, r * 1.6)
      somme += r * amp
      norme += amp
      freq *= 2.03           // ≈ ×2 (pas exactement 2 : évite les motifs qui se superposent pile)
      amp *= 0.5
    }
    const vallee = 0.22 + 0.78 * smoothstep(4, 22, Math.abs(x))
    return (somme / norme) * AMPLITUDE * vallee - 1.5
  }
}

/* ------------------------------------------------------------
   3. Shaders des particules
   ------------------------------------------------------------
   Plutôt que de recalculer 9 000 positions en JavaScript à chaque
   image, on envoie les positions de départ UNE fois au GPU et le
   vertex shader calcule l'ondulation en parallèle, à partir du
   temps uTemps.
   ------------------------------------------------------------ */
const VERTEX_PARTICULES = /* glsl */ `
  uniform float uTemps;
  uniform float uTaille;
  uniform float uRatio;      // devicePixelRatio (taille constante à l'écran)
  attribute float aPhase;    // déphasage aléatoire propre à chaque grain
  attribute float aEchelle;  // grains de tailles variées
  varying float vDistance;
  varying float vScintille;

  void main() {
    vec3 p = position;

    // Dérive lente vers +x, REPLIÉE avec mod() : quand un grain sort
    // à droite (x > 40), il réapparaît à gauche (x = -40). Les
    // positions restent bornées, quelle que soit la durée de visite.
    p.x = mod(p.x + uTemps * 0.35 + 40.0, 80.0) - 40.0;

    // Ondulation = somme de deux sinusoïdes de fréquences différentes.
    // sin(ωt + kx + φ) : ω = vitesse temporelle, k = « longueur d'onde »
    // dans l'espace (les grains voisins bougent ensemble → effet de
    // vague), φ = phase propre au grain (casse la régularité).
    p.y += sin(uTemps * 0.55 + p.x * 0.18 + aPhase) * 0.45
         + sin(uTemps * 0.31 + p.z * 0.23 + aPhase * 1.7) * 0.30;
    p.z += cos(uTemps * 0.27 + p.x * 0.11 + aPhase) * 0.35;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDistance = -mv.z;       // distance à la caméra (axe de visée)
    vScintille = 0.65 + 0.35 * sin(uTemps * 1.3 + aPhase * 6.2831);

    // Perspective : taille apparente ∝ 1 / distance (comme un objet réel).
    gl_PointSize = uTaille * aEchelle * uRatio * (30.0 / max(vDistance, 0.5));
    gl_Position = projectionMatrix * mv;
  }
`

const FRAGMENT_PARTICULES = /* glsl */ `
  uniform vec3 uCouleur;
  uniform vec3 uCouleurBrume;
  uniform float uDensite;
  varying float vDistance;
  varying float vScintille;

  void main() {
    // gl_PointCoord va de (0,0) à (1,1) sur le carré du point.
    // On en fait un disque doux : alpha = 1 au centre, 0 au bord.
    float d = length(gl_PointCoord - 0.5);
    float disque = smoothstep(0.5, 0.0, d);

    // Même loi que THREE.FogExp2 : visibilité = exp(−(densité·distance)²).
    float visibilite = exp(-pow(uDensite * vDistance, 2.0));

    // Les grains collés à l'objectif (< 1.5) s'effacent : pas de grosse tache floue.
    float proche = smoothstep(0.6, 1.8, vDistance);

    vec3 c = mix(uCouleurBrume, uCouleur, visibilite);
    gl_FragColor = vec4(c, disque * visibilite * proche * vScintille * 0.75);
  }
`

/* ------------------------------------------------------------
   4. Initialisation de la section
   ------------------------------------------------------------ */
export function initPaysage(el, ctx) {
  const cfg = ctx.config || {}
  const { gsap, ScrollTrigger, reduit, mobile } = ctx
  const nettoyages = []    // fonctions appelées par destroy()

  el.classList.add('paysage')

  /* ---------- 4.1 DOM : canvas + surcouche texte/repères ---------- */
  const canvas = document.createElement('canvas')
  canvas.className = 'paysage-canvas'
  canvas.setAttribute('aria-hidden', 'true')   // décoratif : le sens est dans le texte

  const surcouche = document.createElement('div')
  surcouche.className = 'paysage-surcouche'

  // 4 équerres de coin (traits 1px, en CSS) + croix de visée centrale
  for (const pos of ['hg', 'hd', 'bg', 'bd']) {
    const equerre = document.createElement('span')
    equerre.className = `paysage-equerre paysage-equerre--${pos}`
    equerre.setAttribute('aria-hidden', 'true')
    surcouche.appendChild(equerre)
  }
  const mire = document.createElement('span')
  mire.className = 'paysage-mire'
  mire.setAttribute('aria-hidden', 'true')
  surcouche.appendChild(mire)

  // petite fabrique d'étiquettes : n'ajoute rien si le texte manque dans la config
  function etiquette(classe, texte) {
    if (!texte) return null
    const e = document.createElement('p')
    e.className = `paysage-label ${classe} apparait`
    e.textContent = texte
    surcouche.appendChild(e)
    return e
  }
  const repere = cfg.repere || {}
  const labels = [
    etiquette('paysage-label--hg', cfg.etiquette),
    etiquette('paysage-label--hd', repere.coordonnees),
    etiquette('paysage-label--bd', repere.alt)
  ].filter(Boolean)

  let texte = null
  if (cfg.texte) {
    texte = document.createElement('p')
    texte.className = 'paysage-texte apparait'
    texte.textContent = cfg.texte
    texte.dataset.t = 'paysage.texte'   // bascule FR | EN (lib/langue.js)
    surcouche.appendChild(texte)
  }

  el.append(canvas, surcouche)

  // Révélation à l'entrée (classes .apparait/.dedans de base.css),
  // échelonnée de 90 ms : le texte d'abord, puis les repères.
  const aReveler = [texte, ...labels].filter(Boolean)
  aReveler.forEach((n, i) => { n.style.transitionDelay = `${i * 90}ms` })

  /* ---------- 4.2 Renderer (avec repli si WebGL indisponible) ---------- */
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !mobile,               // l'antialiasing coûte cher sur mobile
      powerPreference: 'high-performance'
    })
  } catch (e) {
    // pas de WebGL : on garde le texte sur un fond dégradé CSS
    el.classList.add('paysage--sans-webgl')
    const obs = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) aReveler.forEach((n) => n.classList.add('dedans'))
    }, { threshold: 0.2 })
    obs.observe(el)
    return { destroy() { obs.disconnect() } }
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace

  /* ---------- 4.3 Palette (depuis variables.css) ---------- */
  const cBrume = couleurCSS('--bg')
  const cProfond = couleurCSS('--bg-deep')
  const cBord = couleurCSS('--border')
  const cGris = couleurCSS('--muted')
  const cTexte = couleurCSS('--text')
  const cAccent = couleurCSS('--accent')

  /* ---------- 4.4 Scène, brouillard, lumières ---------- */
  const scene = new THREE.Scene()
  scene.background = cBrume.clone()
  // FogExp2 : visibilité = exp(−(densité × distance)²).
  // Avec densité 0.028 : à 20 m on voit 73 %, à 40 m 29 %, à 60 m 6 %.
  // Le lointain se fond exactement dans la couleur du fond → pas d'horizon dur.
  const densite = typeof cfg.brume === 'number' ? cfg.brume : 0.028
  scene.fog = new THREE.FogExp2(cBrume.clone(), densite)

  // lumière principale froide : blanc-bleu = texte teinté de cyan
  const soleil = new THREE.DirectionalLight(cTexte.clone().lerp(cAccent, 0.35), 2.1)
  soleil.position.set(-30, 40, -60)   // à contre-jour : les crêtes s'allument en liseré
  scene.add(soleil)
  // lumière de remplissage très faible venant de la caméra, pour les faces à l'ombre
  const remplissage = new THREE.DirectionalLight(cGris, 0.35)
  remplissage.position.set(10, 15, 40)
  scene.add(remplissage)
  scene.add(new THREE.AmbientLight(cAccent.clone().lerp(cProfond, 0.6), 0.25))

  /* ---------- 4.5 Terrain ---------- */
  const bruit = creerSimplex2D(2026)
  const hauteur = creerRelief(bruit, mobile ? 4 : 5)
  const SEG = mobile ? 80 : 140                 // nombre de carreaux par côté
  const LARGEUR = 180, PROFONDEUR = 220
  const geo = new THREE.PlaneGeometry(LARGEUR, PROFONDEUR, SEG, SEG)
  // Le plan est créé debout (dans XY) : on le couche à l'horizontale (XZ)
  // en le tournant de −90° autour de l'axe X.
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, 0, -60)                       // il s'étend de z = +50 à z = −170

  // On parcourt les (SEG+1)² sommets : y = hauteur(x, z).
  // En parallèle, une couleur par sommet selon l'altitude : vallées
  // sombres (--border) → pentes grises (--muted) → sommets clairs (--text).
  const pos = geo.attributes.position
  const couleurs = new Float32Array(pos.count * 3)
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    const y = hauteur(x, z)
    pos.setY(i, y)
    const t = smoothstep(-1, 12, y)              // altitude normalisée 0 → 1
    if (t < 0.6) c.copy(cBord).lerp(cGris, t / 0.6)
    else c.copy(cGris).lerp(cTexte, (t - 0.6) / 0.4)
    couleurs[i * 3] = c.r; couleurs[i * 3 + 1] = c.g; couleurs[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3))
  // Les normales (vecteur perpendiculaire à chaque face) ont changé avec
  // le relief : on les recalcule, sinon l'éclairage resterait « à plat ».
  geo.computeVertexNormals()

  const matTerrain = new THREE.MeshStandardMaterial({
    color: 0xffffff,          // neutre : la teinte vient des couleurs par sommet
    vertexColors: true,
    roughness: 0.95,          // roche mate
    metalness: 0
  })
  const terrain = new THREE.Mesh(geo, matTerrain)
  scene.add(terrain)

  /* ---------- 4.6 Particules ---------- */
  const N = mobile ? (cfg.particulesMobile ?? 1800) : (cfg.particulesDesktop ?? 9000)
  const alea = aleatoireGraine(42)
  const pPos = new Float32Array(N * 3)
  const pPhase = new Float32Array(N)
  const pEchelle = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    pPos[i * 3] = (alea() - 0.5) * 80                 // x ∈ [−40, 40]
    pPos[i * 3 + 1] = 1 + Math.pow(alea(), 1.6) * 12  // y : plus dense près du sol (puissance > 1)
    pPos[i * 3 + 2] = 40 - alea() * 100               // z ∈ [−60, 40] : le long du trajet caméra
    pPhase[i] = alea() * Math.PI * 2
    pEchelle[i] = 0.4 + alea() * 1.1
  }
  const geoP = new THREE.BufferGeometry()
  geoP.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
  geoP.setAttribute('aPhase', new THREE.BufferAttribute(pPhase, 1))
  geoP.setAttribute('aEchelle', new THREE.BufferAttribute(pEchelle, 1))
  const matP = new THREE.ShaderMaterial({
    vertexShader: VERTEX_PARTICULES,
    fragmentShader: FRAGMENT_PARTICULES,
    uniforms: {
      uTemps: { value: 0 },
      uTaille: { value: mobile ? 2.4 : 2 },
      uRatio: { value: renderer.getPixelRatio() },
      uCouleur: { value: cTexte.clone().lerp(cAccent, 0.25) },
      uCouleurBrume: { value: cBrume.clone() },
      uDensite: { value: densite }
    },
    transparent: true,
    depthWrite: false,                    // les grains ne se masquent pas entre eux
    blending: THREE.AdditiveBlending      // ils s'additionnent → lueur dans la brume
  })
  const particules = new THREE.Points(geoP, matP)
  particules.frustumCulled = false        // les positions bougent dans le shader
  scene.add(particules)

  /* ---------- 4.7 Caméra et trajectoire ---------- */
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400)
  // Courbe de Bézier cubique : B(t) = (1−t)³P0 + 3(1−t)²t P1 + 3(1−t)t² P2 + t³P3.
  // La courbe part de P0, arrive en P3 ; P1 et P2 ne sont pas traversés :
  // ils « tirent » la courbe vers eux (ce sont les poignées d'un logiciel
  // de dessin). Résultat : un virage en S doux, sans à-coup.
  const trajet = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 8, 36),
    new THREE.Vector3(-7, 6, 14),
    new THREE.Vector3(6, 5, -12),
    new THREE.Vector3(0, 6.5, -40)
  )
  const MARGE_SOL = 2.6       // hauteur minimale de vol au-dessus du relief
  const pCam = new THREE.Vector3()
  const pVise = new THREE.Vector3()

  let progression = reduit ? 0.3 : 0     // valeur affichée (lissée)
  let progressionCible = progression     // valeur voulue par le scroll
  const souris = { x: 0, y: 0, cx: 0, cy: 0 }  // (x, y) lissés ; (cx, cy) cibles

  function placerCamera() {
    trajet.getPoint(progression, pCam)
    // on vise un point un peu plus loin sur la courbe (regard dans le sens
    // de la marche) et légèrement plus bas (on regarde le paysage, pas le ciel)
    trajet.getPoint(Math.min(1, progression + 0.12), pVise)
    pVise.y -= 1.8
    // parallaxe : décalage latéral/vertical proportionnel à la souris
    pCam.x += souris.x * 1.6
    pCam.y += -souris.y * 0.8
    // garde-fou : ne jamais passer sous le relief (on interroge la même
    // fonction hauteur() que celle qui a modelé le terrain)
    pCam.y = Math.max(pCam.y, hauteur(pCam.x, pCam.z) + MARGE_SOL)
    camera.position.copy(pCam)
    camera.lookAt(pVise.x + souris.x * 0.8, pVise.y, pVise.z)
  }

  /* ---------- 4.8 Taille du canvas ---------- */
  function redimensionner() {
    const w = el.clientWidth || window.innerWidth
    const h = el.clientHeight || window.innerHeight
    renderer.setSize(w, h, false)        // false : le CSS garde la main sur la taille affichée
    camera.aspect = w / h
    // sur écran portrait, on élargit le champ vertical pour garder les montagnes
    camera.fov = camera.aspect < 0.8 ? 68 : 55
    camera.updateProjectionMatrix()
    if (reduit) rendre()                 // statique : on redessine l'unique frame
  }
  const ro = new ResizeObserver(redimensionner)
  ro.observe(el)
  nettoyages.push(() => ro.disconnect())

  function rendre() {
    placerCamera()
    renderer.render(scene, camera)
  }

  /* ---------- 4.9 Visibilité (pause hors écran + révélations) ---------- */
  let visible = false
  const io = new IntersectionObserver(([en]) => {
    visible = en.isIntersecting
    if (visible) aReveler.forEach((n) => n.classList.add('dedans'))
  }, { threshold: 0.01 })
  io.observe(el)
  nettoyages.push(() => io.disconnect())

  redimensionner()

  /* ---------- 4.10 Mode réduit : une seule frame, aucune animation ---------- */
  if (reduit) {
    matP.uniforms.uTemps.value = 12      // un instant « figé » arbitraire de l'ondulation
    rendre()
    return { destroy: () => toutDetruire() }
  }

  /* ---------- 4.11 Scroll → progression sur la courbe ---------- */
  // De « haut de la section touche le bas de l'écran » (0)
  // à « bas de la section touche le haut de l'écran » (1).
  const st = ScrollTrigger.create({
    trigger: el,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => { progressionCible = self.progress }
  })
  nettoyages.push(() => st.kill())

  /* ---------- 4.12 Parallaxe souris (pointeurs fins uniquement) ---------- */
  if (!mobile) {
    const surMouvement = (e) => {
      // coordonnées normalisées : −1 (gauche/haut) → +1 (droite/bas)
      souris.cx = (e.clientX / window.innerWidth) * 2 - 1
      souris.cy = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', surMouvement, { passive: true })
    nettoyages.push(() => window.removeEventListener('pointermove', surMouvement))
  }

  /* ---------- 4.12 bis Bouton pause (WCAG 2.2.2) ----------
     Les particules ondulent en continu : tout mouvement automatique
     de plus de 5 s doit pouvoir être arrêté. La pause fige le temps
     de l'ondulation ; la caméra reste pilotée par le scroll (c'est
     l'utilisateur qui la bouge, ce n'est pas une animation imposée). */
  const libelles = { pause: '', lecture: '', ...(cfg.libelles || {}) }
  let enPause = false
  if (libelles.pause) {
    const bouton = document.createElement('button')
    bouton.type = 'button'
    bouton.className = 'paysage-pause'
    bouton.setAttribute('aria-pressed', 'false')
    const etiqueter = (cle) => { bouton.setAttribute('data-ta-aria-label', `paysage.libelles.${cle}`); bouton.setAttribute('aria-label', texteI18n(`paysage.libelles.${cle}`) || libelles[cle]) }
    etiqueter('pause')
    const icone = document.createElement('span')
    icone.className = 'paysage-pause-icone'
    icone.setAttribute('aria-hidden', 'true')
    bouton.appendChild(icone)
    el.appendChild(bouton)
    // état pressé au pointer-down (retour immédiat, principe Apple)
    const presse = () => bouton.classList.add('presse')
    const relache = () => bouton.classList.remove('presse')
    const basculer = () => {
      enPause = !enPause
      bouton.setAttribute('aria-pressed', String(enPause))
      etiqueter(enPause && libelles.lecture ? 'lecture' : 'pause')
      bouton.classList.toggle('en-pause', enPause)
    }
    bouton.addEventListener('pointerdown', presse)
    ;['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => bouton.addEventListener(t, relache))
    bouton.addEventListener('click', basculer)
    nettoyages.push(() => bouton.remove())
  }

  /* ---------- 4.13 Boucle : on se branche sur le ticker GSAP ----------
     (main.js impose UNE seule boucle rAF pour tout le site) */
  let temps = 0
  function tic(_t, deltaMs) {
    if (!visible) return                           // hors écran : zéro calcul GPU
    const dt = Math.min(deltaMs, 50) / 1000        // plafonné : pas de saut après un onglet en veille
    if (!enPause) temps += dt                      // en pause : l'ondulation se fige
    // Lissages « spring critique » approchés : la caméra rejoint sa cible
    // sans la dépasser, et reprend toujours depuis sa position courante
    // (interruptible : changer de sens de scroll ne crée aucune cassure).
    progression += (progressionCible - progression) * facteurLissage(0.06, dt)
    souris.x += (souris.cx - souris.x) * facteurLissage(0.05, dt)
    souris.y += (souris.cy - souris.y) * facteurLissage(0.05, dt)
    matP.uniforms.uTemps.value = temps
    rendre()
  }
  gsap.ticker.add(tic)
  nettoyages.push(() => gsap.ticker.remove(tic))

  /* ---------- 4.14 Nettoyage ---------- */
  function toutDetruire() {
    nettoyages.forEach((f) => f())
    geo.dispose(); matTerrain.dispose()
    geoP.dispose(); matP.dispose()
    renderer.dispose()
  }

  return { destroy: toutDetruire }
}
