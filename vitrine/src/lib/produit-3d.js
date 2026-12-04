/* ============================================================
   PRODUIT 3D — visionneuse interactive de la page caméléon.
   Chargé en import DYNAMIQUE par pages/boutique.js (chunk three
   partagé), seulement quand la fiche entre dans le viewport.
   • Modèles procéduraux, UN PAR PRODUIT (jamais deux fiches sur le même rendu) :
     chaussette RS 100 (mi-haute) et RS 500 (tennis haute : bandeau, rayures,
     bande de cheville, médio-pied, aération) — balayage d'anneaux lisse le long
     d'une courbe, tricot sheen ; vélos gravel low-poly Apex (1×12, 45C à crampons,
     hydraulique, 2 bidons) et Discover (1×8, 38C, éclairage, sonnette, inserts) ;
     roller junior Swerve (coque ajustable, manchette, platine, 4 roues 72 mm) ;
     + 4 modèles VIVANTS (04/12) : tente 2 Seconds Easy, sac Arpenaz 100,
     ballon Training (icosaèdre tronqué), montre GPS Race 500 (tracé GPS) —
     rotation lente auto, garde perf < 50 i/s → densité 1 puis repli statique.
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
     Vélo : le coloris teint le cadre ; roller : la coque (manchette en contraste).
   ============================================================ */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Color, Vector3, Box3, Sphere,
  MeshStandardMaterial, LineBasicMaterial, LineSegments, BufferGeometry, Float32BufferAttribute,
  CylinderGeometry, TorusGeometry, SphereGeometry, BoxGeometry, TubeGeometry, CatmullRomCurve3,
  DirectionalLight, AmbientLight, SRGBColorSpace, MeshPhysicalMaterial, MeshBasicMaterial, PlaneGeometry,
  CanvasTexture, BackSide, DoubleSide, IcosahedronGeometry, Raycaster, ACESFilmicToneMapping, NoToneMapping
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
    accent: c('--accent', '#2ac3de'), warn: c('--warn', '#e0af68'), ko: c('--ko', '#f7768e'),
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
const rampe = (t, a, b) => lisse(Math.min(1, Math.max(0, (t - a) / (b - a))))
const bande = (t, a, b, f) => rampe(t, a - f, a + f) * (1 - rampe(t, b - f, b + f))   // 1 dans [a, b], bords fondus sur ±f

/* ombre de contact : dégradé radial encre posé sous l'objet (hors boîte de cadrage) */
function ombreContact(P, objet, w, h, x = 0) {
  const boite = new Box3().setFromObject(objet)
  const tx = document.createElement('canvas'); tx.width = tx.height = 128
  const cx = tx.getContext('2d'), rad = cx.createRadialGradient(64, 64, 0, 64, 64, 64)
  const encre = (a) => P.ink.getStyle().replace('rgb(', 'rgba(').replace(')', `,${a})`)
  rad.addColorStop(0, encre(0.22)); rad.addColorStop(0.55, encre(0.08)); rad.addColorStop(1, encre(0))
  cx.fillStyle = rad; cx.fillRect(0, 0, 128, 128)
  const texture = new CanvasTexture(tx); texture.colorSpace = SRGBColorSpace
  const ombre = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }))
  ombre.rotation.x = -Math.PI / 2
  ombre.position.set(x, boite.min.y - 0.015, 0)
  return ombre
}

/* gabarits chaussette : RS 100 (mi-haute, revers à côtes verticales fines) et
   RS 500 (tennis haute : tige allongée, bandeau élastique à côtes HORIZONTALES,
   deux rayures de tennis, bande renforcée de cheville, serrage médio-pied,
   zone d'aération ajourée sur le cou-de-pied, bouclette plus dense) */
const RS100 = { nom: 'chaussette-rs100', tige: 0, cotes: 20, profondeur: 0.03, anneaux: 90 }
const RS500 = { nom: 'chaussette-rs500', tige: 0.25, cotes: 12, profondeur: 0.042, anneaux: 128,
  bandeau: 0.15, rayures: [[0.2, 0.235], [0.27, 0.305]], cheville: [0.55, 0.72], medio: [0.4, 0.55], aeration: [0.3, 0.72], lisiere: 0.017 }

