/* ============================================================
   FOND ANIMÉ — brume qui dérive, UN mécanisme pour tout le site.
   ------------------------------------------------------------
   Héritier de la brume N&B de la section 2 (bruit de valeur fBm,
   tuilable), en version « ambiance » :
   • une TEXTURE de brume 256×256 tuilable en x ET en y, calculée
     UNE fois par ton (papier / sombre) puis réutilisée partout ;
   • chaque fond = 1 canvas où l'on peint 3 NAPPES de cette texture
     (2 voiles + 1 ombre) à des échelles et vitesses différentes →
     parallaxe de profondeur ; la nappe proche « respire » (opacité) ;
     détail des choix de performance plus bas (creerFond) ;
   • réaction au défilement : la brume monte moins vite que la page
     (parallaxe 0,25) et le « vent » forcit avec la vitesse de défilement ;
   • UNE seule boucle pour tous les fonds de la page (rAF maison, ou
     le ticker GSAP de la vitrine si on le fournit → zéro double boucle) ;
   • pause hors écran (IntersectionObserver) et onglet masqué ;
   • prefers-reduced-motion → une seule image, fond statique ;
   • FPS adaptatif : cadence mesurée sur la boucle partagée ; si elle
     reste < 40 i/s (2 fenêtres de 2 s) → repli léger (20 Hz, 2 nappes),
     mémorisé pour la session (les pages suivantes partent en repli).
   Couleurs : lues dans variables.css (jamais de teinte écrite ici).
   Usage HTML : <header data-fond="papier"> ou data-fond="sombre".
   COUCHES (variantes par famille de salles, même canvas, même boucle) :
     data-fond-couche="points"    → salles numériques : points qui dérivent
                                    lentement, liens ténus entre voisins ;
     data-fond-couche="etoiles"   → salles vivant / espace : voile stellaire,
                                    scintillement lent, parallaxe profonde ;
     data-fond-couche="mouchetis" → boutique : mouchetis papier qui glisse.
   Peintes AVANT les fondus (la couche s'efface en bas comme la brume),
   à 30 Hz comme elle, ≤ 56 éléments (÷ 2 sur mobile et en repli).
   prefers-reduced-transparency → couche omise (brume seule).
   ============================================================ */
import '../styles/fond-anime.css'

const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const mobile = window.matchMedia('(pointer: coarse)').matches || innerWidth < 720
const sansTransparence = window.matchMedia('(prefers-reduced-transparency: reduce)').matches

/* Recettes par ton : couleur de la nappe (variable CSS), opacité max
   de chaque nappe. Volontairement bas (restraint) : le fond porte
   l'ambiance, il ne doit jamais tirer l'œil hors du contenu.
   Calibrées au PIRE CAS (texture à 100 % sur toutes les nappes + grain) :
   papier → --ink-soft ≥ 4,76:1 ; sombre → --muted ≥ 4,73:1 (WCAG AA). */
const TONS = {
  papier: { voile: '--paper-line', ombre: '--ink-soft', a1: 0.4, a2: 0.55, ombreA: 0.035, grain: 9 },
  sombre: { voile: '--border', ombre: '--accent2', a1: 0.25, a2: 0.32, ombreA: 0.02, grain: 6 }
}
/* Fondu du bas : la brume (et le voile du grain) s'efface de FONDU_DEBUT
   à 100 % de la hauteur selon une courbe « smoothstep » (pente nulle aux
   deux bouts). Un fondu LINÉAIRE casse la pente au bord bas : l'œil y lit
   une arête (bande de Mach) → c'était la « couture » du bas des en-têtes. */
const FONDU_DEBUT = 0.5
const FONDU_PAS = 10

