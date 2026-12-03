/* ============================================================
   PRODUIT 3D — visionneuse interactive de la page caméléon.
   Chargé en import DYNAMIQUE par pages/boutique.js (chunk three
   partagé), seulement quand la fiche entre dans le viewport.
   • Modèles procéduraux : chaussette (balayage d'anneaux lisse le long
     d'une courbe, tricot sheen) et vélo gravel low-poly (tubes, roues, cintre).
     Zéro fichier, zéro requête.
   • Couleurs : variables Tokyo Night de variables.css lues au
     runtime (getComputedStyle) — aucune teinte hors palette.
   • Un seul WebGLRenderer par page : son canvas passe d'une fiche
     à l'autre (chaussettes ⇄ vélo).
   • Contrôle maison : glisser = rotation (inertie amortie), molette /
     pincer = zoom borné 0,8×–1,6×, flèches = 10°/pas, +/- = zoom.
     Rendu À LA DEMANDE : la boucle rAF ne tourne que pendant un
     mouvement, et jamais hors viewport ni onglet caché.
   • reduced-motion : pas de dérive, pas d'inertie, pas de lissage ;
     le drag (geste volontaire) reste actif.
   • Coloris : vue.teindre(hex) recolore le modèle monté (corps = hex
     produit Decathlon, détails dérivés). Transition par ressort critique
     depuis la teinte AFFICHÉE (interruptible) ; immédiate en reduced-motion.
     Modèle sans teinte (vélo) : sélection acceptée, rendu inchangé.
   ============================================================ */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Color, Vector3, Box3, Sphere,
  MeshStandardMaterial, LineBasicMaterial, LineSegments, BufferGeometry, Float32BufferAttribute,
  CylinderGeometry, TorusGeometry, SphereGeometry, BoxGeometry, TubeGeometry, CatmullRomCurve3,
  DirectionalLight, AmbientLight, SRGBColorSpace, MeshPhysicalMaterial, MeshBasicMaterial, PlaneGeometry,
  CanvasTexture, BackSide, ACESFilmicToneMapping, NoToneMapping
} from 'three'

let renderer = null   // unique pour la page
let actif = null      // vue montée (une à la fois)

const v3 = (x, y, z = 0) => new Vector3(x, y, z)
function palette() {
  const s = getComputedStyle(document.documentElement)
  const c = (n, repli) => new Color((s.getPropertyValue(n) || '').trim() || repli)
  return {
    ink: c('--ink', '#191d29'), inkSoft: c('--ink-soft', '#4a5164'),
    paper: c('--paper', '#f4f1ea'), paper2: c('--paper-2', '#eae5d9'), line: c('--paper-line', '#d5cebd'),
    accent: c('--accent', '#2ac3de'), warn: c('--warn', '#e0af68'),
    gris: c('--gris-moyen', '#8d8d8a'), grisPale: c('--gris-pale', '#c9c9c5'), deep: c('--bg-deep', '#080b14')
  }
}
/* coloris produit → teinte de corps lisible sur fond papier :
   noir relevé au niveau de l'encre (garde le modelé), blanc plafonné (ne se fond pas dans le papier) */
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const hsl = { h: 0, s: 0, l: 0 }
function lisible(hex, P) {
  if (typeof hex !== 'string' || !HEX.test(hex)) return null
  const c = new Color(hex)
  const l = c.getHSL(hsl).l, lEncre = P.ink.getHSL({ h: 0, s: 0, l: 0 }).l
  if (l < lEncre) c.setHSL(hsl.h, hsl.s, lEncre)                              // noir → plancher à la luminance de l'encre, teinte du coloris
  else if (l > 0.82) c.setHSL(hsl.h, hsl.s * 0.6, 0.82 + (l - 0.82) * 0.35)  // blanc → plafond (contour lisible), reflet froid adouci
  return c
}
const mat = (color, o = {}) => new MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, flatShading: true, ...o })

/* ---------- CHAUSSETTE : anneaux balayés le long d'une courbe ----------
   Géométrie indexée lisse (M × N+1 sommets). Repère d'anneau EXPLICITE
   (courbe plane z = 0) : av = z × tangente pointe vers l'avant de la jambe
   puis vers le cou-de-pied ; −av = arrière / semelle. Pas de Frenet (son
   transport parallèle peut basculer d'un anneau à l'autre). */
