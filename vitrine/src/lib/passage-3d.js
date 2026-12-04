/* ============================================================
   PASSAGE 3D — le Shuttle passe DEVANT l'écran (changement d'événement
   de la traversée). Chunk chargé À LA DEMANDE par lib/passage.js
   (import dynamique, comme le musée/la boutique) : three.js est partagé
   avec les autres modules 3D, rien n'est chargé au premier écran.
   • Scène : tunnel sous la Manche (anneaux, lampes de paroi), deux voies
     (rails métalliques qui REFLÈTENT les phares), convoi Shuttle (motrice
     à nez incliné, pare-brise, bandeau cyan, baies éclairées), trois feux
     avant + halos additifs, deux faisceaux qui balayent la paroi, feu de
     voie (halo sur le ballast) qui suit le nez du train.
   • Travelling avant (~1,1 s) : la caméra avance pendant que le convoi
     arrive sur la voie voisine et la dépasse au plus près.
   • Interruptible (§3) : un nouvel événement relance un convoi SANS
     re-fondu (l'opacité part de la valeur courante) ; toute saisie
     (pointeur, clavier, molette) accélère la sortie ; onglet masqué → arrêt.
   • Rendu UNIQUEMENT pendant un passage (rAF coupé sinon) ; un seul
     WebGLRenderer, pixelRatio ≤ 1,5. Couleurs lues dans variables.css.
   ============================================================ */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Color, Fog,
  BoxGeometry, TorusGeometry, SphereGeometry, ConeGeometry, PlaneGeometry, CylinderGeometry, BackSide, HemisphereLight,
  MeshBasicMaterial, MeshStandardMaterial, AmbientLight, PointLight, Sprite, SpriteMaterial,
  CanvasTexture, AdditiveBlending, SRGBColorSpace, DoubleSide
} from 'three'

const lisse = (u) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t) }
const rampe = (u, a, b) => lisse((u - a) / (b - a))

function palette() {
  const s = getComputedStyle(document.documentElement)
  // couleurs de la charte (variables.css) ; repli neutre (nom CSS) si absente
  const c = (n) => new Color((s.getPropertyValue(n) || '').trim() || 'gray')
  return {
    deep: c('--bg-deep'), bg: c('--bg'), card: c('--card'), bord: c('--border'), muted: c('--muted'),
    accent: c('--accent'), violet: c('--accent2'), or: c('--warn'), ko: c('--ko'), papier: c('--brume-claire'), encre: c('--bg-deep')   // non ré-affectées par le tunnel
  }
}

/* halo radial (texture partagée) : blanc → transparent, teinté par le matériau */
function texHalo() {
  const tx = document.createElement('canvas'); tx.width = tx.height = 128
  const cx = tx.getContext('2d'), g = cx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.75)')
  g.addColorStop(0.45, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  cx.fillStyle = g; cx.fillRect(0, 0, 128, 128)
  const t = new CanvasTexture(tx); t.colorSpace = SRGBColorSpace
  return t
}

/* faisceau : dégradé longitudinal (fort à la source, nul au bout) */
function texFaisceau() {
  const tx = document.createElement('canvas'); tx.width = 4; tx.height = 128
  const cx = tx.getContext('2d'), g = cx.createLinearGradient(0, 0, 0, 128)
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.9)')
  cx.fillStyle = g; cx.fillRect(0, 0, 4, 128)
  const t = new CanvasTexture(tx); t.colorSpace = SRGBColorSpace
  return t
}

const VOIE_X = 1.75          // la voie du convoi (voisine de celle de la caméra)
const LONG_CAISSE = 24, GAP = 0.9