/* ---------- outils ---------- */
function lireRgb(nom) {
  const brut = getComputedStyle(document.documentElement).getPropertyValue(nom).trim()
  const m = /^#([0-9a-f]{6})$/i.exec(brut)
  if (!m) return [128, 128, 128]
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const lisse = (t) => t * t * (3 - 2 * t)
/* arrêts du fondu bas : [position 0..1 dans la hauteur, opacité 0..1] */
const ARRETS_FONDU = Array.from({ length: FONDU_PAS + 1 }, (_, k) => [FONDU_DEBUT + (1 - FONDU_DEBUT) * (k / FONDU_PAS), lisse(k / FONDU_PAS)])
const borner = (x, a, b) => Math.min(b, Math.max(a, x))
const mod = (a, n) => ((a % n) + n) % n

/* ---------- texture de brume tuilable (fBm de bruit de valeur) ----------
   Même principe que textureBrume() de la section 2, mais tuilable
   dans les DEUX axes (indices de grille pris modulo la période de
   chaque octave) : la texture se raccorde à elle-même → on peut la
   faire dériver à l'infini dans n'importe quelle direction. */
function texture(rgb, graine) {
  const T = 256
  const toile = document.createElement('canvas')
  toile.width = toile.height = T
  const c = toile.getContext('2d')
  const noeud = (ix, iy) => {
    let h = (ix * 374761393 + iy * 668265263 + graine) | 0
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  const bruit = (x, y, per) => {
    const ix = Math.floor(x), iy = Math.floor(y)
    const fx = lisse(x - ix), fy = lisse(y - iy)
    const x0 = mod(ix, per), x1 = mod(ix + 1, per), y0 = mod(iy, per), y1 = mod(iy + 1, per)
    const haut = noeud(x0, y0) + (noeud(x1, y0) - noeud(x0, y0)) * fx
    const bas = noeud(x0, y1) + (noeud(x1, y1) - noeud(x0, y1)) * fx
    return haut + (bas - haut) * fy
  }
  const N = 4 // nœuds par période à l'octave 1 → grandes volutes
  const img = c.createImageData(T, T)
  const px = img.data
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      let s = 0, amp = 0.5, tot = 0
      for (let o = 0; o < 4; o++) {
        const f = 1 << o
        s += amp * bruit((x / T) * N * f + 7 * o, (y / T) * N * f + 3 * o, N * f)
        tot += amp
        amp *= 0.5
      }
      // contraste : on creuse des trous → nappes séparées, pas un voile uniforme
      // (pente adoucie : bords de volutes plus fondus, moins de « taches »)
      const n = lisse(borner((s / tot - 0.3) / 0.62, 0, 1))
      const i = (y * T + x) * 4
      px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2]; px[i + 3] = Math.round(255 * n)
    }
  }
  c.putImageData(img, 0, 0)
  return toile
}

const cacheTextures = new Map()
function texturesPour(ton) {
  if (!cacheTextures.has(ton)) {
    const r = TONS[ton]
    cacheTextures.set(ton, { voile: texture(lireRgb(r.voile), 9137), ombre: texture(lireRgb(r.ombre), 4211) })
  }
  return cacheTextures.get(ton)
}

/* ---------- grain : statique, généré une fois par ton ----------
   Un grain qui bouge distrait ; un grain fixe donne la matière papier.
   Il est posé en ARRIÈRE-PLAN CSS du canvas lui-même (même calque,
   sous la brume) : pas de calque ni de mix-blend-mode en plus — ces
   deux-là divisaient la cadence par 3 en composition logicielle. */
/* Grain FIN : 1 point = 1 pixel PHYSIQUE (tuile générée à la densité de
   l'écran, affichée à 96 px CSS). Une tuile 96 px agrandie ×2/×3 sur
   mobile donnait des grumeaux flous (« écran sale »). Distribution
   centrée (somme de 2 tirages) : moins de points saillants isolés. */