function chaussette(P, o = RS100) {
  // jambe inclinée ≈ 10° vers l'avant, pied court qui descend vers la pointe (ratio calé sur la photo produit) ;
  // tige haute (RS 500) : un point de plus dans l'axe de la jambe
  const pts = [v3(0.115, 0.95), v3(0.07, 0.68), v3(0.02, 0.42), v3(0.005, 0.23), v3(0.12, 0.035), v3(0.33, -0.03), v3(0.47, -0.075), v3(0.59, -0.11)]
  if (o.tige) pts.unshift(v3(0.115 + 0.167 * o.tige, 0.95 + o.tige))
  const courbe = new CatmullRomCurve3(pts)
  const N = o.anneaux, M = 40, Z = v3(0, 0, 1), ARRIERE = v3(-1, -0.45).normalize()
  // repères en longueur d'arc : jambe depuis l'ouverture du gabarit RS 100 (tj, décalé de la tige ajoutée E),
  // écarts (dj), pied en fraction talon → pointe (tp)
  const D = 120 * (pts.length - 1), LONG = courbe.getLengths(D), S = LONG[D]
  const E = o.tige ? LONG[120] : 0, S_COIN = LONG[120 * (pts.length - 4)], F = S - S_COIN   // coin = 4e point avant la fin
  const dj = (s) => s / S, tj = (s) => (E + s) / S, tp = (f) => (S_COIN + f * F) / S
  const T_TALON = tj(0.854), T_REVERS = dj(0.137), L_TALON = 0.0117 / (S * S)
  // mollet → cheville → talon → voûte → avant-pied ; la pointe se ferme en ellipse (23 % finaux du pied)
  const T_POINTE = tp(0.77)
  const RAYON = [[0, o.tige ? 0.158 : 0.16], [tj(0.29), 0.16], [tj(0.649), 0.125], [tj(0.871), 0.15], [tp(0.22), 0.145], [tp(0.59), 0.15], [T_POINTE, 0.125]]
  const rayon = (t) => {
    let r = profil(RAYON, t)
    if (t > T_POINTE) r *= Math.sqrt(Math.max(0, 1 - ((t - T_POINTE) / (1 - T_POINTE)) ** 2))
    return r
  }
  const pied = (t) => rampe(t, tj(0.905), tp(0.29))   // fondu jambe ronde → pied (talon gardé rond)
  // poids par sommet : renfort (corps éclairci/assombri) et contraste (rayures, médio-pied, aération)
  const pos = [], idx = [], wR = [], wC = []
  const av = new Vector3(), p = new Vector3(), q = new Vector3(), d = new Vector3()
  for (let i = 0; i <= N; i++) {
    const t = i / N
    courbe.getPointAt(t, p)
    // repère sur une corde ±δ (tangente lissée) : au coude serré, les anneaux pivotent progressivement → pas d'arête au cou-de-pied
    courbe.getPointAt(Math.min(1, t + 0.035), q).sub(courbe.getPointAt(Math.max(0, t - 0.035), d))
    av.crossVectors(Z, q).normalize()
    p.addScaledVector(ARRIERE, 0.085 * cloche(t, T_TALON - dj(0.017), L_TALON))   // bosse de talon : arrière-bas, hors de l'axe
    let r0 = Math.max(rayon(t), 0.003)
    const f = pied(t)
    // section : semelle plate / cou-de-pied bombé, aplati vers la pointe
    const dessus = 1 - f * (1 - (0.88 - 0.2 * rampe(t, tp(0.36), tp(0.863))))
    const dessous = 1 - f * 0.45
    // RS 100 : revers à côtes verticales marquées ; RS 500 : bandeau élastique à côtes horizontales (anneau sur deux)
    const bord = o.bandeau ? 0 : rampe(T_REVERS + dj(0.0205) - t, 0, dj(0.041))
    const bandeau = o.bandeau ? 1 - rampe(t, dj(o.bandeau) - dj(0.01), dj(o.bandeau) + dj(0.01)) : 0
    const chev = o.cheville ? bande(t, tj(o.cheville[0]), tj(o.cheville[1]), dj(0.02)) : 0
    const medio = o.medio ? bande(t, tp(o.medio[0]), tp(o.medio[1]), dj(0.015)) : 0
    const cote = (0.05 * bord + (1 - bord) * (o.profondeur * (1 - f) + 0.008 * f)) * (1 - bandeau) * (1 - chev)
    const horiz = 1 + (i % 2 ? 1 : -1) * (0.022 * bandeau + 0.014 * chev)
    r0 *= (1 + 0.04 * bord) * (1 + 0.03 * bandeau + 0.02 * chev) * (1 - 0.035 * medio) * horiz
    const renfort = Math.max(cloche(t, T_TALON + dj(0.017), L_TALON * 0.75), rampe(t, tp(0.68), tp(0.817)), chev)
    const rayure = o.rayures ? Math.max(...o.rayures.map(([a, b]) => bande(t, dj(a), dj(b), dj(0.004)))) : 0
    const aer = o.aeration ? bande(t, tp(o.aeration[0]), tp(o.aeration[1]), dj(0.01)) : 0
    for (let j = 0; j < M; j++) {
      const ang = (j / M) * Math.PI * 2, c = Math.cos(ang), s = Math.sin(ang)
      const r = r0 * (1 + cote * Math.cos(ang * o.cotes))
      q.copy(p).addScaledVector(av, c * r * (c >= 0 ? dessus : dessous)).addScaledVector(Z, s * r)
      pos.push(q.x, q.y, q.z)
      // plante renforcée (RS 500) : moitié semelle du pied ; aération : damier ajouré sur le dessus
      const plante = o.tige && c < -0.2 ? f * 0.85 : 0
      wR.push(Math.max(renfort, plante))
      wC.push(Math.max(rayure, 0.75 * medio, aer * (c > 0.35 && (i + j) % 2 ? 0.55 : 0)))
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
  g.setAttribute('color', new Float32BufferAttribute(new Float32Array(pos.length), 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  // tricot : sheen (duvet sur les bords), aucune brillance ; bouclette intégrale (RS 500) = duvet plus rugueux
  const tricot = new MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 0,
    sheen: 1, sheenColor: P.inkSoft, sheenRoughness: o.tige ? 0.95 : 0.8 })
  const corps = new Mesh(g, tricot)
  const interieur = new Mesh(g, new MeshStandardMaterial({ color: P.deep, roughness: 1, side: BackSide }))
  /* teinte : corps = coloris ; renfort = corps éclairci (foncé) ou assombri (clair) ;
     contraste (rayures, médio-pied, aération) = écart franc de luminance, même teinte ;
     sheen = duvet plus clair sur foncé, atténué sur clair ; intérieur = corps plongé dans l'ombre */
  const attr = g.getAttribute('color'), renfort = new Color(), contraste = new Color(), rang = new Color(), sh = { h: 0, s: 0, l: 0 }
  function teindre(c) {
    const l = c.getHSL(sh).l, clair = l > 0.5
    renfort.copy(c).offsetHSL(0, 0, clair ? -0.07 : 0.05)
    contraste.copy(c).offsetHSL(0, 0, clair ? -0.32 : 0.34)
    for (let v = 0; v < wR.length; v++) {
      rang.copy(c).lerp(renfort, wR[v]).lerp(contraste, wC[v])
      attr.setXYZ(v, rang.r, rang.g, rang.b)
    }
    attr.needsUpdate = true
    for (const m of [tricot, maille]) { m.sheenColor.copy(c).offsetHSL(0, 0, clair ? -0.25 : 0.2); m.sheen = clair ? 0.5 : 1 }
    maille.color.copy(c).lerp(renfort, 0.5)
    interieur.material.color.copy(P.deep).lerp(c, 0.18)
  }
  // lisière de l'ouverture : fine épaisseur de maille (plus épaisse sur le bandeau RS 500)
  const maille = tricot.clone(); maille.vertexColors = false   // tore sans couleurs de sommets : teinte portée par le matériau
  const lisiere = new Mesh(new TorusGeometry(rayon(0) * (o.bandeau ? 1.07 : 1.04), o.lisiere || 0.012, 8, 40), maille)
  lisiere.position.copy(courbe.getPointAt(0))
  lisiere.quaternion.setFromUnitVectors(Z, courbe.getTangentAt(0))
  const grp = new Group()
  grp.add(corps, interieur, lisiere)
  const ombre = ombreContact(P, grp, 1.25, 0.5, 0.4)
  return { nom: o.nom, objet: grp, ombre, teindre, lacet: 0.45, tangage: 0.1, cadrage: o.tige ? 0.98 : 1.03, rendu: { tonal: true, key: 3, contreJour: 1.2 } }
}

/* ---------- VÉLOS GRAVEL : cadre au coloris, périphériques encre ---------- */
function tube(a, b, r, m, seg = 7) {
  const d = new Vector3().subVectors(b, a)
  const o = new Mesh(new CylinderGeometry(r, r, d.length(), seg, 1), m)
  o.position.copy(a).addScaledVector(d, 0.5)
  o.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize())
  return o
}
/* roue : pneu (section selon la monte), jante, moyeu, rayons, disque 160 ; crampons en option */
function roue(M, x, o) {
  const g = new Group()
  const pneu = new Mesh(new TorusGeometry(0.335, o.pneu, 6, 36), M.pneu)
  const jante = new Mesh(new TorusGeometry(0.298, 0.012, 4, 36), M.jante)
  const moyeu = new Mesh(new CylinderGeometry(0.022, 0.022, 0.1, 8), M.jante)
  moyeu.rotation.x = Math.PI / 2
  const rayons = [], n = o.rayons
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, z = i % 2 ? 0.04 : -0.04
    rayons.push(0, 0, z, Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0)
  }
  const rg = new BufferGeometry()
  rg.setAttribute('position', new Float32BufferAttribute(rayons, 3))
  const disque = new Mesh(new CylinderGeometry(0.08, 0.08, 0.004, 16), M.jante)
  disque.rotation.x = Math.PI / 2; disque.position.z = -0.055
  g.add(pneu, jante, moyeu, new LineSegments(rg, M.rayon), disque)
  if (o.crampons) {   // pneus 45C à crampons (Touareg) : blocs en couronne, alternés de part et d'autre
    for (let i = 0; i < o.crampons; i++) {
      const a = (i / o.crampons) * Math.PI * 2, b = new Mesh(new BoxGeometry(0.022, 0.014, 0.026), M.pneu)
      b.position.set(Math.cos(a) * (0.335 + o.pneu * 0.92), Math.sin(a) * (0.335 + o.pneu * 0.92), (i % 2 ? 1 : -1) * o.pneu * 0.45)
      b.rotation.z = a
      g.add(b)
    }
  }
  g.position.x = x
  return g
}
/* gabarits : APEX (beige, SRAM Apex 1×12, plateau 40, cassette 11–44, pneus 45C à crampons,
   freins hydrauliques, deux porte-bidons) et DISCOVER (vert, Microshift 1×8, plateau 38,
   cassette 12–42, pneus 38C lisses, freins à câble, éclairage avant/arrière, sonnette,
   pédales plates, inserts de fourche ×3, un porte-bidon, douille plus haute) */