function construireConvoi(P, halo) {
  const convoi = new Group()
  const caisse = new MeshStandardMaterial({ color: P.papier, roughness: 0.42, metalness: 0.25 })
  const vitre = new MeshStandardMaterial({ color: P.encre, roughness: 0.08, metalness: 0.9, emissive: P.violet, emissiveIntensity: 0.12 })
  const bandeau = new MeshBasicMaterial({ color: P.accent })
  const baie = new MeshBasicMaterial({ color: P.or, transparent: true, opacity: 0.85 })
  const jupe = new MeshStandardMaterial({ color: P.bg, roughness: 0.7 })
  for (let i = 0; i < 4; i++) {
    const g = new Group()
    const corps = new BoxGeometry(2.7, 3.2, LONG_CAISSE, 1, 1, 1)
    if (i === 0) {
      // nez de motrice : arête supérieure avant reculée → pare-brise incliné
      const p = corps.attributes.position
      for (let k = 0; k < p.count; k++) if (p.getZ(k) > 0 && p.getY(k) > 0) p.setZ(k, p.getZ(k) - 2.2)
      p.needsUpdate = true; corps.computeVertexNormals()
      const pb = new Mesh(new PlaneGeometry(2.3, 1.55), vitre)
      pb.position.set(0, 0.9, LONG_CAISSE / 2 - 1.12); pb.rotation.x = -Math.atan2(2.2, 3.2) + 0.03
      g.add(pb)
    }
    g.add(new Mesh(corps, caisse))
    const bas = new Mesh(new BoxGeometry(2.5, 0.55, LONG_CAISSE - 0.4), jupe); bas.position.y = -1.85; g.add(bas)
    for (const s of [-1, 1]) {
      const b = new Mesh(new BoxGeometry(0.03, 0.16, LONG_CAISSE - (i === 0 ? 3 : 0.6)), bandeau)
      b.position.set(s * 1.366, -0.55, i === 0 ? -1.2 : 0); g.add(b)
      // baies éclairées (intérieur des voitures) : 6 fenêtres par flanc
      for (let w = 0; w < 6; w++) {
        const f = new Mesh(new PlaneGeometry(2.4, 0.7), baie)
        f.rotation.y = s * Math.PI / 2
        f.position.set(s * 1.37, 0.55, -LONG_CAISSE / 2 + 3 + w * 3.6 - (i === 0 ? 1.5 : 0))
        if (i === 0 && w > 4) continue
        g.add(f)
      }
    }
    g.position.z = -i * (LONG_CAISSE + GAP)
    convoi.add(g)
  }
  // feux avant : deux bas + un haut (signalisation européenne), halos additifs
  const nez = LONG_CAISSE / 2 + 0.02
  const feux = []
  const matFeu = new MeshBasicMaterial({ color: P.papier })
  for (const [x, y, t] of [[-0.85, -1.05, 1], [0.85, -1.05, 1], [0, 1.65, 0.7]]) {
    const ampoule = new Mesh(new SphereGeometry(0.13, 12, 8), matFeu)
    ampoule.position.set(x, y, nez - (y > 0 ? 2.2 : 0)); convoi.add(ampoule)
    const h = new Sprite(new SpriteMaterial({ map: halo, color: P.or, blending: AdditiveBlending, depthWrite: false, transparent: true }))
    h.position.copy(ampoule.position); h.position.z += 0.1; h.scale.setScalar(2.6 * t); convoi.add(h)
    feux.push({ h, t })
  }
  // feux de gabarit (cyan) qui clignotent en alternance pendant l'approche
  const strobes = []
  for (const x of [-1.2, 1.2]) {
    const h = new Sprite(new SpriteMaterial({ map: halo, color: P.accent, blending: AdditiveBlending, depthWrite: false, transparent: true }))
    h.position.set(x, 1.45, nez - 2.0); h.scale.setScalar(1.1); convoi.add(h)
    strobes.push(h)
  }
  return { convoi, feux, strobes }
}