const lisse = (x) => x * x * (3 - 2 * x)
function profil(cles, t) {           // interpolation douce entre points clés [t, valeur]
  if (t <= cles[0][0]) return cles[0][1]
  for (let k = 1; k < cles.length; k++) {
    const [t1, v1] = cles[k], [t0, v0] = cles[k - 1]
    if (t <= t1) return v0 + (v1 - v0) * lisse((t - t0) / (t1 - t0))
  }
  return cles[cles.length - 1][1]
}
const cloche = (t, c, l) => Math.exp(-((t - c) ** 2) / l)
function chaussette(P) {
  // jambe inclinée ≈ 10° vers l'avant, pied court qui descend vers la pointe (ratio calé sur la photo produit)
  const courbe = new CatmullRomCurve3([
    v3(0.115, 0.95), v3(0.07, 0.68), v3(0.02, 0.42), v3(0.005, 0.23), v3(0.12, 0.035), v3(0.33, -0.03), v3(0.47, -0.075), v3(0.59, -0.11)
  ])
  const N = 90, M = 40, Z = v3(0, 0, 1), ARRIERE = v3(-1, -0.45).normalize()
  // repères en longueur d'arc : jambe depuis l'ouverture (tj), pied en fraction talon → pointe (tp)
  const LONG = courbe.getLengths(700), S = LONG[700], S_COIN = LONG[400], F = S - S_COIN   // coin = 5e des 8 points (u = 4/7)
  const tj = (s) => s / S, tp = (f) => (S_COIN + f * F) / S
  const T_TALON = tj(0.854), T_REVERS = tj(0.137), L_TALON = 0.0117 / (S * S)
  // mollet → cheville → talon → voûte → avant-pied ; la pointe se ferme en ellipse (23 % finaux du pied)
  const T_POINTE = tp(0.77)
  const RAYON = [[0, 0.16], [tj(0.29), 0.16], [tj(0.649), 0.125], [tj(0.871), 0.15], [tp(0.22), 0.145], [tp(0.59), 0.15], [T_POINTE, 0.125]]
  const rayon = (t) => {
    let r = profil(RAYON, t)
    if (t > T_POINTE) r *= Math.sqrt(Math.max(0, 1 - ((t - T_POINTE) / (1 - T_POINTE)) ** 2))
    return r
  }
  const rampe = (t, a, b) => lisse(Math.min(1, Math.max(0, (t - a) / (b - a))))
  const pied = (t) => rampe(t, tj(0.905), tp(0.29))   // fondu jambe ronde → pied (talon gardé rond)
  const pos = [], col = [], idx = [], poids = []
  const av = new Vector3(), p = new Vector3(), q = new Vector3(), d = new Vector3()
  for (let i = 0; i <= N; i++) {
    const t = i / N
    courbe.getPointAt(t, p)
    // repère sur une corde ±δ (tangente lissée) : au coude serré, les anneaux pivotent progressivement → pas d'arête au cou-de-pied
    courbe.getPointAt(Math.min(1, t + 0.035), q).sub(courbe.getPointAt(Math.max(0, t - 0.035), d))
    av.crossVectors(Z, q).normalize()
    p.addScaledVector(ARRIERE, 0.085 * cloche(t, T_TALON - tj(0.017), L_TALON))   // bosse de talon : arrière-bas, hors de l'axe
    const r0 = Math.max(rayon(t), 0.003), f = pied(t)
    // section : semelle plate / cou-de-pied bombé, aplati vers la pointe
    const dessus = 1 - f * (1 - (0.88 - 0.2 * rampe(t, tp(0.36), tp(0.863))))
    const dessous = 1 - f * 0.45
    // côtes verticales : marquées au revers, franches sur la jambe, estompées sur le pied
    const bord = rampe(T_REVERS + tj(0.0205) - t, 0, tj(0.041))   // revers : transition sur 2 anneaux
    const cote = 0.05 * bord + (1 - bord) * (0.03 * (1 - f) + 0.008 * f)
    const revers = 1 + 0.04 * bord
    // renfort talon / pointe : poids par anneau (teinte dérivée du corps, cf. teindre)
    poids.push(Math.max(cloche(t, T_TALON + tj(0.017), L_TALON * 0.75), rampe(t, tp(0.68), tp(0.817))))
    for (let j = 0; j < M; j++) {
      const ang = (j / M) * Math.PI * 2, c = Math.cos(ang), s = Math.sin(ang)
      const r = r0 * revers * (1 + cote * Math.cos(ang * 20))
      q.copy(p).addScaledVector(av, c * r * (c >= 0 ? dessus : dessous)).addScaledVector(Z, s * r)
      pos.push(q.x, q.y, q.z)
      col.push(0, 0, 0)
    }
  }
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const a = i * M + j, b = i * M + ((j + 1) % M), c = a + M, d = b + M
      idx.push(a, b, c, b, d, c)   // sens trigo vu de l'extérieur : normales sortantes
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  // tricot : sheen (duvet sur les bords), aucune brillance
  const tricot = new MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 0,
    sheen: 1, sheenColor: P.inkSoft, sheenRoughness: 0.8 })
  const corps = new Mesh(g, tricot)
  const interieur = new Mesh(g, new MeshStandardMaterial({ color: P.deep, roughness: 1, side: BackSide }))
  /* teinte : corps = coloris ; renfort talon/pointe = corps éclairci (foncé) ou
     assombri (clair) ; sheen = duvet plus clair sur foncé, atténué sur clair ;
     intérieur = corps plongé dans l'ombre (bleu nuit) */
  const attr = g.getAttribute('color'), renfort = new Color(), rang = new Color(), sh = { h: 0, s: 0, l: 0 }
  function teindre(c) {
    const l = c.getHSL(sh).l, clair = l > 0.5
    renfort.copy(c).offsetHSL(0, 0, clair ? -0.07 : 0.05)
    for (let i = 0; i <= N; i++) {
      rang.copy(c).lerp(renfort, poids[i])
      for (let j = 0; j < M; j++) attr.setXYZ(i * M + j, rang.r, rang.g, rang.b)
    }
    attr.needsUpdate = true
    for (const m of [tricot, maille]) { m.sheenColor.copy(c).offsetHSL(0, 0, clair ? -0.25 : 0.2); m.sheen = clair ? 0.5 : 1 }
    maille.color.copy(c).lerp(renfort, 0.5)
    interieur.material.color.copy(P.deep).lerp(c, 0.18)
  }
  // lisière du revers : fine épaisseur de maille, alignée sur l'ouverture
  const r0 = rayon(0) * 1.04
  const maille = tricot.clone(); maille.vertexColors = false   // tore sans couleurs de sommets : teinte portée par le matériau
  const lisiere = new Mesh(new TorusGeometry(r0, 0.012, 8, 40), maille)
  lisiere.position.copy(courbe.getPointAt(0))
  lisiere.quaternion.setFromUnitVectors(Z, courbe.getTangentAt(0))
  const grp = new Group()
  grp.add(corps, interieur, lisiere)
  // ombre de contact : dégradé radial encre sous la semelle (hors boîte de cadrage)
  const boite = new Box3().setFromObject(grp)
  const tx = document.createElement('canvas'); tx.width = tx.height = 128
  const cx = tx.getContext('2d'), rad = cx.createRadialGradient(64, 64, 0, 64, 64, 64)
  const encre = (a) => P.ink.getStyle().replace('rgb(', 'rgba(').replace(')', `,${a})`)
  rad.addColorStop(0, encre(0.22)); rad.addColorStop(0.55, encre(0.08)); rad.addColorStop(1, encre(0))
  cx.fillStyle = rad; cx.fillRect(0, 0, 128, 128)
  const texture = new CanvasTexture(tx); texture.colorSpace = SRGBColorSpace
  const ombre = new Mesh(new PlaneGeometry(1.25, 0.5), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }))
  ombre.rotation.x = -Math.PI / 2
  ombre.position.set(0.4, boite.min.y - 0.015, 0)
  return { objet: grp, ombre, teindre, lacet: 0.45, tangage: 0.1, cadrage: 1.03, rendu: { tonal: true, key: 3, contreJour: 1.2 } }
}