const APEX = { nom: 'velo-apex', plateau: 0.088, pignons: 12, cassette: [0.078, 0.022], chape: 0.11, pneu: 0.04, crampons: 44, rayons: 24,
  bidons: 2, hydraulique: true, teteH: 0.47, potence: 0.5, flare: 1.2, pedales: [0.06, 0.012, 0.07] }
const DISCOVER = { nom: 'velo-discover', plateau: 0.083, pignons: 8, cassette: [0.074, 0.025], chape: 0.075, pneu: 0.031, crampons: 0, rayons: 32,
  bidons: 1, hydraulique: false, teteH: 0.5, potence: 0.535, flare: 1.08, pedales: [0.095, 0.02, 0.1], eclairage: true, sonnette: true, inserts: 3 }

function velo(P, o = APEX) {
  const M = {
    cadre: mat(P.paper, { roughness: 0.45 }), encre: mat(P.ink, { roughness: 0.6 }),
    pneu: mat(P.ink, { roughness: 0.95 }), jante: mat(P.gris, { roughness: 0.4, metalness: 0.3 }),
    metal: mat(P.grisPale, { roughness: 0.35, metalness: 0.5 }),
    rayon: new LineBasicMaterial({ color: P.grisPale, transparent: true, opacity: 0.55 }),
    gaine: mat(o.hydraulique ? P.ink : P.gris, { roughness: 0.7 })
  }
  const g = new Group()
  const AR = v3(-0.51, 0), AV = v3(0.51, 0), PED = v3(-0.07, -0.07)
  const SEL = v3(-0.2, 0.46), TETE_H = v3(0.35, o.teteH), TETE_B = v3(0.39, 0.32)
  g.add(roue(M, AR.x, o), roue(M, AV.x, o))
  // cadre (diamant) — bases et haubans doublés de part et d'autre de la roue
  g.add(tube(PED, SEL, 0.02, M.cadre), tube(SEL, TETE_H, 0.019, M.cadre), tube(PED, TETE_B, 0.026, M.cadre),
    tube(TETE_B, TETE_H, 0.024, M.cadre))
  for (const z of [-0.05, 0.05]) {
    const fourreau = [v3(TETE_B.x, TETE_B.y, z * 0.4), v3(AV.x, AV.y, z)]
    g.add(tube(v3(PED.x, PED.y, z * 0.5), v3(AR.x, AR.y, z), 0.012, M.cadre),
      tube(v3(SEL.x + 0.01, SEL.y - 0.02, z * 0.3), v3(AR.x, AR.y, z), 0.01, M.cadre),
      tube(...fourreau, 0.013, M.encre))          // fourche carbone
    for (let k = 0; k < (o.inserts || 0); k++) {   // inserts « cargo » : 3 bossages par fourreau
      const b = new Mesh(new CylinderGeometry(0.009, 0.009, 0.02, 6), M.metal)
      b.position.lerpVectors(fourreau[0], fourreau[1], 0.3 + k * 0.17); b.position.z += Math.sign(z) * 0.016
      b.rotation.x = Math.PI / 2
      g.add(b)
    }
  }
  // tige de selle + selle
  const haut = v3(-0.26, 0.63)
  g.add(tube(v3(-0.205, 0.45), haut, 0.013, M.encre))
  const selle = new Mesh(new SphereGeometry(0.1, 8, 4), M.encre)
  selle.scale.set(1.3, 0.22, 0.42); selle.position.set(-0.27, 0.655, 0)
  g.add(selle)
  // potence + cintre gravel (drops évasés : flare propre au modèle)
  const potence = v3(0.44, o.potence)
  g.add(tube(TETE_H, potence, 0.014, M.encre), tube(v3(0.44, o.potence, -0.2), v3(0.44, o.potence, 0.2), 0.012, M.encre))
  const y = o.potence
  for (const s of [-1, 1]) {
    const z = 0.2 * s, fl = o.flare
    const drop = new CatmullRomCurve3([v3(0.44, y, z), v3(0.52, y - 0.01, z * (1 + (fl - 1) * 0.25)), v3(0.54, y - 0.09, z * (1 + (fl - 1) * 0.6)), v3(0.48, y - 0.14, z * fl * 0.98), v3(0.42, y - 0.13, z * fl)])
    g.add(new Mesh(new TubeGeometry(drop, 10, 0.012, 5), M.encre))
    const cocotte = new Mesh(new BoxGeometry(o.hydraulique ? 0.07 : 0.055, o.hydraulique ? 0.045 : 0.032, 0.03), M.encre)   // cocottes hydrauliques plus hautes
    cocotte.position.set(0.525, y + 0.005, z * (1 + (fl - 1) * 0.25))
    g.add(cocotte)
  }
  // pédalier mono-plateau (dents selon le modèle), manivelles, pédales
  const plateau = new Mesh(new TorusGeometry(o.plateau, 0.008, 4, 24), M.metal)
  plateau.position.set(PED.x, PED.y, 0.07)
  g.add(plateau)
  for (const [s, z] of [[1, 0.085], [-1, -0.085]]) {
    const bout = v3(PED.x + 0.15 * s * Math.cos(0.9), PED.y - 0.15 * s * Math.sin(0.9), z)
    g.add(tube(v3(PED.x, PED.y, z), bout, 0.011, M.encre))
    const pedale = new Mesh(new BoxGeometry(...o.pedales), M.encre)
    pedale.position.copy(bout).add(v3(0, 0, (o.pedales[2] / 2 + 0.01) * s))
    g.add(pedale)
  }
  // cassette : un disque par pignon (12 serrés / 8 espacés), du plus grand au plus petit
  const [rMax, rMin] = o.cassette, ep = 0.042 / o.pignons
  for (let k = 0; k < o.pignons; k++) {
    const r = rMax - (rMax - rMin) * (k / (o.pignons - 1))
    const pignon = new Mesh(new CylinderGeometry(r, r, ep * 0.55, 18), M.metal)
    pignon.rotation.x = Math.PI / 2; pignon.position.set(AR.x, AR.y, 0.03 + k * ep)
    g.add(pignon)
  }
  // dérailleur arrière : chape longue (Apex, 44 dents) ou courte (Acolyte), deux galets
  const chape = new Mesh(new BoxGeometry(0.028, o.chape, 0.01), M.encre)
  chape.position.set(AR.x + 0.02, AR.y - 0.05 - o.chape / 2, 0.075); chape.rotation.z = 0.25
  g.add(chape)
  for (const k of [0, 1]) {
    const galet = new Mesh(new CylinderGeometry(0.014, 0.014, 0.012, 10), M.metal)
    galet.rotation.x = Math.PI / 2; galet.position.set(AR.x + 0.02 + 0.25 * o.chape * (k ? -0.1 : 0.1), AR.y - 0.05 - (k ? o.chape * 0.9 : 0.01), 0.08)
    g.add(galet)
  }
  // chaîne : deux brins entre plateau et cassette
  g.add(tube(v3(PED.x, PED.y + o.plateau, 0.07), v3(AR.x, AR.y + rMax * 0.7, 0.06), 0.004, M.jante, 4),
    tube(v3(PED.x, PED.y - o.plateau, 0.07), v3(AR.x + 0.02, AR.y - 0.05 - o.chape, 0.07), 0.004, M.jante, 4))
  // étriers de frein + gaine (durite hydraulique encre / câble gris) le long du diagonal
  for (const x of [AR.x, AV.x]) {
    const etrier = new Mesh(new BoxGeometry(0.05, 0.035, 0.03), M.encre)
    etrier.position.set(x + (x < 0 ? 0.04 : 0.05), 0.07, -0.06)
    g.add(etrier)
  }
  g.add(new Mesh(new TubeGeometry(new CatmullRomCurve3([v3(0.52, y + 0.02, -0.21), v3(0.46, y + 0.04, -0.1), TETE_H.clone().setZ(-0.03),
    v3(0.1, 0.15, -0.035), PED.clone().setZ(-0.04), v3(-0.3, -0.02, -0.06), v3(AR.x + 0.04, 0.07, -0.06)]), 30, o.hydraulique ? 0.006 : 0.004, 4), M.gaine))
  // porte-bidons + bidons (diagonal ; Apex : aussi sur le tube de selle)
  const bidon = (a, b, n) => {
    const d = new Vector3().subVectors(b, a).normalize(), c = new Vector3().lerpVectors(a, b, 0.5).addScaledVector(n, 0.05)
    const corps = new Mesh(new CylinderGeometry(0.034, 0.034, 0.17, 12), M.encre)
    corps.position.copy(c); corps.quaternion.setFromUnitVectors(v3(0, 1, 0), d)
    const cage = new Mesh(new CylinderGeometry(0.037, 0.037, 0.12, 12, 1, true), M.metal)
    cage.position.copy(c); cage.quaternion.copy(corps.quaternion)
    g.add(corps, cage)
  }
  bidon(v3(0.0, 0.03), v3(0.25, 0.22), v3(-0.6, 0.8).normalize())
  if (o.bidons > 1) bidon(v3(-0.1, 0.06), v3(-0.17, 0.33), v3(0.97, 0.24).normalize())
  if (o.eclairage) {   // éclairage fourni : phare (papier lumineux) au cintre, feu arrière (rouge palette) sous la selle
    const phare = new Mesh(new BoxGeometry(0.045, 0.03, 0.035), new MeshStandardMaterial({ color: P.paper, emissive: P.paper, emissiveIntensity: 0.9 }))
    phare.position.set(0.47, y - 0.03, 0)
    const feu = new Mesh(new BoxGeometry(0.02, 0.045, 0.03), new MeshStandardMaterial({ color: P.ko, emissive: P.ko, emissiveIntensity: 0.8 }))
    feu.position.set(-0.235, 0.56, 0)
    g.add(phare, feu)
  }
  if (o.sonnette) {
    const sonnette = new Mesh(new SphereGeometry(0.022, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.metal)
    sonnette.position.set(0.44, y + 0.012, 0.09)
    g.add(sonnette)
  }
  const teindre = (c) => { M.cadre.color.copy(c) }
  return { nom: o.nom, objet: g, teindre, lacet: -0.55, tangage: 0.16, cadrage: 0.78 }
}

/* ---------- ROLLER JUNIOR (Swerve) : coque ajustable, manchette, platine alu, 4 roues 72 mm ----------
   x = longueur (pointe vers +x), y = haut, z = largeur. Échelle : roue Ø 72 mm ≈ 0,24. */
function roller(P) {
  const M = {
    coque: mat(P.paper, { roughness: 0.38, flatShading: false }), embout: mat(P.paper2, { roughness: 0.45, flatShading: false }),
    manchette: mat(P.ink, { roughness: 0.42, flatShading: false }), chausson: mat(P.ink, { roughness: 0.95, flatShading: false }), detail: mat(P.ink, { roughness: 0.55 }), lacet: mat(P.grisPale, { roughness: 0.9 }),
    platine: mat(P.grisPale, { roughness: 0.3, metalness: 0.65 }), roue: mat(P.inkSoft, { roughness: 0.7 }),
    moyeu: mat(P.paper2, { roughness: 0.4, metalness: 0.2 }), axe: mat(P.gris, { roughness: 0.3, metalness: 0.7 })
  }
  const g = new Group()
  const ell = (rx, ry, rz, x, y, m, z = 0) => {
    const s = new Mesh(new SphereGeometry(1, 28, 18), m); s.scale.set(rx, ry, rz); s.position.set(x, y, z); return s
  }
  // 4 roues 72 mm : bandage polyuréthane arrondi (tore) + moyeu + axe
  const XS = [-0.36, -0.12, 0.12, 0.36], YR = 0.12
  for (const x of XS) {
    const bandage = new Mesh(new TorusGeometry(0.092, 0.03, 10, 30), M.roue); bandage.position.set(x, YR, 0)
    const moyeu = new Mesh(new CylinderGeometry(0.064, 0.064, 0.05, 20), M.moyeu); moyeu.rotation.x = Math.PI / 2; moyeu.position.set(x, YR, 0)
    const axe = new Mesh(new CylinderGeometry(0.014, 0.014, 0.12, 8), M.axe); axe.rotation.x = Math.PI / 2; axe.position.set(x, YR, 0)
    g.add(bandage, moyeu, axe)
  }
  // platine aluminium : deux flasques + deux ponts de fixation sous la semelle
  for (const z of [-0.045, 0.045]) {
    const flasque = new Mesh(new BoxGeometry(0.94, 0.07, 0.01), M.platine); flasque.position.set(0, 0.205, z)
    g.add(flasque)
  }
  for (const x of [-0.28, 0.3]) { const pont = new Mesh(new BoxGeometry(0.1, 0.07, 0.09), M.platine); pont.position.set(x, 0.27, 0); g.add(pont) }
  // frein talon : support + patin caoutchouc derrière la dernière roue
  g.add(tube(v3(-0.46, 0.2), v3(-0.56, 0.13), 0.02, M.detail))
  const patin = new Mesh(new CylinderGeometry(0.05, 0.062, 0.08, 14), M.detail); patin.position.set(-0.58, 0.085, 0); patin.rotation.z = -0.5
  g.add(patin)
  // semelle + coque basse (pied) + embout coulissant (réglage 4 pointures : jonction visible) + talon
  const semelle = new Mesh(new BoxGeometry(0.84, 0.035, 0.19), M.detail); semelle.position.set(0.02, 0.315, 0)
  g.add(semelle,
    ell(0.34, 0.15, 0.13, -0.02, 0.4, M.coque),          // coque
    ell(0.17, 0.115, 0.122, 0.3, 0.385, M.embout),        // embout ajustable (pointe)
    ell(0.17, 0.22, 0.14, -0.2, 0.47, M.coque))           // contrefort de talon
  for (const k of [0, 1, 2, 3]) {   // graduations du réglage : 4 crans le long de la jonction
    const cran = new Mesh(new BoxGeometry(0.008, 0.03, 0.01), M.detail); cran.position.set(0.17 + k * 0.025, 0.47, 0.11)
    g.add(cran)
  }
  // tige (chausson) + manchette articulée inclinée vers l'avant
  const tige = new Mesh(new CylinderGeometry(0.135, 0.15, 0.36, 24), M.chausson); tige.position.set(-0.15, 0.66, 0); tige.rotation.z = -0.14
  const manchette = new Mesh(new CylinderGeometry(0.162, 0.158, 0.2, 26, 1, true), M.manchette); manchette.material.side = DoubleSide
  manchette.position.set(-0.13, 0.74, 0); manchette.rotation.z = -0.16
  const col = new Mesh(new TorusGeometry(0.138, 0.028, 8, 26), M.chausson); col.position.set(-0.11, 0.85, 0); col.rotation.set(Math.PI / 2, 0.16, 0)
  const rivet = (z) => { const r = new Mesh(new CylinderGeometry(0.025, 0.025, 0.02, 12), M.axe); r.rotation.x = Math.PI / 2; r.position.set(-0.17, 0.62, z); return r }
  g.add(tige, manchette, col, rivet(0.16), rivet(-0.16))
  // boucle micrométrique sur la manchette + sangle (power strap) à 45° sur le cou-de-pied
  const boucle = new Mesh(new BoxGeometry(0.05, 0.03, 0.05), M.axe); boucle.position.set(0.04, 0.78, 0.05); boucle.rotation.z = -0.16
  const sangle = new Mesh(new TorusGeometry(0.148, 0.013, 4, 24, Math.PI), M.detail)
  sangle.position.set(-0.02, 0.52, 0); sangle.rotation.set(0, 0, -Math.PI / 4)
  g.add(boucle, sangle)
  // laçage du coup-de-pied : 4 passants
  for (let k = 0; k < 4; k++) {
    const l = new Mesh(new BoxGeometry(0.014, 0.01, 0.15), M.lacet); l.position.set(0.06 + k * 0.055, 0.545 - k * 0.025, 0)
    g.add(l)
  }
  /* teinte : coque = coloris ; embout = coque décalée en luminance ; manchette = contraste
     (coque claire → encre, « blanc et noir » ; coque foncée → coque éclaircie) ; moyeux = coque fondue au papier */
  const sh = { h: 0, s: 0, l: 0 }
  function teindre(c) {
    const clair = c.getHSL(sh).l > 0.5
    M.coque.color.copy(c)
    M.embout.color.copy(c).offsetHSL(0, 0, clair ? -0.1 : 0.08)
    M.manchette.color.copy(clair ? P.ink : c.clone().offsetHSL(0, 0, 0.18))
    M.moyeu.color.copy(c).lerp(P.paper2, 0.4)
  }
  const ombre = ombreContact(P, g, 1.5, 0.45, 0)
  return { nom: 'roller-swerve', objet: g, ombre, teindre, lacet: -0.6, tangage: 0.14, cadrage: 0.92, rendu: { tonal: true, key: 2.8, contreJour: 1 } }
}

/* ============================================================
   AJOUT 04/12 — tente, sac, ballon, montre : modèles VIVANTS
   (crochet `anime` : pas(s, dt) à chaque image, fin() = état final
   = pose statique de reduced-motion ; `tourne` = rotation lente
   automatique en rad/s, suspendue au contact, reprise en ressort).
   Matériaux : charte Décathlon de la page (--dec-*, lues sur le cadre),
   lumières/écran : Tokyo Night. Low-poly à facettes (flatShading).
   ============================================================ */
function paletteDec(cadre) {
  const s = getComputedStyle(cadre)
  const c = (n, repli) => new Color((s.getPropertyValue(n) || '').trim() || repli)
  return {
    bleu: c('--dec-bleu', '#3642B8'), encre: c('--dec-encre', '#001018'), encre2: c('--dec-encre-2', '#4E5D6B'),
    filet: c('--dec-filet', '#D9DDE1'), blanc: c('--dec-blanc', '#FFFFFF'), fond2: c('--dec-fond-2', '#EFF1F3'),
    jaune: c('--dec-jaune', '#FFE928'), vert: c('--dec-vert', '#23A942'), rouge: c('--dec-rouge', '#E32630'),
    nuit: c('--dec-nuit', '#142129'), nuit2: c('--dec-nuit-2', '#1A2A34'), nuitFilet: c('--dec-nuit-filet', '#344450'), brume: c('--dec-brume', '#B3BAC3')
  }
}
/* réponse indicielle d'un ressort amorti (0 → 1, dépassement si z < 1) */
function ressort(t, w = 9, z = 0.55) {
  if (t <= 0) return 0
  const wd = w * Math.sqrt(1 - z * z)
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t))
}
const borne01 = (x) => Math.min(1, Math.max(0, x))
/* boîte à coins arrondis : sommets d'une boîte subdivisée repoussés sur une sphère de rayon r autour du noyau */
function boiteArrondie(w, h, d, r, seg = 6) {
  const g = new BoxGeometry(w, h, d, seg, seg, seg), p = g.getAttribute('position'), v = new Vector3(), n = new Vector3()
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const cx = Math.max(-hx, Math.min(hx, v.x)), cy = Math.max(-hy, Math.min(hy, v.y)), cz = Math.max(-hz, Math.min(hz, v.z))
    n.set(v.x - cx, v.y - cy, v.z - cz).normalize().multiplyScalar(r)
    p.setXYZ(i, cx + n.x, cy + n.y, cz + n.z)
  }
  g.computeVertexNormals()
  return g
}
/* tube dont le tracé se déploie (drawRange par segment) */
function tubeProgressif(pts, r, m, seg = 64, rad = 6) {
  const geo = new TubeGeometry(new CatmullRomCurve3(pts), seg, r, rad, false)
  const o = new Mesh(geo, m), parSeg = rad * 6
  o.deployer = (k) => geo.setDrawRange(0, Math.round(borne01(k) * seg) * parSeg)
  return o
}

