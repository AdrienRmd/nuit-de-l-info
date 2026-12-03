/* ============================================================
   SECTION 5 — Scène nocturne cinématique (Three.js)
   ------------------------------------------------------------
   • Un temple mégalithique low-poly (marches + trilithes +
     monolithe central), éclairé par la lune et par des torches
     dont la flamme vacille (bruit 1D + sinusoïdes).
   • Le scroll fait descendre la caméra en orbite autour du
     bâtiment ; un ressort « critiquement amorti » (façon Apple)
     lisse la trajectoire pour qu'elle ne saute jamais.
   • Le mot géant (config.mot) se révèle lettre par lettre avec
     un glitch CSS, déclenché par ScrollTrigger.
   • Tout le texte vient de ctx.config, toutes les couleurs des
     variables CSS (lues au runtime, jamais écrites en dur).
   ============================================================ */
import * as THREE from 'three'
import '../styles/hero-nuit.css'

/* ------------------------------------------------------------
   Outils mathématiques
   ------------------------------------------------------------ */

/* Bruit de valeur 1D (« value noise »).
   Idée : on place un nombre pseudo-aléatoire sur chaque entier
   (0, 1, 2…) puis on interpole entre deux entiers voisins.
   - hash(n) : transforme un entier en un nombre « au hasard »
     mais REPRODUCTIBLE dans [0, 1[ (même n → même valeur).
     sin(n × grand nombre) × autre grand nombre, dont on garde la
     partie fractionnaire : les décimales lointaines d'un sinus
     varient de façon chaotique, c'est un hasard bon marché.
   - Interpolation « smoothstep » : f = t²(3 − 2t). Sa dérivée
     vaut 0 en t = 0 et t = 1, donc la courbe n'a pas d'angle
     aux entiers : la flamme ondule au lieu de clignoter sec. */
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}
function bruit1D(x) {
  const i = Math.floor(x)
  const t = x - i
  const f = t * t * (3 - 2 * t)
  return hash(i) * (1 - f) + hash(i + 1) * f // interpolation linéaire pondérée par f
}

/* Générateur pseudo-aléatoire à graine (mulberry32) : pour que
   les petites inclinaisons des pierres soient identiques à
   chaque chargement (pas de « temple différent » à chaque F5). */