/* ---------- VÉLO GRAVEL : cadre papier, périphériques encre ---------- */
function tube(a, b, r, m, seg = 7) {
  const d = new Vector3().subVectors(b, a)
  const o = new Mesh(new CylinderGeometry(r, r, d.length(), seg, 1), m)
  o.position.copy(a).addScaledVector(d, 0.5)
  o.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize())
  return o
}
function roue(P, M, x) {
  const g = new Group()
  const pneu = new Mesh(new TorusGeometry(0.335, 0.034, 6, 36), M.pneu)
  const jante = new Mesh(new TorusGeometry(0.298, 0.012, 4, 36), M.jante)
  const moyeu = new Mesh(new CylinderGeometry(0.022, 0.022, 0.1, 8), M.jante)
  moyeu.rotation.x = Math.PI / 2
  const rayons = [], n = 20
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, z = i % 2 ? 0.04 : -0.04
    rayons.push(0, 0, z, Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0)
  }
  const rg = new BufferGeometry()
  rg.setAttribute('position', new Float32BufferAttribute(rayons, 3))
  const disque = new Mesh(new CylinderGeometry(0.08, 0.08, 0.004, 16), M.jante)
  disque.rotation.x = Math.PI / 2; disque.position.z = -0.055
  g.add(pneu, jante, moyeu, new LineSegments(rg, M.rayon), disque)
  g.position.x = x
  return g
}
function velo(P) {
  const M = {
    cadre: mat(P.paper, { roughness: 0.45 }), encre: mat(P.ink, { roughness: 0.6 }),
    pneu: mat(P.ink, { roughness: 0.95 }), jante: mat(P.gris, { roughness: 0.4, metalness: 0.3 }),
    metal: mat(P.grisPale, { roughness: 0.35, metalness: 0.5 }),
    rayon: new LineBasicMaterial({ color: P.grisPale, transparent: true, opacity: 0.55 })
  }
  const g = new Group()
  const AR = v3(-0.51, 0), AV = v3(0.51, 0), PED = v3(-0.07, -0.07)
  const SEL = v3(-0.2, 0.46), TETE_H = v3(0.35, 0.47), TETE_B = v3(0.39, 0.32)
  g.add(roue(P, M, AR.x), roue(P, M, AV.x))
  // cadre (diamant) — bases et haubans doublés de part et d'autre de la roue
  g.add(tube(PED, SEL, 0.02, M.cadre), tube(SEL, TETE_H, 0.019, M.cadre), tube(PED, TETE_B, 0.026, M.cadre),
    tube(TETE_B, TETE_H, 0.024, M.cadre))
  for (const z of [-0.05, 0.05]) {
    g.add(tube(v3(PED.x, PED.y, z * 0.5), v3(AR.x, AR.y, z), 0.012, M.cadre),
      tube(v3(SEL.x + 0.01, SEL.y - 0.02, z * 0.3), v3(AR.x, AR.y, z), 0.01, M.cadre),
      tube(v3(TETE_B.x, TETE_B.y, z * 0.4), v3(AV.x, AV.y, z), 0.013, M.encre))          // fourche carbone
  }
  // tige de selle + selle
  const haut = v3(-0.26, 0.63)
  g.add(tube(v3(-0.205, 0.45), haut, 0.013, M.encre))
  const selle = new Mesh(new SphereGeometry(0.1, 8, 4), M.encre)
  selle.scale.set(1.3, 0.22, 0.42); selle.position.set(-0.27, 0.655, 0)
  g.add(selle)
  // potence + cintre gravel (drops évasés)
  const potence = v3(0.44, 0.5)
  g.add(tube(TETE_H, potence, 0.014, M.encre), tube(v3(0.44, 0.5, -0.2), v3(0.44, 0.5, 0.2), 0.012, M.encre))
  for (const s of [-1, 1]) {
    const z = 0.2 * s
    const drop = new CatmullRomCurve3([v3(0.44, 0.5, z), v3(0.52, 0.49, z * 1.05), v3(0.54, 0.41, z * 1.12), v3(0.48, 0.36, z * 1.18), v3(0.42, 0.37, z * 1.2)])
    g.add(new Mesh(new TubeGeometry(drop, 10, 0.012, 5), M.encre))
    const cocotte = new Mesh(new BoxGeometry(0.06, 0.035, 0.03), M.encre)
    cocotte.position.set(0.525, 0.505, z * 1.05)
    g.add(cocotte)
  }
  // pédalier mono-plateau, manivelles, pédales ; cassette
  const plateau = new Mesh(new TorusGeometry(0.085, 0.008, 4, 24), M.metal)
  plateau.position.set(PED.x, PED.y, 0.07)
  g.add(plateau)
  for (const [s, z] of [[1, 0.085], [-1, -0.085]]) {
    const bout = v3(PED.x + 0.15 * s * Math.cos(0.9), PED.y - 0.15 * s * Math.sin(0.9), z)
    g.add(tube(v3(PED.x, PED.y, z), bout, 0.011, M.encre))
    const pedale = new Mesh(new BoxGeometry(0.07, 0.015, 0.08), M.encre)
    pedale.position.copy(bout).add(v3(0, 0, 0.045 * s))
    g.add(pedale)
  }
  const cassette = new Mesh(new CylinderGeometry(0.045, 0.06, 0.04, 12), M.metal)
  cassette.rotation.x = Math.PI / 2; cassette.position.set(AR.x, AR.y, 0.05)
  g.add(cassette)
  // chaîne : deux brins entre plateau et cassette
  g.add(tube(v3(PED.x, PED.y + 0.085, 0.07), v3(AR.x, AR.y + 0.05, 0.06), 0.004, M.jante, 4),
    tube(v3(PED.x, PED.y - 0.085, 0.07), v3(AR.x, AR.y - 0.05, 0.06), 0.004, M.jante, 4))
  return { objet: g, lacet: -0.55, tangage: 0.16, cadrage: 0.78 }
}