/* ---------- TENTE 2 SECONDS EASY (2 places) : dôme à facettes, double toit blanc,
   bas de toit au coloris (bleu canard), porte ouverte sur la chambre sombre, 2 arceaux croisés.
   Animation : les arceaux se tracent (0 → 0,9 s) puis la toile jaillit en ressort (« 2 secondes »). */
function tente(P, D) {
  const RX = 0.78, RY = 0.6, RZ = 0.62, PORTE = 1.15   // demi-axes du dôme, ouverture de porte (rad)
  const M = {
    toile: mat(D.blanc.clone().lerp(D.filet, 0.25), { roughness: 0.7 }),
    chambre: mat(D.nuit2, { roughness: 0.95, side: BackSide }),
    sol: mat(D.nuit, { roughness: 1 }),
    bande: mat(P.ink, { roughness: 0.65, side: DoubleSide }),
    arceau: mat(D.encre2, { roughness: 0.4, metalness: 0.3, flatShading: false }),
    piquet: mat(P.gris, { roughness: 0.35, metalness: 0.6 })
  }
  const g = new Group(), toile = new Group()
  const debut = Math.PI / 2 + PORTE / 2   // porte centrée sur +z (face caméra)
  const dome = new SphereGeometry(1, 14, 6, debut, Math.PI * 2 - PORTE, 0, Math.PI / 2)
  const ext = new Mesh(dome, M.toile), int = new Mesh(dome, M.chambre)
  for (const o of [ext, int]) o.scale.set(RX, RY, RZ)
  int.scale.multiplyScalar(0.985)
  // bas de toit au coloris : couronne basse du même dôme (bande de 0,13 de haut)
  const bande = new Mesh(new SphereGeometry(1.012, 14, 1, debut, Math.PI * 2 - PORTE, Math.PI / 2 - 0.23, 0.23), M.bande)
  bande.scale.set(RX, RY, RZ)
  // auvent : rabat de porte relevé au coloris
  const auvent = new Mesh(new SphereGeometry(1.03, 4, 2, Math.PI / 2 - PORTE / 2, PORTE, 0.32, 0.5), M.bande)
  auvent.scale.set(RX, RY, RZ)
  toile.add(ext, int, bande, auvent)
  // tapis de sol
  const sol = new Mesh(new CylinderGeometry(1, 1, 0.01, 18), M.sol); sol.scale.set(RX * 0.98, 1, RZ * 0.98); sol.position.y = 0.005
  // deux arceaux croisés en diagonale, posés sur la toile
  const arceaux = []
  for (const s of [1, -1]) {
    const dx = Math.SQRT1_2, dz = s * Math.SQRT1_2, r = 1.03 / Math.hypot(dx / RX, dz / RZ), pts = []
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI; pts.push(v3(dx * r * Math.cos(a), RY * 1.03 * Math.sin(a), dz * r * Math.cos(a))) }
    const a = tubeProgressif(pts, 0.011, M.arceau)
    arceaux.push(a); g.add(a)
    for (const k of [1, -1]) {   // piquets aux pieds d'arceau
      const p = new Mesh(new CylinderGeometry(0.008, 0.002, 0.09, 5), M.piquet)
      p.position.set(k * dx * r * 1.06, 0.02, k * dz * r * 1.06); g.add(p)
    }
  }
  g.add(toile, sol)
  function pose(s) {   // s en secondes depuis le montage
    const kA = lisse(borne01(s / 0.9))
    for (const a of arceaux) a.deployer(kA)
    const kT = Math.max(0.02, ressort(s - 0.55, 10, 0.42))
    toile.scale.set(0.82 + 0.18 * kT, kT, 0.82 + 0.18 * kT)
    toile.visible = s > 0.55
  }
  function teindre(c) { M.bande.color.copy(c) }
  const ombre = ombreContact(P, g, 2.1, 1.7, 0)
  return { nom: 'tente-2s-easy', objet: g, ombre, teindre, lacet: 0.5, tangage: 0.3, cadrage: 1.02, tourne: 0.2,
    rendu: { tonal: true, key: 2.6, contreJour: 1 },
    anime: { pas: (s) => { pose(s); return s < 3.2 }, fin: () => pose(10) } }
}