const grains = {}
function grainPour(ton, intensite) {
  const dpr = Math.min(3, Math.max(1, Math.round(window.devicePixelRatio || 1)))
  const amp = Math.max(3, Math.round(TONS[ton].grain * Math.max(0.6, intensite)))  // alpha max /255
  const cle = `${ton}:${amp}:${dpr}`
  if (grains[cle]) return grains[cle]
  const T = 96 * dpr
  const g = document.createElement('canvas')
  g.width = g.height = T
  const c = g.getContext('2d')
  const img = c.createImageData(T, T)
  const [r, v, b] = lireRgb(ton === 'sombre' ? '--text' : '--ink')
  let a = 0x2f6b1d
  const tirer = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return (a >>> 24) / 255 }
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = r; img.data[i + 1] = v; img.data[i + 2] = b
    img.data[i + 3] = Math.round(((tirer() + tirer()) / 2) * amp)
  }
  c.putImageData(img, 0, 0)
  return (grains[cle] = `url(${g.toDataURL()})`)
}

/* ---------- couches (variantes par famille de salles) ----------
   Une couche = un petit lot d'éléments en coordonnées CSS (px), peints
   dans le canvas de la brume (échelle RES) → aucun calque de plus.
   Couleurs : variables CSS uniquement (encre douce, violet, or sur
   papier ; texte / cyan / violet sur sombre), en rgba très bas.
   Calibrage (restraint) : opacité max 0,22 sur des points de 1 à 2,4 px
   → l'œil perçoit une texture vivante, jamais un motif à suivre. */