function aleaGraine(graine) {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* Ressort critiquement amorti (le « spring » des interfaces Apple).
   Équation d'un ressort avec frottement :
       x'' = −ω²·(x − cible) − 2·ζ·ω·x'
   - ω (oméga) = 2π / réponse : plus la réponse est courte, plus
     le ressort est raide et rattrape vite la cible ;
   - ζ (zêta) = taux d'amortissement : 1 = « critique », on
     rejoint la cible le plus vite possible SANS la dépasser.
   On intègre pas à pas (Euler semi-implicite : on met d'abord la
   vitesse à jour, puis la position avec la NOUVELLE vitesse —
   c'est ce qui rend le schéma stable).
   Avantage clé : si la cible change en plein mouvement, le
   ressort repart de sa position ET de sa vitesse actuelles →
   aucune cassure (interruptibilité). */
function creerRessort(valeur, reponse = 0.6, zeta = 1) {
  const omega = (2 * Math.PI) / reponse
  return {
    x: valeur,
    v: 0,
    cible: valeur,
    pas(dt) {
      const a = -omega * omega * (this.x - this.cible) - 2 * zeta * omega * this.v
      this.v += a * dt
      this.x += this.v * dt
      return this.x
    }
  }
}

/* Lit une variable CSS (ex. '--warn') et la convertit en
   THREE.Color : la palette reste définie à UN seul endroit. */
function couleurCSS(nom) {
  const brut = getComputedStyle(document.documentElement).getPropertyValue(nom).trim()
  return new THREE.Color(brut || 'white')
}

/* Texture de halo générée en code : un dégradé radial sur un
   petit canvas (pas d'image externe). Centre opaque → bord
   transparent ; on l'applique à un Sprite (toujours face caméra). */
function textureHalo(couleur) {
  const taille = 128
  const c = document.createElement('canvas')
  c.width = c.height = taille
  const g = c.getContext('2d')
  const rgb = `${Math.round(couleur.r * 255)}, ${Math.round(couleur.g * 255)}, ${Math.round(couleur.b * 255)}`
  const grad = g.createRadialGradient(taille / 2, taille / 2, 0, taille / 2, taille / 2, taille / 2)
  grad.addColorStop(0, `rgba(${rgb}, 0.55)`)
  grad.addColorStop(0.25, `rgba(${rgb}, 0.18)`)
  grad.addColorStop(1, `rgba(${rgb}, 0)`)
  g.fillStyle = grad
  g.fillRect(0, 0, taille, taille)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/* ------------------------------------------------------------
   Initialisation de la section
   ------------------------------------------------------------ */
export function initNuit(el, ctx) {
  const { gsap, ScrollTrigger, lenis, reduit, mobile, config } = ctx
  const nettoyages = [] // fonctions appelées par destroy()

  /* ---------- 1. DOM (100 % depuis config) ---------- */
  el.classList.add('nuit')
  if (reduit) el.classList.add('nuit--reduit')

  const scene3D = document.createElement('div')
  scene3D.className = 'nuit-scene'
  scene3D.setAttribute('aria-hidden', 'true') // décor pur

  const voile = document.createElement('div')
  voile.className = 'nuit-voile'
  voile.setAttribute('aria-hidden', 'true')

  const contenu = document.createElement('div')
  contenu.className = 'nuit-contenu'

  const poeme = document.createElement('p')
  poeme.className = 'nuit-poeme'
  poeme.textContent = config.texteGauche || ''
  poeme.dataset.t = 'nuit.texteGauche'   // bascule FR | EN (lib/langue.js)

  /* Le mot géant : un <h2> lisible d'un bloc par les lecteurs
     d'écran (aria-label), et des <span> décoratifs par lettre. */
  const mot = String(config.mot || '')
  const lettres = [...mot] // [...str] découpe proprement les caractères accentués/émoji
  const titre = document.createElement('h2')
  titre.className = 'nuit-mot'
  titre.setAttribute('aria-label', mot)
  titre.style.setProperty('--nb-lettres', Math.max(lettres.length, 1))
  lettres.forEach((l, i) => {
    const s = document.createElement('span')
    s.className = 'nuit-lettre'
    s.setAttribute('aria-hidden', 'true')
    const car = l === ' ' ? ' ' : l
    s.textContent = car
    s.dataset.l = car // recopié par ::before/::after (canaux du glitch)
    s.style.setProperty('--i', i) // index → délai en cascade (stagger)
    titre.appendChild(s)
  })

  /* Barre de navigation basse : matériau translucide. Deux formes
     d'entrée dans config.navigation :
       • 'Libellé'                     → ancre #hero-(i+1) (section i)
       • { libelle, action: '../x.html' } → lien direct (module v1) */
  const nav = document.createElement('nav')
  nav.className = 'nuit-nav'
  if (config.navLabel) { nav.setAttribute('aria-label', config.navLabel); nav.setAttribute('data-ta-aria-label', 'nuit.navLabel') }
  const liste = document.createElement('ul')
  ;(config.navigation || []).forEach((entree, i) => {
    const objet = entree && typeof entree === 'object'
    const libelle = objet ? entree.libelle : entree
    const li = document.createElement('li')
    const a = document.createElement('a')
    a.className = 'nuit-nav-lien'
    a.setAttribute('href', objet && entree.action ? entree.action : `#hero-${i + 1}`)
    a.textContent = libelle || ''
    if (objet) a.dataset.t = `nuit.navigation.${i}.libelle`
    if (a.getAttribute('href') === `#${el.id}`) a.setAttribute('aria-current', 'location')
    li.appendChild(a)
    liste.appendChild(li)
  })
  nav.appendChild(liste)

  contenu.append(poeme, titre)
  el.append(scene3D, voile, contenu, nav)

  /* Press state AU POINTER-DOWN (principe Apple « Response ») :
     la classe .presse est posée à l'instant où le doigt touche,
     pas au relâchement. Annulée si le doigt glisse hors du lien. */
  const surBas = (e) => {
    const a = e.target.closest('.nuit-nav-lien')
    if (a) a.classList.add('presse')
  }
  const surFin = () => nav.querySelectorAll('.presse').forEach((a) => a.classList.remove('presse'))
  const surClic = (e) => {
    const a = e.target.closest('.nuit-nav-lien')
    if (!a) return
    // seules les ancres internes sont animées par Lenis ; une URL
    // (module v1) suit la navigation normale du navigateur
    const href = a.getAttribute('href') || ''
    if (!href.startsWith('#') || href.length < 2) return
    const cible = document.querySelector(href)
    if (!cible) return
    e.preventDefault()
    // Lenis anime le défilement (si absent : saut natif via le href)
    if (lenis) lenis.scrollTo(cible, { duration: reduit ? 0 : 1.2, immediate: reduit })
    else location.hash = href
  }
  nav.addEventListener('pointerdown', surBas)
  nav.addEventListener('pointerup', surFin)
  nav.addEventListener('pointercancel', surFin)
  nav.addEventListener('pointerleave', surFin)
  nav.addEventListener('click', surClic)
  nettoyages.push(() => {
    nav.removeEventListener('pointerdown', surBas)
    nav.removeEventListener('pointerup', surFin)
    nav.removeEventListener('pointercancel', surFin)
    nav.removeEventListener('pointerleave', surFin)
    nav.removeEventListener('click', surClic)
  })

  /* ---------- 2. Révélation du mot au scroll ---------- */
  // On ajoute .revele à l'entrée ; on l'enlève si l'on remonte
  // au-dessus : le mot disparaîtra par où il est venu et rejouera
  // sa révélation (cohérence spatiale).
  const declencheurMot = ScrollTrigger.create({
    trigger: el,
    start: 'top 55%',
    onEnter: () => titre.classList.add('revele'),
    onLeaveBack: () => titre.classList.remove('revele')
  })
  nettoyages.push(() => declencheurMot.kill())
  poeme.classList.add('apparait')
  const declencheurPoeme = ScrollTrigger.create({
    trigger: el,
    start: 'top 70%',
    onEnter: () => poeme.classList.add('dedans')
  })
  nettoyages.push(() => declencheurPoeme.kill())

  /* ---------- 3. Scène Three.js ---------- */
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !mobile, alpha: false, powerPreference: 'high-performance' })
  } catch (err) {
    // Pas de WebGL : le texte reste, le fond CSS prend le relais.
    el.classList.add('nuit--sans-webgl')
    return { destroy: () => nettoyages.forEach((f) => f()), initiales: () => [] }
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping // adoucit les hautes lumières des torches
  renderer.toneMappingExposure = 1.05
  scene3D.appendChild(renderer.domElement)

  // Palette : uniquement les variables CSS existantes
  const C = {
    fond: couleurCSS('--bg-deep'),
    sol: couleurCSS('--bg'),
    pierre: couleurCSS('--border').lerp(couleurCSS('--muted'), 0.35),
    lune: couleurCSS('--text'),
    froid: couleurCSS('--accent'),
    ciel: couleurCSS('--accent2'),
    chaud: couleurCSS('--warn')
  }

  const scene = new THREE.Scene()
  scene.background = C.fond
  /* Brouillard exponentiel : la part de couleur du brouillard
     vaut 1 − e^(−(densité·distance)²). Proche = net, loin = fondu
     dans le fond → profondeur « atmosphérique » gratuite. */
  scene.fog = new THREE.FogExp2(C.fond, 0.028)

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400)

  const ressources = [] // géométries/matériaux/textures à libérer

  const garder = (obj) => {
    ressources.push(obj)
    return obj
  }

  /* --- Lumières --- */
  // Hémisphère : le ciel (violet) éclaire le dessus des pierres,
  // le sol (bleu nuit) le dessous → volume sans ombre portée.
  scene.add(new THREE.HemisphereLight(C.ciel, C.fond, 0.35))
  // Clair de lune : lumière directionnelle froide (rayons parallèles,
  // comme le soleil — la lune est « à l'infini »).
  const clair = new THREE.DirectionalLight(C.lune.clone().lerp(C.froid, 0.4), 0.9)
  clair.position.set(-18, 22, -30)
  scene.add(clair)

  /* --- Sol --- */
  const matSol = garder(new THREE.MeshStandardMaterial({ color: C.sol, roughness: 1, metalness: 0 }))
  const geoSol = garder(new THREE.CircleGeometry(80, 40))
  const sol = new THREE.Mesh(geoSol, matSol)
  sol.rotation.x = -Math.PI / 2 // le cercle est créé vertical : on le couche
  scene.add(sol)

  /* --- Temple mégalithique (13 volumes) --- */
  // flatShading : une normale par face → facettes visibles, look low-poly.
  const matPierre = garder(new THREE.MeshStandardMaterial({ color: C.pierre, roughness: 0.92, metalness: 0.02, flatShading: true }))
  const temple = new THREE.Group()
  scene.add(temple)
  const alea = aleaGraine(2026)

  // 3 marches : cylindres à 8 côtés (octogones) de rayon décroissant.
  const HAUTEUR_MARCHE = 0.4
  ;[7, 6, 5].forEach((r, i) => {
    const g = garder(new THREE.CylinderGeometry(r, r + 0.15, HAUTEUR_MARCHE, 8))
    const m = new THREE.Mesh(g, matPierre)
    m.position.y = HAUTEUR_MARCHE / 2 + i * HAUTEUR_MARCHE
    m.rotation.y = Math.PI / 8 // aligne une face vers la caméra de départ
    temple.add(m)
  })
  const DESSUS = HAUTEUR_MARCHE * 3 // hauteur du plateau

  // Monolithe central : une dalle haute et fine.
  const geoMono = garder(new THREE.BoxGeometry(1.4, 5.6, 0.7))
  const mono = new THREE.Mesh(geoMono, matPierre)
  mono.position.y = DESSUS + 2.8
  mono.rotation.y = 0.3
  temple.add(mono)

  /* 3 trilithes (2 piliers + 1 linteau) répartis sur un cercle.
     Coordonnées polaires → cartésiennes :
        x = R·cos(α), z = R·sin(α)
     et on tourne chaque trilithe de −α + π/2 pour qu'il fasse
     face au centre (sa largeur reste tangente au cercle). */
  const geoPilier = garder(new THREE.BoxGeometry(0.85, 3.8, 0.85))
  const geoLinteau = garder(new THREE.BoxGeometry(3.3, 0.65, 1))
  const R_TRILITHE = 3.5
  for (let k = 0; k < 3; k++) {
    const alpha = (k / 3) * Math.PI * 2 + Math.PI / 2
    const groupe = new THREE.Group()
    groupe.position.set(Math.cos(alpha) * R_TRILITHE, DESSUS, Math.sin(alpha) * R_TRILITHE)
    groupe.rotation.y = -alpha + Math.PI / 2
    for (const cote of [-1, 1]) {
      const p = new THREE.Mesh(geoPilier, matPierre)
      p.position.set(cote * 1.2, 1.9, 0)
      // Légère inclinaison aléatoire (±2,5°) : pierres posées à la main.
      p.rotation.z = (alea() - 0.5) * 0.09
      p.rotation.y = (alea() - 0.5) * 0.12
      groupe.add(p)
    }
    const l = new THREE.Mesh(geoLinteau, matPierre)
    l.position.y = 3.8 + 0.32
    l.rotation.z = (alea() - 0.5) * 0.05
    groupe.add(l)
    temple.add(groupe)
  }

  /* --- Torches : poteau + flamme émissive + PointLight --- */
  const NB_TORCHES = mobile ? 2 : 3
  const geoPoteau = garder(new THREE.CylinderGeometry(0.06, 0.09, 1.4, 6))
  const geoFlamme = garder(new THREE.ConeGeometry(0.16, 0.42, 6))
  // MeshBasicMaterial n'est pas éclairé : la flamme « brille » par elle-même.
  const matFlamme = garder(new THREE.MeshBasicMaterial({ color: C.chaud, fog: false }))
  const texHaloFeu = garder(textureHalo(C.chaud))
  const matHaloFeu = garder(new THREE.SpriteMaterial({ map: texHaloFeu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  const torches = []
  for (let k = 0; k < NB_TORCHES; k++) {
    // décalées d'un demi-pas par rapport aux trilithes → entre eux
    const alpha = ((k + 0.5) / NB_TORCHES) * Math.PI * 2 + Math.PI / 2
    const x = Math.cos(alpha) * 4.6
    const z = Math.sin(alpha) * 4.6
    const poteau = new THREE.Mesh(geoPoteau, matPierre)
    poteau.position.set(x, DESSUS + 0.7, z)
    const flamme = new THREE.Mesh(geoFlamme, matFlamme)
    flamme.position.set(x, DESSUS + 1.62, z)
    const halo = new THREE.Sprite(matHaloFeu)
    halo.position.copy(flamme.position)
    halo.scale.setScalar(2.2)
    /* PointLight : lumière qui rayonne dans toutes les directions.
       decay = 2 → loi physique de l'inverse du carré : à distance
       double, l'éclairement est divisé par 4. */
    const lumiere = new THREE.PointLight(C.chaud, 0, 16, 2)
    lumiere.position.set(x, DESSUS + 1.7, z)
    temple.add(poteau, flamme, halo, lumiere)
    torches.push({ flamme, halo, lumiere, phase: alea() * 100, base: lumiere.position.clone() })
  }

  /* --- Lune : sphère émissive + halo --- */
  const geoLune = garder(new THREE.SphereGeometry(2.6, 24, 16))
  const matLune = garder(new THREE.MeshBasicMaterial({ color: C.lune, fog: false }))
  const lune = new THREE.Mesh(geoLune, matLune)
  lune.position.set(-26, 30, -70)
  const texHaloLune = garder(textureHalo(C.lune.clone().lerp(C.froid, 0.3)))
  const matHaloLune = garder(new THREE.SpriteMaterial({ map: texHaloLune, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))
  const haloLune = new THREE.Sprite(matHaloLune)
  haloLune.position.copy(lune.position)
  haloLune.scale.setScalar(26)
  scene.add(lune, haloLune)

  /* --- Étoiles : Points sur une demi-sphère lointaine ---
     Piège classique : tirer un angle de hauteur φ uniforme
     entasse les étoiles au zénith. Pour une répartition uniforme
     sur la sphère, on tire y = cos(φ) uniforme (ici dans
     [0,05 ; 1] : seulement au-dessus de l'horizon) et l'angle
     horizontal θ uniforme dans [0, 2π[. Puis :
        r_h = √(1 − y²)   (rayon du cercle à cette hauteur)
        x = r_h·cos θ,  z = r_h·sin θ                         */
  const NB_ETOILES = mobile ? 900 : 2600
  const RAYON_CIEL = 160
  const positions = new Float32Array(NB_ETOILES * 3)
  for (let i = 0; i < NB_ETOILES; i++) {
    const y = 0.05 + Math.random() * 0.95
    const theta = Math.random() * Math.PI * 2
    const rh = Math.sqrt(1 - y * y)
    positions[i * 3] = rh * Math.cos(theta) * RAYON_CIEL
    positions[i * 3 + 1] = y * RAYON_CIEL
    positions[i * 3 + 2] = rh * Math.sin(theta) * RAYON_CIEL
  }
  const geoEtoiles = garder(new THREE.BufferGeometry())
  geoEtoiles.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const matEtoiles = garder(new THREE.PointsMaterial({ color: C.lune, size: mobile ? 0.9 : 0.7, sizeAttenuation: true, transparent: true, opacity: 0.85, fog: false, depthWrite: false }))
  const etoiles = new THREE.Points(geoEtoiles, matEtoiles)
  scene.add(etoiles)

  /* ---------- 4. Caméra : orbite pilotée par le scroll ----------
     p ∈ [0, 1] = progression de la section dans l'écran.
     Angle orbital  θ(p) = θ0 + p·Δθ   (on tourne de ~145°)
     Rayon          r(p) = 17 − 4p      (on se rapproche)
     Hauteur        h(p) = 9 − 6p       (on descend vers le sol)
     Position = (r·cos θ, h, r·sin θ) : coordonnées cylindriques
     autour de l'axe vertical du temple. */
  const THETA0 = Math.PI * 0.62
  const DELTA_THETA = Math.PI * 0.8
  const regard = new THREE.Vector3()
  const progres = creerRessort(0, 0.7, 1) // ressort critique : jamais de dépassement
  const souris = { x: 0, y: 0, cx: 0, cy: 0 } // cible (cx) et valeur lissée (x)

  function placerCamera(p) {
    const theta = THETA0 + p * DELTA_THETA + souris.x * 0.06
    const r = 17 - 4 * p
    const h = 9 - 6 * p + souris.y * 0.5
    camera.position.set(Math.cos(theta) * r, h, Math.sin(theta) * r)
    regard.set(0, 2.6 + p * 0.6, 0)
    camera.lookAt(regard)
  }

  const declencheurCamera = ScrollTrigger.create({
    trigger: el,
    start: 'top bottom', // dès que le haut de la section entre par le bas
    end: 'bottom top', //   jusqu'à ce que son bas sorte par le haut
    onUpdate: (st) => { progres.cible = st.progress }
  })
  nettoyages.push(() => declencheurCamera.kill())
  progres.x = progres.cible = declencheurCamera.progress || 0

  // Parallaxe souris (desktop uniquement, coordonnées normalisées −1…1)
  if (!mobile && !reduit) {
    const surMouvement = (e) => {
      const b = el.getBoundingClientRect()
      souris.cx = ((e.clientX - b.left) / b.width) * 2 - 1
      souris.cy = ((e.clientY - b.top) / b.height) * 2 - 1
    }
    el.addEventListener('pointermove', surMouvement)
    nettoyages.push(() => el.removeEventListener('pointermove', surMouvement))
  }

  /* ---------- 5. Taille ---------- */
  function redimensionner() {
    const l = el.clientWidth || window.innerWidth
    const h = el.clientHeight || window.innerHeight
    renderer.setSize(l, h, false)
    camera.aspect = l / h
    // Écran étroit (portrait) : on élargit le champ vertical pour
    // garder le temple entier dans le cadre.
    camera.fov = camera.aspect < 0.8 ? 58 : 42
    camera.updateProjectionMatrix()
    if (reduit || !visible) rendreUneFois()
  }

  /* ---------- 6. Boucle (branchée sur le ticker GSAP = rAF unique) ---------- */
  let visible = false
  let temps = 0

  function animerTorches(t) {
    for (const torche of torches) {
      /* Vacillement = somme de signaux de fréquences différentes :
         - sin lent (respiration de la flamme),
         - sin rapide de faible amplitude,
         - bruit 1D (irrégularité, rien ne se répète exactement).
         On reste dans [~0,6 ; ~1,15] pour ne jamais « éteindre ». */
      const f = torche.phase
      const v = 0.82 + 0.1 * Math.sin(t * 2.3 + f) + 0.05 * Math.sin(t * 11.7 + f * 3) + 0.28 * (bruit1D(t * 7 + f) - 0.5)
      torche.lumiere.intensity = 26 * v
      torche.flamme.scale.set(1, 0.8 + v * 0.45, 1)
      torche.halo.material.opacity = 0.65 + 0.35 * v // matériau partagé : effet commun, coût nul
      // micro-déplacement de la source → les ombres « dansent »
      torche.lumiere.position.x = torche.base.x + (bruit1D(t * 3 + f + 50) - 0.5) * 0.12
      torche.lumiere.position.z = torche.base.z + (bruit1D(t * 3 + f + 90) - 0.5) * 0.12
    }
  }

  function rendreUneFois() {
    animerTorches(temps)
    placerCamera(progres.x)
    renderer.render(scene, camera)
  }

  function tick(_t, deltaMs) {
    if (!visible || document.hidden) return // hors écran : zéro calcul GPU
    // dt borné : après un onglet en veille, pas de saut géant du ressort
    const dt = Math.min((deltaMs || 16.7) / 1000, 1 / 30)
    temps += dt
    progres.pas(dt)
    /* Lissage exponentiel indépendant du framerate :
       facteur = 1 − (1 − 0,05)^(dt·60) ≡ lerp 0,05 à 60 i/s,
       et le même rendu à 120 Hz (pas « deux fois plus rapide »). */
    const k = 1 - Math.pow(0.95, dt * 60)
    souris.x += (souris.cx - souris.x) * k
    souris.y += (souris.cy - souris.y) * k
    etoiles.rotation.y += dt * 0.004 // la voûte tourne imperceptiblement
    animerTorches(temps)
    placerCamera(progres.x)
    renderer.render(scene, camera)
  }

  if (!reduit) {
    gsap.ticker.add(tick)
    nettoyages.push(() => gsap.ticker.remove(tick))
  }

  // Pause hors écran : l'IntersectionObserver coupe le rendu.
  const observateur = new IntersectionObserver(([entree]) => {
    visible = entree.isIntersecting
  }, { rootMargin: '120px 0px' })
  observateur.observe(el)
  nettoyages.push(() => observateur.disconnect())

  const ro = new ResizeObserver(() => redimensionner())
  ro.observe(el)
  nettoyages.push(() => ro.disconnect())

  if (reduit) {
    // Mouvement réduit : une seule image fixe, cadrage médian.
    progres.x = 0.35
  }
  redimensionner()
  rendreUneFois()

  /* ---------- 7. API du contrat ---------- */
  return {
    destroy() {
      nettoyages.forEach((f) => f())
      ressources.forEach((r) => r.dispose && r.dispose())
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
    initiales() {
      // Le mot géant dépend de la police display : on attend son chargement.
      return [document.fonts ? document.fonts.ready : Promise.resolve()]
    }
  }
}