/* ---------- SAC ARPENAZ 100 (20 L) : volume arrondi bicolore (haut clair, bas au coloris),
   poche frontale, zip, poignée, bretelles galbées dos, sangle de poitrine, poche filet latérale. */
function sac(P, D) {
  const M = {
    corps: mat(P.ink, { roughness: 0.85, flatShading: false, vertexColors: true }),
    poche: mat(P.ink, { roughness: 0.8, flatShading: false }),
    bretelle: mat(D.nuit2, { roughness: 0.9, flatShading: false }),
    zip: mat(D.encre, { roughness: 0.5 }), detail: mat(D.brume, { roughness: 0.4, metalness: 0.2 }),
    filet: mat(D.nuitFilet, { roughness: 1, wireframe: true })
  }
  const g = new Group()
  // corps : boîte arrondie, effilée vers le haut ; deux tons par couleur de sommet (le coloris multiplie)
  const geo = boiteArrondie(0.62, 0.95, 0.32, 0.15, 8), pos = geo.getAttribute('position'), cols = []
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), haut = rampe(y, 0.02, 0.1)
    pos.setX(i, pos.getX(i) * (1 - 0.14 * borne01((y + 0.1) / 0.6)))
    pos.setZ(i, pos.getZ(i) * (1 - 0.18 * borne01((y + 0.1) / 0.6)))
    const f = 0.5 + 0.5 * haut; cols.push(f, f, f)
  }
  geo.setAttribute('color', new Float32BufferAttribute(cols, 3)); geo.computeVertexNormals()
  const corps = new Mesh(geo, M.corps); corps.position.y = 0.475
  // poche frontale + zip en arc
  const poche = new Mesh(boiteArrondie(0.46, 0.4, 0.09, 0.07, 5), M.poche); poche.position.set(0, 0.29, 0.16)
  const zipPts = []
  corps.updateMatrixWorld()
  const rayon = new Raycaster()
  const surfaceZ = (x, y) => {   // avant du corps au droit de (x, y) : lancer de rayon depuis l'avant
    rayon.set(v3(x, y, 2), v3(0, 0, -1))
    const [hit] = rayon.intersectObject(corps)
    return (hit ? hit.point.z : 0.15) + 0.008
  }
  for (let i = 0; i <= 20; i++) { const a = Math.PI * (0.1 + 0.8 * i / 20), x = Math.cos(a) * 0.22, y = 0.5 + Math.sin(a) * 0.3; zipPts.push(v3(x, y, surfaceZ(x, y))) }
  const zip = new Mesh(new TubeGeometry(new CatmullRomCurve3(zipPts), 32, 0.009, 5), M.zip)
  const tirette = new Mesh(new BoxGeometry(0.025, 0.05, 0.01), M.detail); tirette.position.copy(zipPts[3]).add(v3(0, -0.03, 0.006)); tirette.rotation.z = 0.5
  // logo : pastille ronde sur la poche
  const logo = new Mesh(new CylinderGeometry(0.03, 0.03, 0.006, 16), M.detail); logo.rotation.x = Math.PI / 2; logo.position.set(0.14, 0.4, 0.207)
  // poignée de portage
  const poignee = new Mesh(new TorusGeometry(0.06, 0.011, 6, 16, Math.PI), M.bretelle); poignee.position.set(0, 0.93, -0.06)
  // bretelles galbées côté dos (−z) : ruban aplati
  for (const s of [-1, 1]) {
    const pts = [v3(s * 0.08, 0.9, -0.12), v3(s * 0.15, 0.82, -0.25), v3(s * 0.2, 0.55, -0.27), v3(s * 0.23, 0.25, -0.22), v3(s * 0.26, 0.08, -0.15)]
    const b = new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 24, 0.03, 6), M.bretelle); b.scale.set(1.25, 1, 0.55); b.position.z = -0.05
    g.add(b)
  }
  const poitrine = new Mesh(new BoxGeometry(0.42, 0.018, 0.01), M.zip); poitrine.position.set(0, 0.6, -0.205)
  // poche filet latérale (+x)
  const filet = new Mesh(new CylinderGeometry(0.1, 0.09, 0.26, 10, 3, true, 0, Math.PI), M.filet); filet.position.set(0.22, 0.2, 0)
  g.add(corps, poche, zip, tirette, logo, poignee, poitrine, filet)
  /* haut du corps = coloris adouci vers la brume Décathlon (gris-vert de la photo),
     bas = même teinte ×0,5 (couleur de sommet) ; poche = ton du bas */
  function teindre(c) {
    M.corps.color.copy(c).lerp(D.brume, 0.5)
    M.poche.color.copy(M.corps.color).multiplyScalar(0.55)
  }
  const ombre = ombreContact(P, g, 1.1, 0.8, 0)
  return { nom: 'sac-arpenaz-100', objet: g, ombre, teindre, lacet: 0.55, tangage: 0.12, cadrage: 0.95, tourne: 0.22,
    rendu: { tonal: true, key: 2.8, contreJour: 1.1 }, anime: { pas: () => true, fin: () => {} } }
}