const MODELES = { chaussettes: chaussette, velo, rs500: chaussette, grlvl: velo }   // même gabarit par famille ; roller : photo seule

/* ---------- vue ---------- */
export function monterVue(cadre, id, { reduit = false, teinte = null, surPret = () => {}, surEchec = () => {} } = {}) {
  if (!MODELES[id]) return null
  if (actif) actif.detruire()
  if (!renderer) {
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch { renderer = null; return null }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
    renderer.outputColorSpace = SRGBColorSpace
    renderer.setClearColor(0x000000, 0)
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      const v = actif; renderer = null
      if (v) { v.detruire(); v.echec() }
    })
  }
  const P = palette()
  const scene = new Scene()
  const camera = new PerspectiveCamera(28, 1, 0.05, 20)
  const { objet, ombre, teindre: teindreModele, lacet: lacet0, tangage: tangage0, cadrage, rendu = {} } = MODELES[id](P)
  // coloris : teinte affichée → cible (ressort) ; défaut = encre (rendu historique)
  const tAff = (teindreModele && (lisible(teinte, P) || P.ink.clone())) || null, tCible = tAff?.clone()
  if (tAff) { teindreModele(tAff); cadre.dataset.teinte = tAff.getHexString() }
  // renderer partagé : tone mapping propre à chaque modèle (le vélo garde son rendu linéaire)
  renderer.toneMapping = rendu.tonal ? ACESFilmicToneMapping : NoToneMapping
  const key = new DirectionalLight(P.paper, rendu.key || 2.4); key.position.set(2.2, 3, 2.6)     // key chaude
  const fill = new DirectionalLight(P.accent, 0.45); fill.position.set(-3, 0.5, -1.5) // fill froid discret
  scene.add(key, fill, new AmbientLight(P.paper2, 0.9))
  if (rendu.contreJour) {   // contre-jour : détache le contour sombre du fond papier
    const dos = new DirectionalLight(P.paper, rendu.contreJour); dos.position.set(-1.5, 1, -3)
    scene.add(dos)
  }

  // centrer l'objet sur l'origine (pivot = centre de la boîte englobante)
  const boite = new Box3().setFromObject(objet)
  const centre = boite.getCenter(new Vector3())
  objet.position.sub(centre)
  const pivot = new Group(); pivot.add(objet); scene.add(pivot)
  if (ombre) { ombre.position.sub(centre); pivot.add(ombre) }   // hors boîte : n'influe pas sur le cadrage
  const rayonObj = boite.getBoundingSphere(new Sphere()).radius

  const canvas = renderer.domElement
  canvas.className = 'vue3d-canvas'
  canvas.style.opacity = '0'
  cadre.appendChild(canvas)

  // état : valeurs affichées + cibles ; vitesse de lacet (inertie)
  let lacet = lacet0 - (reduit ? 0 : 0.45), tangage = tangage0, zoom = 1
  let cLacet = lacet, cTangage = tangage0, cZoom = 1
  let vLacet = 0
  let derive = reduit ? 0 : 0.5   // dérive d'invitation : 0,5 rad sur ≤ 4 s, stoppée au 1er contact
  const deriveFin = performance.now() + 3600
  let visible = true, raf = 0, dernier = 0, detruit = false, premier = true
  const ZMIN = 0.8, ZMAX = 1.6, TMIN = -0.45, TMAX = 0.7

  function taille() {
    const w = cadre.clientWidth, h = cadre.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  function dessiner() {
    pivot.rotation.set(tangage, lacet, 0, 'XYZ')
    const fov = (camera.fov * Math.PI) / 180
    const ajuste = Math.min(1, camera.aspect)
    camera.position.set(0, 0, (rayonObj / Math.sin(fov / 2) / ajuste) * cadrage / zoom)
    camera.lookAt(0, 0, 0)
    renderer.render(scene, camera)
    if (premier) { premier = false; canvas.style.opacity = '1'; surPret() }
  }
  const enMouvement = () => glisse || (tAff && !tAff.equals(tCible)) || Math.abs(vLacet) > 1e-4 || Math.abs(cLacet - lacet) > 1e-4 ||
    Math.abs(cTangage - tangage) > 1e-4 || Math.abs(cZoom - zoom) > 1e-4 || derive > 0
  function pas(t) {
    raf = 0
    if (detruit) return
    const dt = Math.min(0.05, dernier ? (t - dernier) / 1000 : 1 / 60)
    dernier = t
    if (derive > 0) {
      if (t > deriveFin) derive = 0
      else { const d = 0.5 * dt / 3.6 * Math.min(1, (deriveFin - t) / 900); cLacet += d; lacet += d }
    }
    if (!glisse && vLacet) {   // inertie : décroissance exponentielle de la vitesse (rad/s)
      cLacet += vLacet * dt; vLacet *= Math.exp(-dt * 4.2)
      if (Math.abs(vLacet) < 0.02) vLacet = 0
    }
    // ressort critique vers la cible (réponse ≈ 0,25 s) ; reduced-motion : immédiat
    const k = reduit || glisse ? 1 : 1 - Math.exp(-dt * 16)
    lacet += (cLacet - lacet) * k; tangage += (cTangage - tangage) * k; zoom += (cZoom - zoom) * k
    if (tAff && !tAff.equals(tCible)) {   // coloris : même ressort critique, depuis la teinte affichée
      const kt = reduit ? 1 : 1 - Math.exp(-dt * 12)
      tAff.lerp(tCible, kt)
      if (Math.abs(tAff.r - tCible.r) + Math.abs(tAff.g - tCible.g) + Math.abs(tAff.b - tCible.b) < 1e-3) tAff.copy(tCible)
      teindreModele(tAff)
    }
    dessiner()
    if (enMouvement()) planifier()
    else dernier = 0
  }
  function planifier() { if (!raf && visible && !document.hidden && !detruit) raf = requestAnimationFrame(pas) }
  const arreterDerive = () => { if (derive) { derive = 0; cLacet = lacet } }

  /* --- pointeurs : 1 = rotation, 2 = pincer --- */
  const pts = new Map()
  let glisse = false, ecart0 = 0, zoom0 = 1, histo = []
  const ecart = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
  function bas(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    canvas.setPointerCapture?.(e.pointerId)
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
    arreterDerive(); vLacet = 0; cLacet = lacet; cTangage = tangage   // saisie en vol : part de la valeur affichée
    glisse = pts.size === 1
    if (pts.size === 2) { ecart0 = ecart(); zoom0 = cZoom }
    histo = [{ x: e.clientX, t: performance.now() }]
    cadre.classList.add('vue3d-saisie', 'vue3d-touche')
    planifier()
  }
  function bouge(e) {
    const p = pts.get(e.pointerId)
    if (!p) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    p.x = e.clientX; p.y = e.clientY
    if (pts.size >= 2) {
      const d = ecart()
      if (ecart0 > 0) cZoom = Math.min(ZMAX, Math.max(ZMIN, zoom0 * d / ecart0))
      zoom = cZoom
    } else {
      const s = 5 / Math.max(240, cadre.clientWidth)    // ~ un demi-tour pour une largeur de carte
      cLacet = lacet = lacet + dx * s
      cTangage = tangage = Math.min(TMAX, Math.max(TMIN, tangage + dy * s * 0.6))
      const t = performance.now()
      histo.push({ x: e.clientX, t }); while (histo.length > 5) histo.shift()
    }
    planifier()
  }
  function haut(e) {
    if (!pts.delete(e.pointerId)) return
    if (pts.size === 1) { glisse = true; histo = [{ x: [...pts.values()][0].x, t: performance.now() }]; return }
    if (pts.size) return
    glisse = false
    cadre.classList.remove('vue3d-saisie')
    const a = histo[0], b = histo[histo.length - 1]
    if (!reduit && a && b && b.t - a.t > 0 && performance.now() - b.t < 80) {
      vLacet = Math.max(-12, Math.min(12, ((b.x - a.x) / (b.t - a.t)) * 1000 * (5 / Math.max(240, cadre.clientWidth))))
    }
    planifier()
  }
  /* molette : zoom borné ; en butée, la page reprend le défilement */
  function molette(e) {
    const vers = cZoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))
    const borne = Math.min(ZMAX, Math.max(ZMIN, vers))
    if (borne === cZoom) return
    e.preventDefault()
    arreterDerive()
    cZoom = borne
    if (reduit) zoom = cZoom
    planifier()
  }
  function clavier(e) {
    const pas10 = Math.PI / 18
    const k = { ArrowLeft: () => { cLacet -= pas10 }, ArrowRight: () => { cLacet += pas10 },
      ArrowUp: () => { cTangage = Math.max(TMIN, cTangage - pas10) }, ArrowDown: () => { cTangage = Math.min(TMAX, cTangage + pas10) },
      '+': () => { cZoom = Math.min(ZMAX, cZoom * 1.1) }, '=': () => { cZoom = Math.min(ZMAX, cZoom * 1.1) },
      '-': () => { cZoom = Math.max(ZMIN, cZoom / 1.1) } }[e.key]
    if (!k) return
    e.preventDefault()
    arreterDerive(); vLacet = 0
    k()
    cadre.classList.add('vue3d-touche')
    planifier()
  }
  canvas.addEventListener('pointerdown', bas)
  canvas.addEventListener('pointermove', bouge)
  canvas.addEventListener('pointerup', haut)
  canvas.addEventListener('pointercancel', haut)
  canvas.addEventListener('wheel', molette, { passive: false })
  cadre.addEventListener('keydown', clavier)

  /* pause hors viewport / onglet caché */
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) planifier() })
  io.observe(cadre)
  const ro = new ResizeObserver(() => { taille(); if (!detruit && visible) dessiner() })
  ro.observe(cadre)
  const surVis = () => { if (!document.hidden) { dernier = 0; planifier() } }
  document.addEventListener('visibilitychange', surVis)

  taille()
  planifier()

  const vue = {
    echec: surEchec,
    /* recolore le modèle monté ; renvoie false si le modèle n'a pas de teinte
       (vélo, coloris unique) ou si le hex est invalide */
    teindre(hex) {
      const c = !detruit && tAff && lisible(hex, P)
      if (!c) return false
      tCible.copy(c)
      cadre.dataset.teinte = c.getHexString()   // teinte cible (sonde de test, non stylée)
      if (reduit) { tAff.copy(c); teindreModele(tAff); if (visible) dessiner() }
      else planifier()
      return true
    },
    detruire() {
      if (detruit) return
      detruit = true
      if (raf) cancelAnimationFrame(raf)
      io.disconnect(); ro.disconnect()
      document.removeEventListener('visibilitychange', surVis)
      canvas.removeEventListener('pointerdown', bas)
      canvas.removeEventListener('pointermove', bouge)
      canvas.removeEventListener('pointerup', haut)
      canvas.removeEventListener('pointercancel', haut)
      canvas.removeEventListener('wheel', molette)
      cadre.removeEventListener('keydown', clavier)
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.() })
      canvas.remove()
      if (actif === vue) actif = null
    }
  }
  actif = vue
  return vue
}