export function creerPassage3D(hote) {
  const essai = document.createElement('canvas')
  let gl = null
  try { gl = essai.getContext('webgl2') || essai.getContext('webgl') } catch { gl = null }
  if (!gl) return null
  let renderer
  try {
    renderer = new WebGLRenderer({ antialias: (devicePixelRatio || 1) < 2, alpha: true, powerPreference: 'high-performance' })
  } catch { return null }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5))
  renderer.outputColorSpace = SRGBColorSpace
  const cv = renderer.domElement
  cv.className = 'psg-3d'
  cv.setAttribute('aria-hidden', 'true')
  hote.appendChild(cv)
  let perdu = false
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdu = true; arreter() })

  const P = palette()
  const scene = new Scene()
  scene.background = P.deep
  scene.fog = new Fog(P.deep, 8, 150)
  const camera = new PerspectiveCamera(56, 1, 0.1, 400)
  const halo = texHalo()

  /* ---------- tunnel ---------- */
  const anneaux = new Group()
  const matAnneau = new MeshBasicMaterial({ color: P.accent, transparent: true, opacity: 0.5 })
  const matLampe = new MeshBasicMaterial({ color: P.or })
  const geoAnneau = new TorusGeometry(5.3, 0.04, 4, 56)   // anneau complet : le bas passe sous le ballast
  for (let i = 0; i < 26; i++) {
    const a = new Mesh(geoAnneau, matAnneau)
    a.position.set(0.9, 0.4, -i * 7)
    anneaux.add(a)
    if (i % 2 === 0) {   // lampes de paroi, alternées gauche / droite
      const l = new Mesh(new BoxGeometry(0.12, 0.08, 1.1), matLampe)
      l.position.set(i % 4 === 0 ? -4.1 : 5.9, 2.6, -i * 7); anneaux.add(l)
    }
  }
  scene.add(anneaux)
  // paroi du tunnel (face intérieure) : les phares la balayent au passage
  const paroi = new Mesh(new CylinderGeometry(5.5, 5.5, 260, 40, 1, true), new MeshStandardMaterial({ color: P.bg, roughness: 0.85, metalness: 0.1, side: BackSide }))
  paroi.rotation.x = Math.PI / 2; paroi.position.set(0.9, 0.4, -110)
  scene.add(paroi)

  /* ---------- deux voies : rails métalliques + traverses ---------- */
  const matRail = new MeshStandardMaterial({ color: P.muted, metalness: 0.95, roughness: 0.22 })
  const geoRail = new BoxGeometry(0.07, 0.09, 260)
  const AXES = [-VOIE_X * 0.35, VOIE_X]   // voie de la caméra, voie du convoi
  for (const ax of AXES) for (const s of [-0.72, 0.72]) {
    const r = new Mesh(geoRail, matRail); r.position.set(ax + s, -2.55, -110)
    scene.add(r)
  }
  const N_TRAV = 180
  const trav = new InstancedMesh(new BoxGeometry(2.1, 0.08, 0.32), new MeshStandardMaterial({ color: P.bord, roughness: 0.9 }), N_TRAV * 2)
  const o = new Object3D()
  for (let i = 0; i < N_TRAV; i++) for (let k = 0; k < 2; k++) {
    o.position.set(AXES[k], -2.64, 18 - i * 1.25); o.updateMatrix(); trav.setMatrixAt(i * 2 + k, o.matrix)
  }
  scene.add(trav)
  const sol = new Mesh(new PlaneGeometry(9.4, 260), new MeshStandardMaterial({ color: P.deep, roughness: 0.55, metalness: 0.3 }))
  sol.rotation.x = -Math.PI / 2; sol.position.set(0.9, -2.7, -110); scene.add(sol)

  /* ---------- lumière ---------- */
  scene.add(new HemisphereLight(P.papier, P.bg, 1.6))
  scene.add(new AmbientLight(P.violet, 0.5))
  const { convoi, feux, strobes } = construireConvoi(P, halo)
  convoi.position.set(VOIE_X, -0.25, -122)
  scene.add(convoi)
  // feu de voie : éclaire rails et ballast devant le nez (halo qui court sur la voie)
  const phareSol = new PointLight(P.or, 60, 26, 1.6)
  scene.add(phareSol)
  const tete = new PointLight(P.papier, 18, 12, 2)
  scene.add(tete)
  // faisceaux qui balayent la paroi
  const matFx = new MeshBasicMaterial({ map: texFaisceau(), color: P.or, transparent: true, opacity: 0.16, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })
  const faisceaux = [-0.85, 0.85].map((x) => {
    const c = new Mesh(new ConeGeometry(2.4, 26, 20, 1, true), matFx)
    c.geometry.translate(0, -13, 0)   // sommet à la lampe
    c.rotation.x = -Math.PI / 2
    const pivot = new Group(); pivot.position.set(x, -1.05, LONG_CAISSE / 2 + 0.1); pivot.add(c)
    convoi.add(pivot)
    return pivot
  })

  /* ---------- boucle ---------- */
  let anim = 0, prec = 0, u = 0, duree = 1100, vitesse = 1, op = 0, opDepart = 0, actif = false
  function taille() {
    const w = innerWidth, h = innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = w / h < 1 ? 70 : 56
    camera.updateProjectionMatrix()
  }

  function image(u) {
    // travelling avant : la caméra avance (et tangue à peine)
    const zc = 6 - 12 * (1 - (1 - u) ** 2)
    camera.position.set(-0.4, 0.15 + Math.sin(u * 9) * 0.02, zc)
    camera.lookAt(0.6, -0.2, zc - 40)
    // le convoi arrive sur la voie voisine et passe au ras de l'objectif
    const zt = -110 + 124 * u ** 1.1 + LONG_CAISSE / 2
    convoi.position.z = zt - LONG_CAISSE / 2
    const nez = zt
    phareSol.position.set(VOIE_X, -1.9, nez + 7)
    tete.position.set(VOIE_X, 0.5, nez + 1.5)
    // balayage : les faisceaux oscillent doucement (lacet + tangage)
    faisceaux.forEach((f, i) => { f.rotation.y = Math.sin(u * 7 + i * 1.3) * 0.12; f.rotation.x = 0.04 + Math.sin(u * 5 + i) * 0.03 })
    // halos : plus gros quand le train approche (éblouissement contenu)
    const pres = rampe(u, 0.35, 0.95)
    feux.forEach(({ h, t }) => h.scale.setScalar((2.4 + pres * 4.5) * t))
    // feux de gabarit : alternance ~3 Hz (sous le seuil photosensible)
    const phase = Math.floor(u * duree / 166) % 2
    strobes[0].material.opacity = phase ? 1 : 0.15
    strobes[1].material.opacity = phase ? 0.15 : 1
    renderer.render(scene, camera)
  }

  function pas(t) {
    const dt = Math.min(50, t - prec || 16); prec = t
    u = Math.min(1, u + (dt / duree) * vitesse)
    // opacité du calque : fondu d'entrée depuis la valeur courante, sortie sur le dernier quart
    const entree = opDepart + (1 - opDepart) * rampe(u, 0, 0.16)
    op = Math.min(entree, 1 - rampe(u, 0.8, 1))
    cv.style.opacity = op.toFixed(3)
    image(u)
    if (u >= 1) { arreter(); return }
    anim = requestAnimationFrame(pas)
  }

  function accelerer() { if (actif) vitesse = 3 }
  const opts = { passive: true, capture: true }
  function ecouter(on) {
    const f = on ? addEventListener : removeEventListener
    for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) f(ev, accelerer, opts)
  }

  function jouer({ duree: d = 1100 } = {}) {
    if (perdu) return false
    if (document.hidden) return true
    taille()
    duree = d; vitesse = 1
    // interruption : on repart d'un convoi au loin, le calque garde son opacité courante
    opDepart = actif ? op : 0
    u = 0
    if (!actif) { actif = true; cv.classList.add('psg-3d--on'); ecouter(true) }
    if (!anim) { prec = performance.now(); anim = requestAnimationFrame(pas) }
    return true
  }

  function arreter() {
    cancelAnimationFrame(anim); anim = 0
    actif = false; op = 0
    cv.style.opacity = '0'
    cv.classList.remove('psg-3d--on')
    ecouter(false)
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) arreter() })

  // première image hors écran : compile les shaders AVANT le premier passage (pas d'à-coup)
  taille(); image(0)
  return { jouer, arreter, get perdu() { return perdu } }
}