/* ---------- BALLON TRAINING BALL : sphère géodésique à facettes découpée selon le
   panneau classique (icosaèdre tronqué : 12 pentagones encre, 20 hexagones au coloris,
   coutures en creux). Le rayon d'un point vise la face qui maximise n·p / d (plans exacts).
   Animation : roule sur son axe horizontal en continu. */
function ballon(P, D) {
  const f = (1 + Math.sqrt(5)) / 2
  const ico = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]].map(([x, y, z]) => v3(x, y, z).normalize())
  const pent = ico, hex = []
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
    const a = ico[i], b = ico[j], c = ico[k]
    if (a.dot(b) > 0.4 && a.dot(c) > 0.4 && b.dot(c) > 0.4) hex.push(new Vector3().add(a).add(b).add(c).normalize())
  }
  const faces = pent.map((n) => ({ n, d: 0.9395, p: true })).concat(hex.map((n) => ({ n, d: 0.9149, p: false })))
  const classe = (p) => {   // [indice face, marge à la 2e] — marge faible = couture
    let b = -1, s1 = -Infinity, s2 = -Infinity
    for (let i = 0; i < faces.length; i++) { const s = p.dot(faces[i].n) / faces[i].d; if (s > s1) { s2 = s1; s1 = s; b = i } else if (s > s2) s2 = s }
    return [b, s1 - s2]
  }
  const src = new IcosahedronGeometry(1, 4), pos = src.getAttribute('position'), n = pos.count
  const geo = new BufferGeometry(), out = new Float32Array(n * 3)
  const v = new Vector3(), cen = new Vector3()
  const groupes = [[], [], []]   // hexagones, pentagones, coutures
  for (let t = 0; t < n; t += 3) {
    cen.set(0, 0, 0)
    for (let k = 0; k < 3; k++) cen.add(v.fromBufferAttribute(pos, t + k))
    cen.normalize()
    const [fi, marge] = classe(cen)
    groupes[marge < 0.012 ? 2 : faces[fi].p ? 1 : 0].push(t)
  }
  // réordonne les triangles par groupe ; sommets : creusés près des coutures
  let o = 0
  groupes.forEach((liste, gi) => {
    geo.addGroup(o / 3, liste.length * 3, gi)
    for (const t of liste) for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(pos, t + k).normalize()
      const [, marge] = classe(v), r = 1 - 0.022 * (1 - borne01(marge / 0.02))
      out[o++] = v.x * r; out[o++] = v.y * r; out[o++] = v.z * r
    }
  })
  geo.setAttribute('position', new Float32BufferAttribute(out, 3)); geo.computeVertexNormals()
  const M = { hex: mat(P.paper, { roughness: 0.42 }), pent: mat(D.encre, { roughness: 0.5 }), couture: mat(D.encre2, { roughness: 0.9 }) }
  const balle = new Mesh(geo, [M.hex, M.pent, M.couture]); balle.scale.setScalar(0.5)
  const roule = new Group(); roule.add(balle); roule.position.y = 0.5
  roule.rotation.set(0.35, 0.2, 0)
  const g = new Group(); g.add(roule)
  function teindre(c) { M.hex.color.copy(c) }
  const ombre = ombreContact(P, g, 1.25, 1.25, 0)
  return { nom: 'ballon-training', objet: g, ombre, teindre, lacet: 0.3, tangage: 0.18, cadrage: 1.05, tourne: 0.12,
    rendu: { tonal: true, key: 2.7, contreJour: 1.2 },
    anime: { pas: (s, dt) => { balle.rotation.x += dt * 0.9; return true }, fin: () => { balle.rotation.x = 0 } } }
}