const COUCHES = {
  points: { n: 44, teintes: { papier: ['--ink-soft', '--accent2'], sombre: ['--muted', '--accent'] }, a: [0.12, 0.22], r: [1, 1.9], v: 7, par: 0.35, liens: 92 },
  etoiles: { n: 56, teintes: { papier: ['--ink-soft', '--accent2', '--warn'], sombre: ['--text', '--accent2', '--accent'] }, a: [0.08, 0.24], r: [0.7, 1.6], v: 2.2, par: 0.55, scintille: true },
  mouchetis: { n: 50, teintes: { papier: ['--ink-soft', '--paper-line', '--warn', '--accent2'], sombre: ['--muted', '--border', '--warn'] }, a: [0.07, 0.16], r: [0.8, 2.4], v: 3, par: 0.18, eclat: true }
}
/* pseudo-aléatoire déterministe (même ciel à chaque visite) */
function graineur(g) {
  let a = g >>> 0
  return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296 }
}
function creerCouche(nom, ton) {
  const r = COUCHES[nom]
  if (!r || sansTransparence) return null
  const alea = graineur(nom.length * 7919 + (ton === 'sombre' ? 31 : 17))
  const rgb = (r.teintes[ton] || r.teintes.papier).map(lireRgb)
  const n = Math.round(r.n * (mobile ? 0.5 : 1))
  const els = Array.from({ length: n }, (_, i) => {
    const ang = alea() * Math.PI * 2
    const vit = r.v * (0.45 + alea() * 0.55)
    // teinte : la première domine (≈ 70 %), les autres ponctuent
    const k = alea() < 0.7 ? 0 : 1 + Math.floor(alea() * (rgb.length - 1))
    const [cr, cg, cb] = rgb[Math.min(k, rgb.length - 1)]
    return {
      u: alea(), w: alea(),                          // position normalisée 0..1 (indépendante de la taille)
      vx: Math.cos(ang) * vit, vy: Math.sin(ang) * vit * 0.5,
      ray: r.r[0] + alea() * (r.r[1] - r.r[0]),
      a: r.a[0] + alea() * (r.a[1] - r.a[0]),
      prof: 0.4 + alea() * 0.6,                      // profondeur : parallaxe et vitesse
      ph: alea() * Math.PI * 2, f: 0.25 + alea() * 0.5,  // scintillement : périodes 12 à 25 s
      rgb: `${cr}, ${cg}, ${cb}`, eclat: r.eclat && alea() < 0.35, angle: alea() * Math.PI,
      style: '',                                     // couleur figée (hors scintillement) : calculée une fois
      repli: i % 2 === 1                             // un sur deux retiré en repli
    }
  })
  const [lr, lg, lb] = rgb[0]
  for (const e of els) { e.style = `rgba(${e.rgb}, ${e.a.toFixed(3)})`; e.cos = Math.cos(e.angle); e.sin = Math.sin(e.angle) }
  return {
    nom, r, els,
    avancer(dt, accel) {
      for (const e of els) { e.u += (e.vx * e.prof * dt * accel) / 1400; e.w += (e.vy * e.prof * dt * accel) / 900 }
    },
    peindre(c, W, H, t, haut, res, repliActif) {
      const Wc = W / res, Hc = H / res                // dimensions en px CSS
      c.setTransform(res, 0, 0, res, 0, 0)
      const pos = []
      c.globalAlpha = 1
      for (const e of els) {
        if (repliActif && e.repli) continue
        const x = mod(e.u, 1) * (Wc + 40) - 20
        const y = mod(e.w - (haut * r.par * e.prof) / Math.max(1, Hc), 1) * (Hc + 40) - 20
        c.fillStyle = r.scintille ? `rgba(${e.rgb}, ${(e.a * (0.55 + 0.45 * Math.sin(t * e.f + e.ph))).toFixed(3)})` : e.style
        if (e.eclat) {                                // mouchetis : petit éclat oblong (fibre de papier), transformée directe
          c.setTransform(res * e.cos, res * e.sin, -res * e.sin, res * e.cos, x * res, y * res)
          c.fillRect(-e.ray * 1.6, -e.ray * 0.35, e.ray * 3.2, e.ray * 0.7)
          c.setTransform(res, 0, 0, res, 0, 0)
        } else {
          c.beginPath(); c.arc(x, y, e.ray, 0, Math.PI * 2); c.fill()
        }
        if (r.liens) pos.push(x, y, e.prof)
      }
      if (r.liens && pos.length) {                    // liens ténus entre voisins proches (O(n²), n ≤ 44)
        c.lineWidth = 0.8
        const L = r.liens, L2 = L * L
        for (let i = 0; i < pos.length; i += 3) {
          for (let j = i + 3; j < pos.length; j += 3) {
            const dx = pos[i] - pos[j], dy = pos[i + 1] - pos[j + 1], d2 = dx * dx + dy * dy
            if (d2 > L2) continue
            c.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${(0.07 * (1 - d2 / L2)).toFixed(3)})`
            c.beginPath(); c.moveTo(pos[i], pos[i + 1]); c.lineTo(pos[j], pos[j + 1]); c.stroke()
          }
        }
      }
    }
  }
}

/* ---------- FPS adaptatif ----------
   On compte les images de la boucle partagée (rAF ou ticker GSAP) par
   fenêtres de 2 s, après 1 s d'échauffement à chaque (re)démarrage
   (chargement, polices, init 3D faussent le début). Un accroc isolé
   (> 250 ms : GC, onglet repris) ouvre une nouvelle fenêtre au lieu
   de compter. 2 fenêtres consécutives < 40 i/s → repli, sans retour
   (pas d'oscillation plein ↔ repli). La nappe retirée est l'« ombre »
   (opacité ≤ 3,5 %) : le changement est imperceptible à l'œil.
   Forçage manuel (tests) : ?fond=repli | ?fond=plein. */
const FPS_SEUIL = 40, FENETRE_MS = 2000, FENETRES_BASSES = 2, ECHAUFFEMENT_MS = 1000, ACCROC_MS = 250
const CLE_REPLI = 'aube-fond-repli'
const forcage = new URLSearchParams(location.search).get('fond')
let repli = forcage === 'repli' || (forcage !== 'plein' && (() => { try { return sessionStorage.getItem(CLE_REPLI) === '1' } catch { return false } })())
const mesure = { debut: 0, n: 0, basses: 0, chauffe: 0, fps: 0 }

function basculerRepli(fps) {
  if (repli) return
  repli = true
  try { sessionStorage.setItem(CLE_REPLI, '1') } catch { /* navigation privée : repli pour cette page seulement */ }
  console.info(`[aube] fond animé : ${fps.toFixed(1)} i/s soutenu < ${FPS_SEUIL} → repli 20 Hz, 2 nappes`)
  fonds.forEach((f) => f.qualite())
}

function compterImage(maintenant, ecart) {
  if (repli || forcage === 'plein') return
  if (ecart <= 0 || ecart > ACCROC_MS) { mesure.debut = maintenant; mesure.n = 0; return }
  if (mesure.chauffe < ECHAUFFEMENT_MS) { mesure.chauffe += ecart; mesure.debut = maintenant; mesure.n = 0; return }
  mesure.n++
  const duree = maintenant - mesure.debut
  if (duree < FENETRE_MS) return
  mesure.fps = (mesure.n * 1000) / duree
  mesure.basses = mesure.fps < FPS_SEUIL ? mesure.basses + 1 : 0
  mesure.debut = maintenant; mesure.n = 0
  if (mesure.basses >= FENETRES_BASSES) basculerRepli(mesure.fps)
}

/* ---------- boucle unique ---------- */
const actifs = new Set()
let ticker = null      // ticker GSAP éventuel (vitrine)
let rafId = 0, dernier = 0
let scrollPrec = window.scrollY, vent = 0

function frame(maintenant) {
  const ecart = dernier ? maintenant - dernier : 0
  compterImage(maintenant, ecart)
  const dt = Math.min(64, ecart || 16.7) / 1000
  dernier = maintenant
  // vent : vitesse de défilement lissée (px/s), bornée
  const sy = window.scrollY
  const v = dt > 0 ? (sy - scrollPrec) / dt : 0
  scrollPrec = sy
  vent += (borner(v, -2400, 2400) - vent) * (1 - Math.pow(0.04, dt))
  actifs.forEach((f) => f.avancer(dt))
}
function rafBoucle(t) { frame(t); rafId = actifs.size ? requestAnimationFrame(rafBoucle) : 0 }
const tickGsap = (temps) => frame(temps * 1000)

function demarrer() {
  if (ticker) { ticker.remove(tickGsap); ticker.add(tickGsap) }
  else if (!rafId) { dernier = 0; rafId = requestAnimationFrame(rafBoucle) }
  mesure.chauffe = 0                  // reprise (retour à l'écran, onglet) : nouvel échauffement
}
function arreterSiVide() {
  if (actifs.size) return
  if (ticker) ticker.remove(tickGsap)
  else if (rafId) { cancelAnimationFrame(rafId); rafId = 0 }
  dernier = 0
}

/* ---------- un fond ----------
   UN canvas à demi-résolution CSS (DPR ignoré : la brume est floue
   par nature → ≤ 2 par construction), agrandi par le CSS.
   Choix mesurés (Chromium headless, rendu logiciel, cf. rapport) :
   • PAS de mask-image ni de mix-blend-mode (un calque de plus à
     composer à chaque frame : cadence ÷ 3) → fondus peints dans le
     canvas, grain en arrière-plan CSS du canvas ;
   • PAS de calques HTML géants translatés (pire encore) ;
   • tuiles PRÉ-AGRANDIES une fois (texture 256 → tuile ×2 à ×5) :
     par frame, chaque nappe n'est qu'un remplissage translaté ;
   • redessin à 30 Hz : la brume dérive de 9 à 16 px/s, soit
     < 0,6 px par image — imperceptible, coût GPU divisé par 2
     (repli FPS adaptatif : 20 Hz et 2 nappes, < 0,9 px par image).
     Coût JS mesuré : 0,1 ms par dessin (p95 0,2 ms). */
function tuile(img, w, h) {
  const t = document.createElement('canvas')
  t.width = w; t.height = h
  const c = t.getContext('2d')
  c.imageSmoothingQuality = 'high'
  c.drawImage(img, 0, 0, w, h)
  return t
}

function creerFond(hote, ton, intensite = 1) {
  const cle = ton in TONS ? ton : 'papier'
  const recette = TONS[cle]
  // intensité (0..1) : 1 = hero d'accueil ; pages modules plus discrètes
  const k = borner(Number(hote.dataset.fondIntensite) || intensite, 0.1, 1)
  const tex = texturesPour(cle)
  const toile = document.createElement('canvas')
  toile.className = 'fond-anime'
  toile.setAttribute('aria-hidden', 'true')
  toile.dataset.etat = reduit ? 'statique' : 'pause'
  toile.style.setProperty('--fond-grain', grainPour(cle, k))
  hote.classList.add('a-fond', `a-fond--${cle}`)
  hote.prepend(toile)
  const c = toile.getContext('2d')
  const [ir, ig, ib] = lireRgb('--ink')                     // alpha seul compte (gomme)
  const gomme = (a) => `rgba(${ir}, ${ig}, ${ib}, ${a})`
  // clairière optionnelle « cx,cy,rx,ry » en % : la brume s'éclaircit derrière le texte
  const clairiere = (hote.dataset.fondClairiere || '').split(',').map(Number)
  let fondus = []

  // échelle (×texture), vitesse x/y (px/s), parallaxe, opacité
  const PLANS = [
    { img: tex.voile, e: mobile ? 2.6 : 4.2, vx: -9, vy: 0, par: 0.15, a: recette.a1 * k },
    { img: tex.voile, e: mobile ? 1.9 : 2.8, vx: 16, vy: 2, par: 0.25, a: recette.a2 * k, respire: true },
    { img: tex.ombre, e: mobile ? 3.2 : 5, vx: 6, vy: 0, par: 0.2, a: recette.ombreA * k }
  ]
  const RES = 0.5    // px canvas par px CSS (brume floue : l'agrandissement CSS fait office de flou)
  const nappes = PLANS.map((p, i) => {
    const tw = Math.round(256 * p.e * RES), th = Math.round(256 * p.e * 0.62 * RES) // aplatie : nappes horizontales
    return { p, tw, th, motif: c.createPattern(tuile(p.img, tw, th), 'repeat'), x: (i * 397) % tw, y: (i * 211) % th }
  })

  let W = 1, H = 1, t = Math.random() * 100, cumul = 1
  function mesurer() {
    W = Math.max(1, Math.round(toile.clientWidth * RES))
    H = Math.max(1, Math.round(toile.clientHeight * RES))
    if (toile.width !== W || toile.height !== H) { toile.width = W; toile.height = H; cumul = 1 }
    /* Fondus peints en « destination-out » (gomme) plutôt qu'en
       mask-image CSS (masque = calque supplémentaire à composer) :
       • bas : la brume s'efface de 50 % à 100 % (courbe ARRETS_FONDU) ;
       • clairière : ellipse éclaircie à 65 % derrière le titre. */
    fondus = []
    const y0 = Math.floor(H * FONDU_DEBUT)
    const bas = c.createLinearGradient(0, y0, 0, H)
    for (const [pos, op] of ARRETS_FONDU) bas.addColorStop((pos - FONDU_DEBUT) / (1 - FONDU_DEBUT), gomme(op))
    fondus.push({ style: bas, m: [1, 0, 0, 1, 0, 0], r: [0, y0, W, H - y0 + 1] })
    if (clairiere.length === 4 && clairiere.every(Number.isFinite)) {
      const [cx, cy, rx, ry] = clairiere
      const sx = (rx / 100) * W, sy = (ry / 100) * H
      const rad = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      rad.addColorStop(0, gomme(0.65)); rad.addColorStop(0.55, gomme(0.4)); rad.addColorStop(1, gomme(0))
      fondus.push({ style: rad, m: [sx, 0, 0, sy, (cx / 100) * W, (cy / 100) * H], r: [-1, -1, 2, 2] })
    }
  }

  const nappesRepli = nappes.slice(0, 2)   // repli : sans l'ombre (la plus discrète)
  const couche = creerCouche(hote.dataset.fondCouche || '', cle)
  if (couche) { hote.classList.add(`a-fond--${couche.nom}`); toile.dataset.couche = couche.nom }

  function dessiner() {
    const haut = Math.min(0, hote.getBoundingClientRect().top)   // ≤ 0 une fois l'hôte dépassé
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalAlpha = 1
    c.clearRect(0, 0, W, H)
    for (const n of repli ? nappesRepli : nappes) {
      const ox = mod(n.x * RES, n.tw)                             // sous-pixel : glissement continu, sans marches
      const oy = mod((n.y - haut * n.p.par) * RES, n.th)          // la brume monte moins vite que la page
      c.globalAlpha = n.p.respire ? n.p.a * (0.8 + 0.2 * Math.sin(t * 0.21)) : n.p.a // respiration ~30 s
      c.fillStyle = n.motif
      c.setTransform(1, 0, 0, 1, ox - n.tw, oy - n.th)
      c.fillRect(0, 0, W + n.tw, H + n.th)
    }
    if (couche) couche.peindre(c, W, H, t, haut, RES, repli)
    c.globalAlpha = 1
    c.globalCompositeOperation = 'destination-out'
    for (const f of fondus) { c.setTransform(...f.m); c.fillStyle = f.style; c.fillRect(...f.r) }
    c.globalCompositeOperation = 'source-over'
  }

  function avancer(dt) {
    t += dt
    const accel = 1 + Math.min(2.5, Math.abs(vent) / 600)        // le vent forcit avec le défilement
    for (const n of nappes) { n.x += n.p.vx * dt * accel; n.y += n.p.vy * dt * accel }
    if (couche) couche.avancer(dt, accel)
    cumul += dt
    if (cumul >= (repli ? 1 / 21 : 1 / 31)) { cumul = 0; dessiner() } // 30 Hz (repli 20 Hz) suffisent à une dérive lente
  }

  const fond = {
    avancer,
    visible: false,
    qualite() { toile.dataset.qualite = repli ? 'repli' : 'plein'; dessiner() },
    actualiser() {
      const actif = fond.visible && !document.hidden && !reduit
      toile.dataset.etat = reduit ? 'statique' : actif ? 'anime' : 'pause'
      if (actif) { actifs.add(fond); demarrer() } else { actifs.delete(fond); arreterSiVide() }
    }
  }

  toile.dataset.qualite = repli ? 'repli' : 'plein'
  mesurer()
  dessiner()                          // 1re image tout de suite (et seule image si reduit)
  requestAnimationFrame(() => toile.classList.add('fond-anime--pret'))  // fondu d'arrivée
  const ro = new ResizeObserver(() => { mesurer(); dessiner() })
  ro.observe(toile)
  const io = new IntersectionObserver(([e]) => { fond.visible = e.isIntersecting; fond.actualiser() }, { rootMargin: '80px 0px' })
  io.observe(hote)
  return fond
}

const fonds = []
document.addEventListener('visibilitychange', () => fonds.forEach((f) => f.actualiser()))

/* Monte un fond sur chaque [data-fond] de la racine (idempotent).
   opts.ticker : ticker GSAP (vitrine) → la brume partage SA boucle.
   opts.intensite : 0..1 (défaut 1) ; data-fond-intensite sur l'hôte prime. */
export function monterFonds(racine = document, opts = {}) {
  if (opts.ticker && !ticker) { if (rafId) { cancelAnimationFrame(rafId); rafId = 0 } ticker = opts.ticker; if (actifs.size) demarrer() }
  const liste = racine.matches?.('[data-fond]') ? [racine] : [...racine.querySelectorAll('[data-fond]')]
  liste.forEach((el) => {
    if (el.dataset.fondMonte) return
    el.dataset.fondMonte = '1'
    try { fonds.push(creerFond(el, el.dataset.fond, opts.intensite ?? 1)) } catch (e) { console.error('[aube] fond animé :', e) }
  })
}