/* ---------- MONTRE GPS RACE 500 : boîtier cylindrique au coloris, lunette métal, verre nuit,
   2 poussoirs, bracelet bouclé derrière le boîtier (posé debout comme en vitrine).
   Écran : un parcours de course se trace (ruban Tokyo Night) avec un point de tête,
   jauge de distance qui se remplit, puis le tracé recommence. */
function montre(P, D) {
  const M = {
    boitier: mat(P.ink, { roughness: 0.45, metalness: 0.2 }),
    lunette: mat(P.gris, { roughness: 0.3, metalness: 0.7, flatShading: false }),
    verre: new MeshStandardMaterial({ color: D.nuit, roughness: 0.15, metalness: 0.1 }),
    bracelet: mat(P.ink, { roughness: 0.9, flatShading: false }),
    trace: new MeshBasicMaterial({ color: P.accent }), tete: new MeshBasicMaterial({ color: D.jaune }),
    jauge: new MeshBasicMaterial({ color: D.vert }), repere: new MeshBasicMaterial({ color: D.nuitFilet })
  }
  const g = new Group(), R = 0.34
  // bracelet : ruban refermé en boucle ovale (plan y-z, plus haute que profonde), fermoir au dos
  const RB = 0.42, RZ = 0.3, OUV = 0.22, L = RB * (Math.PI * 2 - OUV), bg = new BoxGeometry(0.26, L, 0.035, 1, 56, 1), bp = bg.getAttribute('position')
  for (let i = 0; i < bp.count; i++) {
    const s = bp.getY(i), e = bp.getZ(i), a = (s / L) * (Math.PI * 2 - OUV)
    bp.setXYZ(i, bp.getX(i) * (1 - 0.1 * Math.abs(s) / L), (RB - e) * Math.sin(a), (RZ - e) * Math.cos(a) - RZ)
  }
  bg.computeVertexNormals()
  const bracelet = new Mesh(bg, M.bracelet)
  const fermoir = new Mesh(new BoxGeometry(0.28, 0.06, 0.05), M.lunette); fermoir.position.set(0, 0, -2 * RZ - 0.01)
  g.add(fermoir)
  // boîtier (axe z, face +z) + lunette + verre
  const boitier = new Mesh(new CylinderGeometry(R, R * 0.96, 0.12, 40), M.boitier); boitier.rotation.x = Math.PI / 2; boitier.position.z = 0.06
  const lunette = new Mesh(new TorusGeometry(R * 0.96, 0.025, 8, 48), M.lunette); lunette.position.z = 0.12
  const verre = new Mesh(new CylinderGeometry(R * 0.9, R * 0.9, 0.012, 40), M.verre); verre.rotation.x = Math.PI / 2; verre.position.z = 0.122
  g.add(bracelet, boitier, lunette, verre)
  for (const [a, l] of [[0.5, 0.05], [-0.5, 0.05]]) {   // poussoirs côté droit
    const b = new Mesh(new CylinderGeometry(0.022, 0.022, l, 10), M.lunette)
    b.position.set(Math.cos(a) * (R + 0.02), Math.sin(a) * (R + 0.02), 0.06); b.rotation.z = a + Math.PI / 2; g.add(b)
  }
  // repères de minutes sur le pourtour de l'écran
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, t = new Mesh(new BoxGeometry(0.008, i % 3 ? 0.02 : 0.035, 0.002), M.repere)
    t.position.set(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8, 0.13); t.rotation.z = a + Math.PI / 2; g.add(t)
  }
  // parcours : boucle irrégulière (déterministe) en ruban plat, tracé par drawRange
  const N = 90, route = []
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, r = 0.17 + 0.035 * Math.sin(3 * a + 0.6) + 0.02 * Math.cos(5 * a)
    route.push([Math.cos(a) * r * 1.05 - 0.01, Math.sin(a) * r * 0.85 + 0.015])
  }
  const rub = [], idx = [], W = 0.009
  route.forEach(([x, y], i) => {
    const [x2, y2] = route[Math.min(N, i + 1)], [x0, y0] = route[Math.max(0, i - 1)]
    const tx = x2 - x0, ty = y2 - y0, l = Math.hypot(tx, ty) || 1, nx = -ty / l * W, ny = tx / l * W
    rub.push(x + nx, y + ny, 0.131, x - nx, y - ny, 0.131)
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) }
  })
  const rg = new BufferGeometry(); rg.setAttribute('position', new Float32BufferAttribute(rub, 3)); rg.setIndex(idx)
  const trace = new Mesh(rg, M.trace)
  const tete = new Mesh(new CylinderGeometry(0.016, 0.016, 0.004, 16), M.tete); tete.rotation.x = Math.PI / 2
  // jauge de distance : arc qui se remplit sur le haut de l'écran
  const jauge = new Mesh(new TorusGeometry(R * 0.72, 0.006, 4, 48, 1), M.jauge); jauge.position.z = 0.131
  g.add(trace, tete, jauge)
  const CYCLE = 6.5, TRACE = 4.2
  let dernierI = -1
  function pose(s) {
    const k = lisse(borne01((s % CYCLE) / TRACE)), i = Math.round(k * N)
    if (i === dernierI) return
    dernierI = i
    rg.setDrawRange(0, i * 6)
    const [x, y] = route[i]; tete.position.set(x, y, 0.133)
    jauge.geometry.dispose(); jauge.geometry = new TorusGeometry(R * 0.72, 0.006, 4, 48, Math.max(0.001, k * 1.6))
    jauge.rotation.z = Math.PI / 2 - k * 0.8
  }
  function teindre(c) { M.boitier.color.copy(c); M.bracelet.color.copy(c).offsetHSL(0, 0, 0.04) }
  const ombre = ombreContact(P, g, 0.9, 1.25, 0); ombre.position.z = -RZ + 0.06   // sous la boucle, pas sous le boîtier
  return { nom: 'montre-race-500', objet: g, ombre, teindre, lacet: -0.32, tangage: 0.06, cadrage: 0.96, tourne: 0.16,
    rendu: { tonal: true, key: 2.6, contreJour: 1.3 },
    anime: { pas: (s) => { pose(s); return true }, fin: () => pose(TRACE) } }
}

/* un modèle DISTINCT par produit (jamais deux fiches sur le même gabarit) */
const MODELES = {
  chaussettes: (P) => chaussette(P, RS100), rs500: (P) => chaussette(P, RS500),
  velo: (P) => velo(P, APEX), grlvl: (P) => velo(P, DISCOVER), roller,
  tente, sac, ballon, montre
}
export const MODELES_IDS = Object.keys(MODELES)

/* ---------- vue ---------- */
export function monterVue(cadre, id, { reduit = false, teinte = null, surPret = () => {}, surEchec = () => {} } = {}) {
  if (!MODELES[id]) return null
  if (actif) actif.detruire()
  if (!renderer) {
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch { renderer = null; return null }
    renderer.outputColorSpace = SRGBColorSpace
    renderer.setClearColor(0x000000, 0)
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      const v = actif; renderer = null
      if (v) { v.detruire(); v.echec() }
    })
  }
  /* version allégée mobile (écran étroit OU pointeur grossier) : densité de pixels
     plafonnée à 1,5 (au lieu de 2). Aucune shadow map nulle part : l'ombre est un
     quad texturé (ombre de contact) — l'allègement porte donc sur la résolution. */
  const leger = matchMedia('(max-width: 600px), (pointer: coarse)').matches
  let ratio = Math.min(devicePixelRatio || 1, leger ? 1.5 : 2)
  renderer.setPixelRatio(ratio)
  const P = palette()
  const scene = new Scene()
  const camera = new PerspectiveCamera(28, 1, 0.05, 20)
  const { nom, objet, ombre, teindre: teindreModele, lacet: lacet0, tangage: tangage0, cadrage, rendu = {}, anime = null, tourne = 0 } = MODELES[id](P, paletteDec(cadre))
  // sondes de test (non stylées) : gabarit monté + empreinte géométrique (maillages:sommets)
  let nMaillages = 0, nSommets = 0
  objet.traverse((x) => { if (x.geometry) { nMaillages++; nSommets += x.geometry.getAttribute('position').count } })
  cadre.dataset.modele = nom
  cadre.dataset.empreinte = `${nMaillages}:${nSommets}`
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

  // modèle vivant : cadrage calculé sur l'état FINAL (tente déployée), puis retour au début
  if (anime) anime.fin()
  // centrer l'objet sur l'origine (pivot = centre de la boîte englobante)
  const boite = new Box3().setFromObject(objet)
  const centre = boite.getCenter(new Vector3())
  objet.position.sub(centre)
  const pivot = new Group(); pivot.add(objet); scene.add(pivot)
  if (ombre) { ombre.position.sub(centre); pivot.add(ombre) }   // hors boîte : n'influe pas sur le cadrage
  const rayonObj = boite.getBoundingSphere(new Sphere()).radius
  if (anime && !reduit) anime.pas(0, 0)

  const canvas = renderer.domElement
  canvas.className = 'vue3d-canvas'
  canvas.style.opacity = '0'
  cadre.appendChild(canvas)

  // état : valeurs affichées + cibles ; vitesse de lacet (inertie)
  let lacet = lacet0 - (reduit ? 0 : 0.45), tangage = tangage0, zoom = 1
  let cLacet = lacet, cTangage = tangage0, cZoom = 1
  let vLacet = 0
  let derive = reduit || tourne ? 0 : 0.5   // dérive d'invitation : 0,5 rad sur ≤ 4 s, stoppée au 1er contact (modèles vivants : rotation lente à la place)
  /* modèles vivants : animation propre (anime.pas) + rotation lente automatique.
     `elan` (0–1) module la rotation : coupé net à la saisie (interruptible),
     repris en ressort critique 2,5 s après le dernier geste. reduced-motion :
     ni l'un ni l'autre (pose finale, meilleur angle). */
  let vif = !!anime && !reduit, elan = 1, dernierGeste = -1e9, s0 = 0
  /* garde de performance (images continues seulement) : mesure sur 2 s après
     0,6 s de chauffe. < 50 i/s → palier 1 : densité 1 ; toujours < 50 → palier 2 :
     repli STATIQUE (pose finale, plus d'animation ni de rotation auto ; le drag
     reste). Choisi plutôt que la photo : le modèle reste manipulable, et la
     bascule Photo/3D existe déjà pour qui préfère la 2D. État sondé : data-perf / data-fps. */
  const FPS_MIN = 50
  let mesure = { debut: 0, images: 0 }
  if (anime) cadre.dataset.perf = reduit ? 'statique-reduit' : leger ? 'allege' : 'plein'
  function garde(t) {
    if (!mesure.debut) { mesure = { debut: t + 600, images: 0 }; return }
    if (t < mesure.debut) return
    mesure.images++
    const ecoule = t - mesure.debut
    if (ecoule < 2000) return
    const fps = Math.round((mesure.images / ecoule) * 1000)
    cadre.dataset.fps = String(fps)
    mesure = { debut: 0, images: 0 }
    if (fps >= FPS_MIN) { garde.ok = true; return }
    if (ratio > 1) { ratio = 1; renderer.setPixelRatio(1); taille(); cadre.dataset.perf = 'densite-1' }
    else { vif = false; anime.fin(); cadre.dataset.perf = 'statique-fps' }
  }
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
  const enMouvement = () => vif || glisse || (tAff && !tAff.equals(tCible)) || Math.abs(vLacet) > 1e-4 || Math.abs(cLacet - lacet) > 1e-4 ||
    Math.abs(cTangage - tangage) > 1e-4 || Math.abs(cZoom - zoom) > 1e-4 || derive > 0
  function pas(t) {
    raf = 0
    if (detruit) return
    const dt = Math.min(0.05, dernier ? (t - dernier) / 1000 : 1 / 60)
    dernier = t
    if (vif) {
      if (!s0) s0 = t
      anime.pas((t - s0) / 1000, dt)
      // rotation lente : coupée pendant la saisie / l'inertie, reprise douce après 2,5 s d'inactivité
      const cible = !glisse && !vLacet && t - dernierGeste > 2500 ? 1 : 0
      elan = cible ? elan + (1 - elan) * (1 - Math.exp(-dt * 1.6)) : 0
      const d = tourne * elan * dt; cLacet += d; lacet += d
      if (!garde.ok) garde(t)
    }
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
  const arreterDerive = () => { dernierGeste = performance.now(); elan = 0; if (derive) { derive = 0; cLacet = lacet } }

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
    dernierGeste = performance.now()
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
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; mesure = { debut: 0, images: 0 }; dernier = 0; if (visible) planifier() })
  io.observe(cadre)
  const ro = new ResizeObserver(() => { taille(); if (!detruit && visible) dessiner() })
  ro.observe(cadre)
  const surVis = () => { mesure = { debut: 0, images: 0 }; if (!document.hidden) { dernier = 0; planifier() } }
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
      scene.traverse((o) => {   // matériau seul ou tableau (ballon : hexagones / pentagones / coutures)
        o.geometry?.dispose()
        for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose() }
      })
      canvas.remove()
      if (actif === vue) actif = null
    }
  }
  actif = vue
  return vue
}
