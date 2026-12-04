/* ============================================================
   MUSÉE — animations du hall (chargé à la demande par musee.js,
   quand le hall approche de l'écran : rien avant le premier rendu).
   ------------------------------------------------------------
   1. L'ANNEAU DU TEMPS (enseigne du hall) — signature 3D :
      un anneau 2006 → 2046 vu en perspective, qui tourne lentement
      autour du nom du musée. Réel (2006 → 2026) à l'encre, futur
      (2026 → 2046) en violet, les 11 pièces posées à leur année.
      • canvas 2D + projection 3D maison (aucune lib, aucun WebGL) ;
      • à l'arrivée l'anneau « s'ouvre » : il part de la tranche (vu
        de côté) et s'incline par un ressort critique (Apple §4) ;
      • interruptible (Apple §3) : on l'attrape au doigt / à la souris,
        il suit 1:1 (point avant = doigt), au lâcher il garde l'élan
        (décroissance exponentielle d = 0,998 / ms, Apple §6) puis
        retrouve sa dérive ; le survol l'incline légèrement (ressort) ;
      • synchronisé à la grande horloge : l'année affichée est marquée ;
      • cadence : 60 Hz en interaction, 30 Hz en dérive (≈ 0,4 px par
        image au premier plan : imperceptible) ; pause hors écran et
        onglet masqué ; prefers-reduced-motion → une image fixe.
   2. LES CARTELS DE LA GALERIE — inclinaison discrète au survol
      (≤ 3°, ressort, une seule carte animée à la fois), pointeur fin
      seulement ; révélation en carton qui se redresse (musee-anim.css).
   3. LES VITRINES DES PIÈCES — en face de chaque cartel (zigzag), une
      scène canvas sur son thème (collision du Higgs, page de Paris,
      trous noirs, ribosome, panneau solaire, miroir de Webb, repliement,
      terminal de la Nuit, batterie démontée, ferry du Détroit, portes du
      musée) ; boucle rAF unique, seulement à l'écran (cf. § 3 plus bas).
   4. LE BANDEAU DE LA PIÈCE AFFICHÉE (PC) — sous la grande horloge, la
      scène de la pièce visée, relayée en fondu à chaque changement de
      pièce, et une règle des années qui suit l'horloge (cf. § 4).
   Couleurs : variables CSS (--ink, --ink-soft, --accent2, --warn,
   --accent, --ok…) lues au montage. Zéro dépendance.
   ============================================================ */
import { CONFIG } from '../config.js'
import '../styles/musee-anim.css'

const reduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function lireRgb(nom) {
  const brut = getComputedStyle(document.documentElement).getPropertyValue(nom).trim()
  const m = /^#([0-9a-f]{6})$/i.exec(brut)
  if (!m) return '128, 128, 128'
  const n = parseInt(m[1], 16)
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
}

/* ressort Apple (réponse en s, amortissement 1 = critique), sous-pas fixes */
function ressort(x, reponse = 0.6, amorti = 1) {
  return {
    x, v: 0, cible: x, reponse, amorti,
    pas(dt) {
      const k = Math.pow((2 * Math.PI) / this.reponse, 2)
      const c = (4 * Math.PI * this.amorti) / this.reponse
      let reste = Math.min(dt, 0.064)
      while (reste > 0) {
        const h = Math.min(reste, 1 / 240)
        this.v += (-k * (this.x - this.cible) - c * this.v) * h
        this.x += this.v * h
        reste -= h
      }
      return Math.abs(this.x - this.cible) < 1e-4 && Math.abs(this.v) < 1e-3
    }
  }
}

/* ============================================================
   1. ANNEAU DU TEMPS
   ============================================================ */
const MIN = 2006, MAX = 2046, AUJ = 2026
const TOUR = MAX - MIN + 1                 // 41 ans sur 360° : 2046 retrouve 2006 (la boucle du récit)
const DERIVE = (Math.PI * 2) / 96          // un tour en 96 s
const INCLINAISON = 0.3                    // élévation du regard (rad) : ellipse aplatie

function initAnneau() {
  const ens = document.querySelector('#mu-hall .mu-enseigne')
  if (!ens || ens.querySelector('.mu-anneau')) return
  const toile = document.createElement('canvas')
  toile.className = 'mu-anneau'
  toile.setAttribute('aria-hidden', 'true')
  ens.classList.add('a-anneau')
  ens.prepend(toile)
  const c = toile.getContext('2d')

  const C = { encre: lireRgb('--ink'), douce: lireRgb('--ink-soft'), futur: lireRgb('--accent2'), nuit: lireRgb('--warn'), retour: lireRgb('--accent') }
  const teinte = { reel: C.encre, nuit: C.nuit, fiction: C.futur, futur: C.futur, retour: C.retour, tout: C.encre }
  const pieces = ((CONFIG.musee && CONFIG.musee.pieces) || []).map((p) => ({ a: Number(p.annee), rgb: teinte[p.nature] || C.encre })).filter((p) => Number.isFinite(p.a))
  const fige = reduit()

  let W = 1, H = 1, dpr = 1, R = 1, cx = 0, cy = 0
  let rot = -Math.PI * 0.5 - ((AUJ - MIN) / TOUR) * Math.PI * 2   // 2026 au premier plan au départ
  let omega = DERIVE
  const elev = ressort(fige ? INCLINAISON : 0.02, 1.4)            // ouverture : de la tranche à l'inclinaison
  const roulis = ressort(0, 0.7)
  let anneeHorloge = AUJ
  let visible = false, raf = 0, dernier = 0, cumul = 1
  let prise = null, survol = false

  function mesurer() {
    const b = toile.getBoundingClientRect()
    dpr = Math.min(2, window.devicePixelRatio || 1)
    W = Math.max(1, b.width); H = Math.max(1, b.height)
    toile.width = Math.round(W * dpr); toile.height = Math.round(H * dpr)
    R = Math.min(W * (W < 600 ? 0.46 : 0.44), 620)
    // centre : le nom du musée (l'anneau tourne autour de lui)
    const nom = ens.querySelector('.mu-enseigne-nom')
    const bn = nom && nom.getBoundingClientRect()
    cx = W / 2; cy = bn && bn.height ? bn.top + bn.height / 2 - b.top : H * 0.5
  }

  /* projection : anneau horizontal, regardé d'en haut sous l'angle e,
     légère perspective (f), roulis = inclinaison latérale (survol) */
  const F = 2.6
  function projeter(theta, e, ro, r = R) {
    const x = Math.cos(theta) * r, z = Math.sin(theta) * r
    const yv = z * Math.sin(e), zv = z * Math.cos(e)          // zv > 0 : devant
    const s = F / (F - zv / R * 0.35)
    const px = x * s, py = yv * s
    return [cx + px * Math.cos(ro) - py * Math.sin(ro), cy + px * Math.sin(ro) + py * Math.cos(ro), zv / r, s]
  }
  const angleDe = (a) => rot + ((a - MIN) / TOUR) * Math.PI * 2
  // profondeur −1 (fond) … 1 (devant) → opacité : le fond s'efface, l'avant reste discret
  const alphaProf = (z, bas, haut) => bas + (haut - bas) * (z * 0.5 + 0.5)

  function dessiner() {
    const e = elev.x, ro = roulis.x
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, W, H)
    // trait de l'anneau : segments courts, opacité selon la profondeur
    const SEG = 164
    c.lineWidth = 1
    let prec = projeter(angleDe(MIN), e, ro)
    for (let i = 1; i <= SEG; i++) {
      const a = MIN + (i / SEG) * (TOUR - 0.6)                 // petite brèche entre 2046 et 2006
      const p = projeter(angleDe(a), e, ro)
      c.strokeStyle = `rgba(${a < AUJ ? C.encre : C.futur}, ${alphaProf((p[2] + prec[2]) / 2, 0.06, 0.3).toFixed(3)})`
      c.beginPath(); c.moveTo(prec[0], prec[1]); c.lineTo(p[0], p[1]); c.stroke()
      prec = p
    }
    // graduations : une par an, décennies plus marquées + millésime
    c.font = `500 ${W < 600 ? 9 : 10}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`
    c.textAlign = 'center'; c.textBaseline = 'middle'
    for (let a = MIN; a <= MAX; a++) {
      const dec = a % 10 === 6
      const p = projeter(angleDe(a), e, ro)
      const q = projeter(angleDe(a), e, ro, R * (dec ? 1.045 : 1.022))
      const rgb = a < AUJ ? C.encre : C.futur
      c.strokeStyle = `rgba(${rgb}, ${alphaProf(p[2], 0.05, dec ? 0.42 : 0.24).toFixed(3)})`
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke()
      if (dec && W >= 600) {                                    // mobile : pas de millésimes (ils heurtaient les dates de l'enseigne)
        const l = projeter(angleDe(a), e, ro, R * 1.1)
        c.fillStyle = `rgba(${C.douce}, ${alphaProf(l[2], 0.0, 0.55).toFixed(3)})`
        c.fillText(String(a), l[0], l[1])
      }
    }
    // pièces de la collection : points à leur année, halo discret devant
    for (const pc of pieces) {
      const p = projeter(angleDe(pc.a), e, ro)
      const al = alphaProf(p[2], 0.12, 0.85)
      const r = (2.2 + 1.2 * (p[2] * 0.5 + 0.5)) * p[3]
      c.fillStyle = `rgba(${pc.rgb}, ${(al * 0.16).toFixed(3)})`
      c.beginPath(); c.arc(p[0], p[1], r * (W < 600 ? 1.9 : 2.6), 0, Math.PI * 2); c.fill()
      c.fillStyle = `rgba(${pc.rgb}, ${al.toFixed(3)})`
      c.beginPath(); c.arc(p[0], p[1], r, 0, Math.PI * 2); c.fill()
    }
    // année de la grande horloge : un anneau fin autour de son point
    const h = projeter(angleDe(anneeHorloge), e, ro)
    c.strokeStyle = `rgba(${anneeHorloge <= AUJ ? C.encre : C.futur}, ${alphaProf(h[2], 0.15, 0.7).toFixed(3)})`
    c.lineWidth = 1.2
    c.beginPath(); c.arc(h[0], h[1], 7.5 * h[3], 0, Math.PI * 2); c.stroke()
  }

  function boucle(t) {
    const dt = dernier ? Math.min(0.064, (t - dernier) / 1000) : 1 / 60
    dernier = t
    if (!prise) {
      // élan : décroissance exponentielle vers la dérive (d = 0,998 par ms)
      omega = DERIVE + (omega - DERIVE) * Math.pow(0.998, dt * 1000)
      rot += omega * dt
    }
    const calmeE = elev.pas(dt), calmeR = roulis.pas(dt)
    const agite = prise || survol || !calmeE || !calmeR || Math.abs(omega - DERIVE) > 0.02
    cumul += dt
    if (agite || cumul >= 1 / 31) { cumul = 0; dessiner() }      // dérive seule : 30 Hz suffisent
    raf = requestAnimationFrame(boucle)
  }
  function actualiser() {
    const actif = visible && !document.hidden && !fige
    toile.dataset.etat = fige ? 'statique' : actif ? 'anime' : 'pause'
    if (actif && !raf) { dernier = 0; raf = requestAnimationFrame(boucle) }
    else if (!actif && raf) { cancelAnimationFrame(raf); raf = 0 }
  }

  /* ---------- prise directe (Apple §2-§3-§6) ---------- */
  if (!fige) {
    const hist = []
    ens.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('a, button, input')) return
      prise = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lie: false, x: e.clientX }
      omega = 0                                        // attrapé : il s'arrête net sous le doigt
      hist.length = 0; hist.push({ t: e.timeStamp, x: e.clientX })
      if (e.pointerType !== 'touch') { ens.setPointerCapture(e.pointerId); prise.lie = true; ens.classList.add('a-anneau--prise') }
    })
    ens.addEventListener('pointermove', (e) => {
      if (!prise || e.pointerId !== prise.id) return
      if (!prise.lie) {
        // tactile : hystérésis 10 px, n'engage que si le geste est horizontal (le défilement vertical reste libre)
        const dx = e.clientX - prise.x0, dy = e.clientY - prise.y0
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
        if (Math.abs(dy) > Math.abs(dx)) { prise = null; omega = DERIVE; return }
        ens.setPointerCapture(e.pointerId); prise.lie = true; ens.classList.add('a-anneau--prise')
      }
      // 1:1 : un déplacement de dx px fait glisser le premier plan de dx px
      rot -= (e.clientX - prise.x) / R
      prise.x = e.clientX
      hist.push({ t: e.timeStamp, x: e.clientX }); if (hist.length > 6) hist.shift()
    })
    const lacher = (e) => {
      if (!prise || e.pointerId !== prise.id) return
      const a = hist[0], b = hist[hist.length - 1]
      const dt = (b.t - a.t) / 1000
      const v = dt > 0.008 && e.timeStamp - b.t < 90 ? (b.x - a.x) / dt : 0   // px/s
      omega = prise.lie ? Math.max(-6, Math.min(6, -v / R)) : DERIVE           // vitesse transmise (rad/s)
      prise = null
      ens.classList.remove('a-anneau--prise')
    }
    ens.addEventListener('pointerup', lacher)
    ens.addEventListener('pointercancel', lacher)
    ens.addEventListener('lostpointercapture', lacher)
    // survol (pointeur fin) : l'anneau s'incline vers le pointeur, ressort critique
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      ens.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return
        const b = ens.getBoundingClientRect()
        const nx = (e.clientX - b.left) / b.width - 0.5, ny = (e.clientY - b.top) / b.height - 0.5
        survol = true
        elev.cible = INCLINAISON + ny * 0.14
        roulis.cible = nx * -0.06
      })
      ens.addEventListener('pointerleave', () => { survol = false; elev.cible = INCLINAISON; roulis.cible = 0 })
    }
  }

  /* ---------- horloge : l'année affichée est marquée sur l'anneau ---------- */
  const poignee = document.getElementById('mu-poignee')
  if (poignee && 'MutationObserver' in window) {
    new MutationObserver(() => {
      const a = Number(poignee.getAttribute('aria-valuenow'))
      if (Number.isFinite(a) && a !== anneeHorloge) { anneeHorloge = a; if (!raf) dessiner() }
    }).observe(poignee, { attributes: true, attributeFilter: ['aria-valuenow'] })
  }

  mesurer()
  dessiner()
  requestAnimationFrame(() => toile.classList.add('mu-anneau--pret'))
  new ResizeObserver(() => { mesurer(); dessiner() }).observe(toile)
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting
    if (visible && !fige) elev.cible = INCLINAISON                // première entrée : l'anneau s'ouvre
    actualiser()
  }, { rootMargin: '60px 0px' }).observe(ens)
  document.addEventListener('visibilitychange', actualiser)
}

/* ============================================================
   2. CARTELS : inclinaison discrète au survol (pointeur fin)
   ============================================================ */
function initInclinaison() {
  if (reduit() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
  const cartes = [...document.querySelectorAll('#mu-pieces .mu-piece-in')]
  if (!cartes.length) return
  const MAXDEG = 3
  const etats = new Map()     // carte → { rx, ry, ty (ressorts) }
  let raf = 0, dernier = 0

  function etat(el) {
    if (!etats.has(el)) etats.set(el, { rx: ressort(0, 0.45), ry: ressort(0, 0.45), ty: ressort(0, 0.45) })
    return etats.get(el)
  }
  function boucle(t) {
    const dt = dernier ? (t - dernier) / 1000 : 1 / 60
    dernier = t
    for (const [el, s] of etats) {
      const fini = s.rx.pas(dt) & s.ry.pas(dt) & s.ty.pas(dt)
      if (fini && s.rx.cible === 0 && s.ry.cible === 0 && s.ty.cible === 0) {
        el.style.transform = ''; el.classList.remove('mu-incline'); etats.delete(el)
        continue
      }
      el.style.transform = `perspective(900px) translateY(${s.ty.x.toFixed(2)}px) rotateX(${s.rx.x.toFixed(3)}deg) rotateY(${s.ry.x.toFixed(3)}deg)`
    }
    raf = etats.size ? requestAnimationFrame(boucle) : 0
    if (!raf) dernier = 0
  }
  const lancer = () => { if (!raf) raf = requestAnimationFrame(boucle) }

  for (const el of cartes) {
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons) return
      const b = el.getBoundingClientRect()
      const nx = (e.clientX - b.left) / b.width - 0.5, ny = (e.clientY - b.top) / b.height - 0.5
      const s = etat(el)
      el.classList.add('mu-incline')
      s.rx.cible = -ny * MAXDEG * 0.8; s.ry.cible = nx * MAXDEG; s.ty.cible = -2
      lancer()
    })
    el.addEventListener('pointerleave', () => {
      const s = etats.get(el)
      if (!s) return
      s.rx.cible = 0; s.ry.cible = 0; s.ty.cible = 0
      lancer()
    })
    // appui : la carte se pose (retour instantané, Apple §1)
    el.addEventListener('pointerdown', () => { const s = etats.get(el); if (s) { s.ty.cible = 0; s.rx.cible *= 0.4; s.ry.cible *= 0.4; lancer() } })
  }
}

/* ============================================================
   3. VITRINES DES PIÈCES (zigzag de la galerie) — une scène par pièce
   ------------------------------------------------------------
   En face de chaque cartel, une vitrine animée sur son thème :
   canvas 2D + projection maison (même famille que l'anneau du temps,
   aucune lib). Moteur commun :
   • une seule boucle rAF, qui ne dessine QUE les vitrines à l'écran
     (IntersectionObserver) ; plus aucune visible / onglet masqué → arrêt ;
   • arrivée : la scène « s'allume » par un ressort critique (Apple §4),
     son horloge interne démarre à la première apparition (le récit de
     la scène commence quand on la regarde) ;
   • la pièce visée par la grande horloge (.mu-piece--active) ou survolée
     s'éveille : ressort vers un tempo et un contraste un peu plus hauts —
     le temps est INTÉGRÉ (t += dt·tempo) : changer de tempo n'a jamais
     de saut, à tout instant réversible (Apple §3) ;
   • pointeur fin : légère parallaxe des plans, ressorts X / Y séparés ;
   • prefers-reduced-motion : chaque scène se pose sur son image clé
     (état final lisible), dessinée une fois — aucune boucle.
   Les phases scriptées utilisent la réponse d'un ressort critique
   (1 − (1 + ωτ)·e^(−ωτ)) : les arrivées ralentissent comme des objets réels.
   Couleurs : variables CSS lues au montage (aucun hex ici).
   ============================================================ */
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
const seg = (u, a, b) => clamp01((u - a) / (b - a))
const lerp = (a, b, k) => a + (b - a) * k
const RESS1 = 1 - 7 * Math.exp(-6)
const ress = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : (1 - (1 + 6 * x) * Math.exp(-6 * x)) / RESS1)   // ≈ --mu-ressort
const doux = (x) => { x = clamp01(x); return x * x * (3 - 2 * x) }
const cloche = (u, a, b, c, d) => Math.min(seg(u, a, b), 1 - seg(u, c, d))                     // monte a→b, tient, descend c→d
function alea(graine) {   // mulberry32 : décor déterministe (même image à chaque visite)
  let a = graine >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const TAU = Math.PI * 2
const rgba = (rgb, a) => `rgba(${rgb}, ${a < 0 ? 0 : a > 1 ? 1 : a.toFixed(3)})`
function rond(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); c.fillStyle = fill; c.fill() }
function trait(c, x1, y1, x2, y2, st, lw) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = st; c.lineWidth = lw; c.stroke() }
function rrect(c, x, y, w, h, r) { r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h) }

/* Chaque scène : { periode (s), pose (u de l'image clé reduced-motion), prep?(), dessin(c, g) }
   g = { W, H, S (côté utile), cx, cy, t (s, horloge de la scène), u (phase 0..1), k (éveil 0..1),
         px, py (parallaxe −1..1), lw (épaisseur de base), C (couleurs) } */
const SCENES = {
  /* 2012 — le boson de Higgs : deux paquets de protons se rencontrent au
     cœur d'un détecteur ; éclair, gerbe de traces courbées par l'aimant,
     deux photons (le canal γγ de l'annonce) et dépôts dans le calorimètre. */
  2012: {
    periode: 5.2, pose: 0.5,
    prep() {
      const r = alea(2012)
      this.traces = Array.from({ length: 15 }, (_, i) => ({ th: (i / 15) * TAU + r() * 0.35, ka: (r() - 0.5) * 7, L: 0.22 + r() * 0.2, d: r() * 0.06 }))
      const th = r() * TAU
      this.photons = [th, th + Math.PI + (r() - 0.5) * 0.5]
    },
    dessin(c, g) {
      const { S, cx, cy, u, C, lw, px, py, k } = g
      const ox = px * S * 0.012, oy = py * S * 0.012
      // détecteur : couches concentriques + secteurs du calorimètre
      for (const [rr, a] of [[0.07, 0.16], [0.13, 0.11], [0.19, 0.11], [0.3, 0.13], [0.4, 0.13]]) {
        c.beginPath(); c.arc(cx + ox, cy + oy, rr * S, 0, TAU); c.strokeStyle = rgba(C.encre, a); c.lineWidth = lw; c.stroke()
      }
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU
        trait(c, cx + ox + Math.cos(a) * 0.3 * S, cy + oy + Math.sin(a) * 0.3 * S, cx + ox + Math.cos(a) * 0.4 * S, cy + oy + Math.sin(a) * 0.4 * S, rgba(C.encre, 0.07), lw)
      }
      trait(c, 0, cy, g.W, cy, rgba(C.encre, 0.1), lw)
      // approche des paquets (accélération), traînée = flou de vitesse (Apple §11)
      const ap = seg(u, 0, 0.26)
      if (ap < 1) {
        const x = (g.W / 2 + S * 0.1) * (1 - ap * ap)
        for (const s of [-1, 1]) {
          const bx = cx + s * x
          const gr = c.createLinearGradient(bx, cy, bx + s * S * 0.22, cy)
          gr.addColorStop(0, rgba(C.encre, 0.55)); gr.addColorStop(1, rgba(C.encre, 0))
          c.strokeStyle = gr; c.lineWidth = lw * 2.4; c.beginPath(); c.moveTo(bx, cy); c.lineTo(bx + s * S * 0.22, cy); c.stroke()
          rond(c, bx, cy, lw * 2.6, rgba(C.encre, 0.9))
        }
      }
      // éclair de la collision
      const ec = seg(u, 0.26, 0.5)
      if (u >= 0.26 && ec < 1) {
        const r = S * (0.03 + 0.14 * ress(ec))
        const gr = c.createRadialGradient(cx, cy, 0, cx, cy, r)
        gr.addColorStop(0, rgba(C.nuit, 0.75 * (1 - ec))); gr.addColorStop(1, rgba(C.nuit, 0))
        c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill()
      }
      // traces chargées (hélices vues de face : arcs), puis photons et dépôts
      const pr = ress(seg(u, 0.27, 0.52)), fade = 1 - seg(u, 0.74, 0.96)
      if (u >= 0.27 && fade > 0) {
        c.lineCap = 'round'
        for (const tr of this.traces) {
          const n = 18, L = tr.L * S * pr
          c.beginPath(); c.moveTo(cx, cy)
          let x = cx, y = cy, th = tr.th
          for (let j = 1; j <= n; j++) { const ds = L / n; th += tr.ka * ds / S; x += Math.cos(th) * ds; y += Math.sin(th) * ds; c.lineTo(x + ox * 1.6 * j / n, y + oy * 1.6 * j / n) }
          c.strokeStyle = rgba(C.encre, (0.34 + 0.12 * k) * fade); c.lineWidth = lw; c.stroke()
        }
        for (const th of this.photons) {
          const L = 0.4 * S * pr
          c.setLineDash([lw * 3, lw * 2.4])
          trait(c, cx, cy, cx + Math.cos(th) * L + ox * 1.6, cy + Math.sin(th) * L + oy * 1.6, rgba(C.nuit, (0.85 + 0.15 * k) * fade), lw * 1.8)
          c.setLineDash([])
          if (pr > 0.92) {   // dépôt d'énergie : un secteur du calorimètre s'allume
            c.beginPath(); c.arc(cx + ox, cy + oy, 0.35 * S, th - 0.07, th + 0.07); c.strokeStyle = rgba(C.nuit, 0.5 * fade * seg(pr, 0.92, 1)); c.lineWidth = 0.075 * S; c.stroke()
          }
        }
        c.lineCap = 'butt'
        rond(c, cx, cy, lw * 2.2, rgba(C.nuit, fade))
      }
    }
  },

  /* 2015 — l'accord de Paris : 196 points sur un globe qui tourne
     (les Parties) se rassemblent en une seule page de 14 × 14 = 196,
     qu'une vague de signature parcourt — puis repartent, chacun chez soi. */
  2015: {
    periode: 9, pose: 0.66,
    prep() {
      const r = alea(2015)
      this.pts = Array.from({ length: 196 }, (_, i) => {
        const y = 1 - (2 * (i + 0.5)) / 196, rr = Math.sqrt(1 - y * y), lo = i * 2.39996 + r() * 0.2   // spirale de Fibonacci
        return { y, rr, lo, gx: i % 14, gy: Math.floor(i / 14), d: r() }
      })
    },
    dessin(c, g) {
      const { S, cx, cy, u, t, C, lw, px, py, k } = g
      const R = 0.34 * S, rot = t * 0.35, tilt = 0.32
      const pas = (0.52 * S) / 13, x0 = cx - pas * 6.5, y0 = cy - pas * 6.5
      const glob = 1 - seg(u, 0.24, 0.42)
      if (glob > 0) { c.beginPath(); c.arc(cx + px * S * 0.01, cy + py * S * 0.01, R, 0, TAU); c.strokeStyle = rgba(C.encre, 0.1 * glob); c.lineWidth = lw; c.stroke() }
      // la page qui se forme : un rectangle fin
      const pg = cloche(u, 0.38, 0.5, 0.78, 0.86)
      if (pg > 0) { rrect(c, x0 - pas, y0 - pas, pas * 15, pas * 15, pas * 0.4); c.strokeStyle = rgba(C.encre, 0.16 * pg); c.lineWidth = lw; c.stroke() }
      const sig = seg(u, 0.5, 0.72)
      for (const p of this.pts) {
        const lo = p.lo + rot
        const X = Math.cos(lo) * p.rr, Z = Math.sin(lo) * p.rr
        const Y = p.y * Math.cos(tilt) - Z * Math.sin(tilt), Zv = p.y * Math.sin(tilt) + Z * Math.cos(tilt)
        const gxp = cx + X * R + px * S * 0.02 * Zv, gyp = cy + Y * R + py * S * 0.02 * Zv
        // va vers la page en cascade (aller), revient en cascade (retour)
        const kk = ress(seg(u, 0.22 + p.d * 0.14, 0.42 + p.d * 0.14)) * (1 - ress(seg(u, 0.78 + p.d * 0.1, 0.94 + p.d * 0.06)))
        const x = lerp(gxp, x0 + p.gx * pas, kk), y = lerp(gyp, y0 + p.gy * pas, kk)
        const front = lerp(0.15 + 0.6 * (Zv * 0.5 + 0.5), 0.75, kk)
        const signe = sig > (p.gy * 14 + p.gx) / 196 && kk > 0.5
        rond(c, x, y, lw * lerp(1 + 0.6 * (Zv * 0.5 + 0.5), 1.45, kk), signe ? rgba(C.vert, 0.75 + 0.25 * k) : rgba(C.encre, front))
      }
      // le trait de signature, sous la page
      if (sig > 0 && pg > 0) { trait(c, x0, y0 + pas * 14.6, x0 + pas * 13 * ress(sig), y0 + pas * 14.6, rgba(C.vert, 0.8 * pg), lw * 1.5) }
    }
  },

  /* 2016 — les ondes gravitationnelles : deux trous noirs spiralent,
     s'accélèrent, fusionnent ; la trame de l'espace-temps ondule et le
     signal « chirp » se trace en bas, puis l'anneau final s'amortit. */
  2016: {
    periode: 7.5, pose: 0.78,
    dessin(c, g) {
      const { W, H, S, cx, u, C, lw, px, py, k } = g
      const cy = g.cy - S * 0.08
      const FUS = 0.62
      const tau = Math.max(1e-3, 1 - Math.min(u, FUS) / FUS)
      const a = S * 0.15 * Math.pow(tau, 0.25)
      const phi = TAU * 5 * (1 - Math.pow(tau, 0.625))
      const amp = u < FUS ? 0.15 + 0.85 * (1 - tau) : Math.exp(-(u - FUS) * 9)
      // trame : lignes horizontales déplacées par l'onde (décroissance en 1/r)
      const lignes = 7
      for (let l = 0; l < lignes; l++) {
        const yb = cy + ((l - (lignes - 1) / 2) / lignes) * S * 0.8
        c.beginPath()
        for (let x = 0; x <= W; x += 6) {
          const dx = x - cx, dy = yb - cy, r = Math.hypot(dx, dy) + S * 0.08
          const onde = Math.sin(r / (S * 0.06) - (u < FUS ? 2 * phi : 2 * phi + (u - FUS) * 60)) * amp * S * 0.035 * (S * 0.2 / r)
          const y = yb + onde + py * S * 0.01
          x ? c.lineTo(x + px * S * 0.01, y) : c.moveTo(x, y)
        }
        c.strokeStyle = rgba(C.encre, 0.09 + 0.04 * k); c.lineWidth = lw; c.stroke()
      }
      // les deux trous noirs, puis l'unique
      if (u < FUS) {
        for (const s of [0, Math.PI]) {
          const x = cx + Math.cos(phi + s) * a, y = cy + Math.sin(phi + s) * a * 0.42
          rond(c, x, y, S * 0.05, rgba(C.violet, 0.12))
          rond(c, x, y, S * 0.026, rgba(C.encre, 0.92))
        }
      } else {
        const v = seg(u, FUS, FUS + 0.3)
        for (let i = 0; i < 3; i++) {
          const rr = S * (0.05 + (v + i * 0.12) * 0.5)
          c.beginPath(); c.ellipse(cx, cy, rr, rr * 0.42, 0, 0, TAU); c.strokeStyle = rgba(C.violet, 0.5 * (1 - clamp01(v + i * 0.12))); c.lineWidth = lw * 1.4; c.stroke()
        }
        rond(c, cx, cy, S * 0.06, rgba(C.violet, 0.14))
        rond(c, cx, cy, S * 0.034, rgba(C.encre, 0.95))
      }
      // le chirp : tracé jusqu'à l'instant présent
      const fade = 1 - seg(u, 0.9, 1)
      const xg = W * 0.12, xd = W * 0.88, yc = Math.min(H - S * 0.09, g.cy + S * 0.36)
      trait(c, xg, yc, xd, yc, rgba(C.encre, 0.1 * fade), lw)
      c.beginPath()
      const N = 260
      for (let i = 0; i <= N; i++) {
        const uu = (i / N) * 0.95
        if (uu > u) break
        const ta = Math.max(1e-3, 1 - Math.min(uu, FUS) / FUS)
        const ph = TAU * 5 * (1 - Math.pow(ta, 0.625))
        const am = uu < FUS ? 0.15 + 0.85 * Math.pow(1 - ta, 1.5) : Math.exp(-(uu - FUS) * 22)
        const h = Math.cos(uu < FUS ? 2 * ph : 2 * ph + (uu - FUS) * 90) * am * S * 0.07
        const x = lerp(xg, xd, uu / 0.95)
        i ? c.lineTo(x, yc + h) : c.moveTo(x, yc + h)
      }
      c.strokeStyle = rgba(C.violet, (0.75 + 0.25 * k) * fade); c.lineWidth = lw * 1.4; c.stroke()
    }
  },

  /* 2020 — les vaccins à ARN messager : le brin défile dans un ribosome
     qui le lit ; une chaîne d'acides aminés en sort et s'enroule en
     montant (la protéine Spike que le corps apprend à reconnaître). */
  2020: {
    periode: 6, pose: 0.5,
    prep() { const r = alea(2020); this.bases = Array.from({ length: 64 }, () => Math.floor(r() * 4)) },
    dessin(c, g) {
      const { W, S, cx, t, C, lw, px, py, k } = g
      const yb = g.cy + S * 0.2
      const pas = S * 0.05, v = S * 0.06 * (0.9 + 0.2 * k)
      const dec = (t * v) % pas, i0 = Math.floor((t * v) / pas)
      const cols = [C.encre, C.cyan, C.violet, C.nuit]
      // brin d'ARN : squelette ondulé + bases
      c.beginPath()
      for (let x = -pas; x <= W + pas; x += 4) { const y = yb + Math.sin((x + t * v) / (S * 0.09)) * S * 0.012; x > -pas ? c.lineTo(x, y) : c.moveTo(x, y) }
      c.strokeStyle = rgba(C.encre, 0.45); c.lineWidth = lw * 1.3; c.stroke()
      for (let j = -1; j * pas < W + pas; j++) {
        const x = j * pas - dec + pas, y = yb + Math.sin((x + t * v) / (S * 0.09)) * S * 0.012
        const b = this.bases[((i0 - j) % 64 + 64) % 64]
        trait(c, x, y, x, y - S * 0.035, rgba(cols[b], 0.6), lw * 1.6)
      }
      // chaîne qui sort du ribosome : perles le long d'une spirale montante
      const L = 26, esp = 0.034
      for (let n = L; n >= 0; n--) {
        const s = ((t * 0.19 * (0.9 + 0.2 * k)) % esp) + n * esp   // abscisse le long de la spirale, 0 → 0,92
        if (s > 0.92) continue
        const ang = s * 9, rr = S * (0.02 + s * 0.12)
        const x = cx + Math.cos(ang) * rr + px * S * 0.03 * s
        const y = yb - S * 0.12 - s * S * 0.52 + Math.sin(ang) * rr * 0.32 + py * S * 0.03 * s
        const al = (1 - seg(s, 0.62, 0.92)) * (0.55 + 0.45 * k)
        rond(c, x, y, S * 0.017 * (1 - s * 0.35), rgba((n % 3) ? C.violet : C.encre, al))
      }
      // ribosome : grande et petite sous-unités (au-dessus du brin)
      c.beginPath(); c.ellipse(cx, yb - S * 0.09, S * 0.15, S * 0.085, 0, 0, TAU); c.fillStyle = rgba(C.papier, 0.92); c.fill(); c.strokeStyle = rgba(C.encre, 0.5); c.lineWidth = lw * 1.2; c.stroke()
      c.beginPath(); c.ellipse(cx, yb + S * 0.035, S * 0.11, S * 0.05, 0, 0, TAU); c.fillStyle = rgba(C.papier2, 0.9); c.fill(); c.strokeStyle = rgba(C.encre, 0.45); c.stroke()
      // fenêtre de lecture : un fin repère qui pulse au rythme des codons
      const pulse = 0.5 + 0.5 * Math.cos((dec / pas) * TAU)
      trait(c, cx, yb - S * 0.03, cx, yb + S * 0.012, rgba(C.violet, 0.4 + 0.4 * pulse), lw * 1.5)
    }
  },

  /* 2021 — l'électricité solaire : le soleil passe, ses rayons balaient
     un champ de cellules qui s'allument à son passage ; le courant part
     le long d'un câble en impulsions. */
  2021: {
    periode: 8, pose: 0.45,
    dessin(c, g) {
      const { W, S, cx, u, C, lw, px, py, k } = g
      const sol = g.cy + S * 0.18
      // arc du soleil
      const A = S * 0.42, sx = cx + Math.cos(Math.PI * (1 - u)) * A * 1.1 + px * S * 0.02, sy = sol - Math.sin(Math.PI * u) * A * 0.85 + py * S * 0.02
      c.setLineDash([lw * 2, lw * 4])
      c.beginPath(); c.ellipse(cx, sol, A * 1.1, A * 0.85, 0, Math.PI, TAU); c.strokeStyle = rgba(C.encre, 0.12); c.lineWidth = lw; c.stroke()
      c.setLineDash([])
      const haut = Math.sin(Math.PI * u)
      const gr = c.createRadialGradient(sx, sy, 0, sx, sy, S * 0.14)
      gr.addColorStop(0, rgba(C.nuit, 0.45 * haut)); gr.addColorStop(1, rgba(C.nuit, 0))
      c.fillStyle = gr; c.beginPath(); c.arc(sx, sy, S * 0.14, 0, TAU); c.fill()
      rond(c, sx, sy, S * 0.038, rgba(C.nuit, 0.35 + 0.6 * haut))
      // panneau en perspective : 6 × 3 cellules
      const cols = 6, rangs = 3
      const pw = Math.min(W * 0.62, S * 0.9), ph = S * 0.17, inc = S * 0.08
      const x0 = cx - pw / 2, y0 = sol - ph * 0.15
      const P = (a, b) => [x0 + a * pw + (1 - b) * inc, y0 + b * ph]
      for (let i = 0; i < cols; i++) for (let j = 0; j < rangs; j++) {
        const [ax, ay] = P(i / cols, j / rangs), [bx, by] = P((i + 1) / cols, j / rangs), [qx, qy] = P((i + 1) / cols, (j + 1) / rangs), [dx, dy] = P(i / cols, (j + 1) / rangs)
        const mx = (ax + qx) / 2
        const lum = Math.exp(-Math.pow((mx - sx) / (S * 0.18), 2)) * haut   // reflet qui suit le soleil
        c.beginPath(); c.moveTo(ax + 1, ay + 1); c.lineTo(bx - 1, by + 1); c.lineTo(qx - 1, qy - 1); c.lineTo(dx + 1, dy - 1); c.closePath()
        c.fillStyle = rgba(C.encre, 0.78); c.fill()
        if (lum > 0.02) { c.fillStyle = rgba(C.cyan, lum * (0.45 + 0.2 * k)); c.fill() }
      }
      // pied + câble + impulsions d'énergie
      const [fx, fy] = P(0.5, 1)
      trait(c, fx, fy, fx, fy + S * 0.06, rgba(C.encre, 0.4), lw * 1.4)
      const cy2 = fy + S * 0.06
      trait(c, fx, cy2, W - S * 0.04, cy2, rgba(C.encre, 0.18), lw)
      const n = 4
      for (let i = 0; i < n; i++) {
        const p = ((u * 3 + i / n) % 1)
        const x = lerp(fx, W - S * 0.04, p)
        rond(c, x, cy2, lw * 2.2, rgba(C.vert, (0.25 + 0.75 * haut) * (1 - p * 0.6)))
      }
      // rayons : quelques fils du soleil vers les cellules éclairées
      for (let i = 0; i < 3; i++) {
        const [tx, ty] = P(0.25 + i * 0.25, 0.3)
        const gr2 = c.createLinearGradient(sx, sy, tx, ty)
        gr2.addColorStop(0, rgba(C.nuit, 0.28 * haut)); gr2.addColorStop(1, rgba(C.nuit, 0))
        c.strokeStyle = gr2; c.lineWidth = lw; c.beginPath(); c.moveTo(sx, sy); c.lineTo(tx, ty); c.stroke()
      }
    }
  },

  /* 2022 — le télescope James Webb : le miroir de 18 segments déplie
     ses deux ailes (une seule fois, à l'arrivée), les segments s'alignent,
     puis la lumière converge et une galaxie lointaine passe du flou au net. */
  2022: {
    periode: 7, pose: 0.62,
    prep() {
      const segs = []
      for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
        const s = -q - r, d = Math.max(Math.abs(q), Math.abs(r), Math.abs(s))
        if (d === 0 || d > 2) continue
        segs.push({ x: Math.sqrt(3) * (q + r / 2), y: 1.5 * r })
      }
      const xs = segs.map((s) => s.x), m = Math.max(...xs)
      segs.forEach((s) => { s.aile = Math.abs(s.x) > m - 0.9 ? Math.sign(s.x) : 0 })
      this.segs = segs
      this.charniere = m - Math.sqrt(3) * 0.5 - 0.02
      const r = alea(2022)
      this.etoiles = Array.from({ length: 150 }, (_, i) => { const bras = i % 2, s = r(); return { a: bras * Math.PI + s * 4.2 + (r() - 0.5) * 0.5, d: 0.08 + s * 0.92, j: r(), jx: r() - 0.5, jy: r() - 0.5 } })
    },
    dessin(c, g) {
      const { S, cx, cy, t, u, C, lw, px, py, k } = g
      const h = S * 0.062
      const dep = ress(clamp01((t - 0.3) / 1.6)), al = ress(clamp01((t - 1.2) / 1.4))
      const mx = cx - S * 0.06 + px * S * 0.01, my = cy + S * 0.05 + py * S * 0.01
      // lumière entrante : rayons parallèles qui descendent et convergent
      const lum = cloche(u, 0.05, 0.25, 0.8, 0.98) * al
      if (lum > 0) {
        for (let i = -3; i <= 3; i++) {
          const x = mx + i * h * 1.3
          const gr = c.createLinearGradient(x, my - S * 0.45, x, my)
          gr.addColorStop(0, rgba(C.encre, 0)); gr.addColorStop(1, rgba(C.encre, 0.1 * lum))
          trait(c, x, my - S * 0.45, x, my - h * 2.2, gr, lw)
        }
      }
      // segments hexagonaux (ailes repliées → dépliées)
      for (const s of this.segs) {
        let x = s.x
        let ech = 1
        if (s.aile) {
          const ang = (1 - dep) * Math.PI * 0.48
          const hx = this.charniere * s.aile
          ech = Math.cos(ang)
          x = hx + (s.x - hx) * ech
        }
        const r = alea(Math.round((s.x + 9) * 31 + (s.y + 9) * 7))
        const jx = (1 - al) * (r() - 0.5) * h * 0.22, jy = (1 - al) * (r() - 0.5) * h * 0.22
        const X = mx + x * h + jx, Y = my + s.y * h + jy
        c.beginPath()
        for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; const vx = X + Math.cos(a) * h * 0.94 * ech, vy = Y + Math.sin(a) * h * 0.94; i ? c.lineTo(vx, vy) : c.moveTo(vx, vy) }
        c.closePath()
        c.fillStyle = rgba(C.nuit, 0.2 + 0.38 * al + 0.12 * k * al); c.fill()
        c.strokeStyle = rgba(C.nuit, 0.55 + 0.35 * al); c.lineWidth = lw; c.stroke()
      }
      // miroir secondaire et ses trois bras
      const sx = mx, sy = my - S * 0.2
      for (const a of [-2.3, -0.84, Math.PI / 2]) trait(c, sx, sy, mx + Math.cos(a) * h * 3.1, my + Math.sin(a) * h * 3.1 * (a > 0 ? 1 : 0.9), rgba(C.encre, 0.25 * dep), lw)
      rond(c, sx, sy, h * 0.42, rgba(C.encre, 0.7 * dep))
      // la galaxie captée : du flou au net (mise au point), rotation lente
      const net = ress(seg(u, 0.25, 0.6)) * (1 - seg(u, 0.86, 1)), vis = cloche(u, 0.18, 0.32, 0.86, 1) * al
      if (vis > 0) {
        const gx = cx + S * 0.32, gy = cy - S * 0.3, R = S * 0.13
        const halo = c.createRadialGradient(gx, gy, 0, gx, gy, R * 0.6)
        halo.addColorStop(0, rgba(C.violet, 0.35 * vis)); halo.addColorStop(1, rgba(C.violet, 0))
        c.fillStyle = halo; c.beginPath(); c.arc(gx, gy, R * 0.6, 0, TAU); c.fill()
        for (const e of this.etoiles) {
          const a = e.a + t * 0.12 + e.d * 2.4
          const flou = (1 - net) * R * 0.35
          const x = gx + Math.cos(a) * e.d * R + e.jx * flou + px * S * 0.03, y = gy + Math.sin(a) * e.d * R * 0.55 + e.jy * flou + py * S * 0.03
          rond(c, x, y, lw * (0.7 + (1 - net) * 2.2), rgba(e.j > 0.75 ? C.violet : C.encre, vis * (0.25 + 0.6 * net) * (1 - e.d * 0.45)))
        }
      }
    }
  },

  /* 2024 — le repliement des protéines : une chaîne de 30 acides aminés,
     étirée, se replie acide après acide (hélice α, boucle, feuillet β),
     tourne en 3D — couleurs de confiance façon AlphaFold — puis se déplie. */
  2024: {
    periode: 10, pose: 0.68,
    prep() {
      const P = []
      for (let i = 0; i < 14; i++) { const a = i * 1.745; P.push([-0.2 + i * 0.031, -0.12 + 0.085 * Math.cos(a), 0.085 * Math.sin(a)]) }
      P.push([0.25, -0.05, 0.04], [0.27, 0.02, 0.06], [0.24, 0.08, 0.04], [0.18, 0.1, 0.01])
      for (let i = 0; i < 6; i++) P.push([0.12 - i * 0.065, 0.11, (i % 2 ? 0.025 : -0.025)])
      P.push([-0.27, 0.16, 0])
      for (let i = 0; i < 5; i++) P.push([-0.2 + i * 0.07, 0.2, (i % 2 ? -0.025 : 0.025)])
      const m = P.reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]).map((v) => v / P.length)
      this.plie = P.map((p) => [p[0] - m[0], p[1] - m[1], p[2] - m[2]])
      // confiance (pLDDT) : hélice et feuillet très sûrs, boucles moins
      this.conf = this.plie.map((_, i) => (i < 14 || (i > 17 && i !== 24) ? 0 : 1))
    },
    dessin(c, g) {
      const { S, cx, cy, t, u, C, lw, px, py, k } = g
      const N = this.plie.length
      const rot = t * 0.4 + px * 0.5, inc = 0.35 + py * 0.25
      const cr = Math.cos(rot), sr = Math.sin(rot), ci = Math.cos(inc), si = Math.sin(inc)
      const pts = []
      for (let i = 0; i < N; i++) {
        const f = ress(seg(u, 0.08 + i * 0.009, 0.4 + i * 0.009)) * (1 - ress(seg(u, 0.84 + (N - i) * 0.003, 0.97)))
        const [x, y, z] = this.plie[i]
        let X = x * cr + z * sr, Z = -x * sr + z * cr
        let Y = y * ci - Z * si; Z = y * si + Z * ci
        const ex = -0.43 + (i / (N - 1)) * 0.86, ey = 0.03 * Math.sin(i * 0.9 + t * 2.2), ez = 0
        X = lerp(ex, X * 1.3, f); Y = lerp(ey, Y * 1.3, f); Z = lerp(ez, Z * 1.3, f)
        const s = 2.4 / (2.4 - Z * 1.6)
        pts.push({ x: cx + X * S * s, y: cy + Y * S * s, z: Z, s, i })
      }
      // liaisons (squelette), puis acides aminés du fond vers l'avant
      c.lineJoin = 'round'
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)))
      c.strokeStyle = rgba(C.encre, 0.3); c.lineWidth = lw * 1.3; c.stroke()
      for (const p of [...pts].sort((a, b) => a.z - b.z)) {
        const prof = clamp01(p.z * 2.5 + 0.5)
        const rgb = this.conf[p.i] ? C.nuit : C.cyan
        rond(c, p.x, p.y, S * 0.0165 * p.s, rgba(C.papier, 1))
        rond(c, p.x, p.y, S * 0.0165 * p.s, rgba(rgb, 0.45 + 0.4 * prof + 0.1 * k))
        rond(c, p.x - S * 0.005 * p.s, p.y - S * 0.005 * p.s, S * 0.005 * p.s, rgba(C.papier, 0.55 * prof))
      }
    }
  },

  /* 2026 — la Nuit de l'Info : une fenêtre de nuit ; un terminal tape
     son code ligne après ligne, curseur battant, une constellation se
     relie au-dessus… et vers la fin l'horizon s'éclaire : l'aube. */
  2026: {
    periode: 11, pose: 0.86,
    prep() {
      const r = alea(2026)
      this.etoiles = Array.from({ length: 46 }, () => ({ x: r(), y: r() * 0.62, p: r() * TAU, r: 0.5 + r() * 0.9 }))
      this.cons = [[0.62, 0.16], [0.7, 0.1], [0.79, 0.14], [0.84, 0.24], [0.76, 0.3], [0.68, 0.26], [0.62, 0.16]]
      const cols = ['violet', 'cyan', 'texte', 'vert', 'texte', 'violet', 'texte']
      this.lignes = Array.from({ length: 7 }, (_, i) => ({ ind: [0, 1, 2, 2, 1, 0, 0][i], mots: Array.from({ length: 1 + Math.floor(r() * 3) }, () => 0.05 + r() * 0.11), col: cols[i] }))
    },
    dessin(c, g) {
      const { W, H, S, u, t, C, lw, px, py, k } = g
      // étoiles qui scintillent (plan lointain : parallaxe faible)
      const aube = cloche(u, 0.66, 0.86, 0.95, 1)
      for (const e of this.etoiles) {
        const sc = 0.5 + 0.5 * Math.sin(t * 1.3 + e.p)
        rond(c, e.x * W + px * S * 0.01, e.y * H + py * S * 0.01, lw * e.r, rgba(C.texte, (0.15 + 0.45 * sc) * (1 - aube * 0.6)))
      }
      // constellation qui se relie
      const cn = ress(seg(u, 0.12, 0.6)) * (1 - seg(u, 0.95, 1))
      const pts = this.cons.map(([x, y]) => [x * W + px * S * 0.02, y * H + py * S * 0.02])
      const n = (pts.length - 1) * cn
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1])
      for (let i = 1; i < pts.length && i - 1 < n; i++) { const f = clamp01(n - (i - 1)); c.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)) }
      c.strokeStyle = rgba(C.cyan, 0.45 + 0.2 * k); c.lineWidth = lw; c.stroke()
      pts.slice(0, -1).forEach(([x, y]) => rond(c, x, y, lw * 1.8, rgba(C.cyan, 0.85)))
      // l'aube : l'horizon se réchauffe
      if (aube > 0) {
        const gr = c.createLinearGradient(0, H, 0, H * 0.45)
        gr.addColorStop(0, rgba(C.nuit, 0.42 * aube)); gr.addColorStop(1, rgba(C.nuit, 0))
        c.fillStyle = gr; c.fillRect(0, H * 0.45, W, H * 0.55)
      }
      // terminal
      const tw = Math.min(W * 0.62, S * 0.95), th = S * 0.46
      const tx = S * 0.08, ty = H - th - S * 0.07
      rrect(c, tx, ty, tw, th, S * 0.035); c.fillStyle = rgba(C.fond, 0.82); c.fill(); c.strokeStyle = rgba(C.texte, 0.16); c.lineWidth = lw; c.stroke()
      ;[C.rouge, C.nuit, C.vert].forEach((col, i) => rond(c, tx + S * 0.04 + i * S * 0.032, ty + S * 0.035, S * 0.009, rgba(col, 0.7)))
      const fr = 1 - seg(u, 0.95, 1)
      const tape = seg(u, 0.06, 0.72) * this.lignes.length
      let cxur = tx + S * 0.05, cyur = ty + S * 0.09
      const lh = (th - S * 0.12) / this.lignes.length
      this.lignes.forEach((l, i) => {
        const p = clamp01(tape - i)
        if (p <= 0) return
        let x = tx + S * 0.05 + l.ind * S * 0.04
        const y = ty + S * 0.085 + i * lh
        const tot = l.mots.reduce((a, b) => a + b + 0.02, 0)
        let reste = p * tot
        l.mots.forEach((m, j) => {
          if (reste <= 0) return
          const w = Math.min(m, reste) * S
          rrect(c, x, y, w, lh * 0.38, lh * 0.19); c.fillStyle = rgba(j === 0 ? C[l.col] : C.texte, (j === 0 ? 0.8 : 0.35) * fr); c.fill()
          x += (m + 0.02) * S; reste -= m + 0.02
        })
        cxur = tx + S * 0.05 + l.ind * S * 0.04 + Math.min(p * tot, tot) * S; cyur = y
      })
      const bat = (Math.sin(t * 6.3) > 0 || tape % 1 > 0.02) ? 1 : 0.15
      rrect(c, cxur + S * 0.006, cyur - lh * 0.05, S * 0.016, lh * 0.5, 1.5); c.fillStyle = rgba(C.nuit, bat * fr); c.fill()
    }
  },

  /* 2034 — la batterie circulaire (souvenir de 2046) : la cellule se
     démonte (boîtier, électrodes, lithium), le lithium fait le tour de la
     boucle de recyclage, et la cellule se remonte… presque tout revient :
     un grain sur douze s'efface (95 %). */
  2034: {
    periode: 8.5, pose: 0.5,
    dessin(c, g) {
      const { S, cx, cy, u, t, C, lw, px, py, k } = g
      const ouv = ress(seg(u, 0.14, 0.32)) * (1 - ress(seg(u, 0.74, 0.9)))
      const bw = S * 0.17, bh = S * 0.38
      const R = S * 0.33
      // boucle de recyclage (pointillés + flèche), visible quand ouvert
      const bo = seg(u, 0.2, 0.34) * (1 - seg(u, 0.78, 0.92))
      if (bo > 0) {
        c.setLineDash([lw * 2.5, lw * 3]); c.lineDashOffset = -t * S * 0.04
        c.beginPath(); c.ellipse(cx, cy, R, R * 0.78, 0, 0, TAU); c.strokeStyle = rgba(C.vert, 0.45 * bo); c.lineWidth = lw * 1.2; c.stroke()
        c.setLineDash([]); c.lineDashOffset = 0
        const a = -Math.PI / 2 + 0.2, ax = cx + Math.cos(a) * R, ay = cy + Math.sin(a) * R * 0.78
        c.beginPath(); c.moveTo(ax + S * 0.02, ay); c.lineTo(ax - S * 0.012, ay - S * 0.018); c.lineTo(ax - S * 0.012, ay + S * 0.018); c.closePath(); c.fillStyle = rgba(C.vert, 0.6 * bo); c.fill()
      }
      // électrodes : 4 plaques qui s'écartent en éventail
      for (let i = 0; i < 4; i++) {
        const y = cy - bh * 0.3 + i * bh * 0.2
        const dx = (i - 1.5) * S * 0.06 * ouv, dy = (i - 1.5) * S * 0.035 * ouv
        rrect(c, cx - bw * 0.36 + dx + px * S * 0.02 * ouv, y + dy - S * 0.012, bw * 0.72, S * 0.024, S * 0.012)
        c.fillStyle = rgba(i % 2 ? C.cyan : C.encreDouce, 0.55 + 0.15 * k); c.fill()
      }
      // lithium : 12 grains, de la cellule vers la boucle, puis retour
      for (let i = 0; i < 12; i++) {
        const d = i / 12
        const sort = ress(seg(u, 0.2 + d * 0.06, 0.36 + d * 0.06)), ret = ress(seg(u, 0.66 + d * 0.05, 0.82 + d * 0.04))
        const ix = cx + ((i % 3) - 1) * bw * 0.22, iy = cy - bh * 0.32 + Math.floor(i / 3) * bh * 0.2 + bh * 0.1
        const a = -Math.PI / 2 + d * TAU + seg(u, 0.3, 0.72) * TAU
        const lx = cx + Math.cos(a) * R + px * S * 0.03, ly = cy + Math.sin(a) * R * 0.78 + py * S * 0.03
        let x = lerp(ix, lx, sort), y = lerp(iy, ly, sort)
        x = lerp(x, ix, ret); y = lerp(y, iy, ret)
        const perdu = i === 7 ? 1 - seg(u, 0.6, 0.72) * (1 - seg(u, 0.97, 1)) : 1   // 1 grain sur 12 : les 5 % qui ne reviennent pas
        rond(c, x, y, S * 0.017, rgba(C.vert, (0.85 + 0.15 * k) * perdu))
      }
      // boîtier : deux demi-coques qui s'écartent + capuchon qui se lève
      const ex = ouv * S * 0.2, ey = ouv * S * 0.13
      for (const s of [-1, 1]) {
        c.beginPath()
        const x0 = cx + s * ex, xb = x0 + s * bw / 2
        c.moveTo(x0, cy - bh / 2); c.lineTo(xb - s * S * 0.02, cy - bh / 2); c.quadraticCurveTo(xb, cy - bh / 2, xb, cy - bh / 2 + S * 0.02)
        c.lineTo(xb, cy + bh / 2 - S * 0.02); c.quadraticCurveTo(xb, cy + bh / 2, xb - s * S * 0.02, cy + bh / 2); c.lineTo(x0, cy + bh / 2)
        c.strokeStyle = rgba(C.encre, 0.75); c.lineWidth = lw * 1.5; c.stroke()
      }
      rrect(c, cx - bw * 0.2, cy - bh / 2 - S * 0.035 - ey, bw * 0.4, S * 0.03, S * 0.008); c.fillStyle = rgba(C.encre, 0.75); c.fill()
      // nouvelle vie : la cellule refermée se recharge (jauge)
      const vie = seg(u, 0.88, 1) * (1 - ouv)
      if (vie > 0) { rrect(c, cx + bw / 2 + S * 0.035, cy + bh / 2 - bh * vie, S * 0.012, bh * vie, S * 0.006); c.fillStyle = rgba(C.vert, 0.7); c.fill() }
    }
  },

  /* 2039 — le Détroit électrique (souvenir de 2046) : entre Calais (plage)
     et Douvres (falaises blanches), un ferry électrique fait l'aller-retour,
     se recharge à quai ; sous la mer, la navette du tunnel croise. */
  2039: {
    periode: 11, pose: 0.25,
    dessin(c, g) {
      const { W, H, S, u, t, C, lw, px, py, k } = g
      const mer = g.cy + S * 0.02
      // falaises de Douvres (droite) et dunes de Calais (gauche)
      const ox = px * S * 0.01
      c.beginPath(); c.moveTo(W, mer - S * 0.2); c.lineTo(W - S * 0.1 + ox, mer - S * 0.19); c.lineTo(W - S * 0.17 + ox, mer - S * 0.15); c.lineTo(W - S * 0.19 + ox, mer); c.lineTo(W, mer); c.closePath()
      c.fillStyle = rgba(C.papier, 1); c.fill(); c.strokeStyle = rgba(C.encre, 0.55); c.lineWidth = lw * 1.2; c.stroke()
      for (let i = 1; i <= 4; i++) { const xx = W - S * (0.17 - i * 0.032) + ox; trait(c, xx, mer - S * (0.15 + i * 0.008), xx + S * 0.004, mer - S * 0.01, rgba(C.encre, 0.14), lw) }   // craie : strates verticales
      c.beginPath(); c.moveTo(0, mer - S * 0.07); c.quadraticCurveTo(S * 0.1 + ox, mer - S * 0.1, S * 0.2 + ox, mer); c.lineTo(0, mer); c.closePath()
      c.fillStyle = rgba(C.encre, 0.12); c.fill()
      // phare de Calais : un trait et un éclat
      const fx = S * 0.08 + ox
      trait(c, fx, mer - S * 0.08, fx, mer - S * 0.17, rgba(C.encre, 0.55), lw * 2)
      rond(c, fx, mer - S * 0.18, lw * 2, rgba(C.nuit, 0.5 + 0.5 * Math.max(0, Math.sin(t * 2.2))))
      // mer : vagues
      for (let l = 0; l < 4; l++) {
        const y = mer + S * 0.02 + l * S * 0.05
        c.beginPath()
        for (let x = 0; x <= W; x += 6) { const yy = y + Math.sin(x / (S * 0.07) + t * (0.9 - l * 0.15) + l) * S * 0.006; x ? c.lineTo(x, yy) : c.moveTo(x, yy) }
        c.strokeStyle = rgba(C.cyan, 0.32 - l * 0.06); c.lineWidth = lw; c.stroke()
      }
      // tunnel sous la mer + navette (en sens inverse du ferry)
      const yt = Math.min(H - S * 0.06, mer + S * 0.28)
      c.setLineDash([lw * 3, lw * 3]); trait(c, S * 0.2, yt, W - S * 0.22, yt, rgba(C.encre, 0.2), lw); c.setLineDash([])
      const nv = (u * 2) % 1, nd = Math.floor(u * 2) % 2 ? 1 : -1
      const nx = nd > 0 ? lerp(S * 0.2, W - S * 0.3, doux(nv)) : lerp(W - S * 0.3, S * 0.2, doux(nv))
      rrect(c, nx, yt - S * 0.016, S * 0.1, S * 0.032, S * 0.016); c.fillStyle = rgba(C.encre, 0.6); c.fill()
      rond(c, nx + (nd > 0 ? S * 0.09 : S * 0.01), yt, S * 0.006, rgba(C.vert, 0.9))
      // ferry : aller (0 → 0.42), quai à Douvres (charge), retour (0.5 → 0.92), quai à Calais
      const qa = S * 0.24, qb = W - S * 0.36
      let x, dir
      if (u < 0.42) { x = lerp(qa, qb, ress(seg(u, 0.02, 0.42) * 0.98)); dir = 1 } else if (u < 0.5) { x = qb; dir = 1 } else if (u < 0.92) { x = lerp(qb, qa, ress(seg(u, 0.5, 0.92) * 0.98)); dir = -1 } else { x = qa; dir = -1 }
      const quai = u >= 0.42 && u < 0.5 ? 1 : u >= 0.92 ? 1 : 0
      const roule = Math.sin(t * 1.6) * S * 0.004
      const fy = mer - S * 0.002 + roule
      // sillage
      if (!quai) for (let i = 1; i <= 3; i++) trait(c, x - dir * S * (0.03 + i * 0.035), fy + S * 0.012, x - dir * S * (0.05 + i * 0.035), fy + S * 0.012, rgba(C.cyan, 0.4 / i), lw)
      c.save(); c.translate(x + px * S * 0.015, fy); c.scale(dir * 1.35, 1.35)
      c.beginPath(); c.moveTo(-S * 0.075, -S * 0.022); c.lineTo(S * 0.085, -S * 0.022); c.lineTo(S * 0.06, S * 0.012); c.lineTo(-S * 0.065, S * 0.012); c.closePath()
      c.fillStyle = rgba(C.encre, 0.85); c.fill()
      rrect(c, -S * 0.045, -S * 0.048, S * 0.075, S * 0.026, S * 0.006); c.fillStyle = rgba(C.papier, 1); c.fill(); c.strokeStyle = rgba(C.encre, 0.7); c.lineWidth = lw; c.stroke()
      for (let i = 0; i < 4; i++) rond(c, -S * 0.033 + i * S * 0.017, -S * 0.035, S * 0.004, rgba(C.cyan, 0.8))
      c.restore()
      // recharge à quai : éclair doux
      if (quai) {
        const p = 0.5 + 0.5 * Math.sin(t * 5)
        rond(c, x, fy - S * 0.075, S * 0.012 + p * S * 0.004, rgba(C.vert, 0.55 + 0.35 * p + 0.1 * k))
      }
    }
  },

  /* 2046 — le musée ouvre en vrai (souvenir de 2046) : la façade, ses
     colonnes ; les portes s'ouvrent, la lumière se répand sur les marches
     et, dans l'embrasure, l'anneau du temps du hall se met à tourner. */
  2046: {
    periode: 9, pose: 0.6,
    dessin(c, g) {
      const { S, cx, cy, u, t, C, lw, px, py, k } = g
      const ouv = ress(seg(u, 0.1, 0.42)) * (1 - ress(seg(u, 0.82, 0.98)))
      const fw = S * 0.62, base = cy + S * 0.27, top = cy - S * 0.12
      const ox = px * S * 0.01, oy = py * S * 0.01
      // lumière sur les marches
      const dw = S * 0.13, dh = S * 0.24, dx = cx - dw / 2, dy = base - dh
      if (ouv > 0) {
        c.beginPath(); c.moveTo(dx, base); c.lineTo(dx + dw, base); c.lineTo(cx + dw * 1.6, base + S * 0.12); c.lineTo(cx - dw * 1.6, base + S * 0.12); c.closePath()
        const gr = c.createLinearGradient(0, base, 0, base + S * 0.12)
        gr.addColorStop(0, rgba(C.nuit, 0.4 * ouv)); gr.addColorStop(1, rgba(C.nuit, 0))
        c.fillStyle = gr; c.fill()
      }
      // marches
      for (let i = 0; i < 3; i++) trait(c, cx - fw / 2 - i * S * 0.03 + ox, base + i * S * 0.025, cx + fw / 2 + i * S * 0.03 + ox, base + i * S * 0.025, rgba(C.encre, 0.45 - i * 0.1), lw * 1.2)
      // fronton + entablement
      c.beginPath(); c.moveTo(cx - fw / 2 - S * 0.03 + ox, top); c.lineTo(cx + ox, top - S * 0.13 + oy); c.lineTo(cx + fw / 2 + S * 0.03 + ox, top); c.closePath()
      c.fillStyle = rgba(C.papier, 1); c.fill(); c.strokeStyle = rgba(C.encre, 0.7); c.lineWidth = lw * 1.4; c.stroke()
      trait(c, cx - fw / 2 - S * 0.03 + ox, top + S * 0.025, cx + fw / 2 + S * 0.03 + ox, top + S * 0.025, rgba(C.encre, 0.55), lw * 1.2)
      rond(c, cx + ox, top - S * 0.05 + oy * 0.5, S * 0.014, rgba(C.violet, 0.5 + 0.3 * k))
      // colonnes
      for (const f of [-0.42, -0.24, 0.24, 0.42]) {
        const x = cx + f * fw + ox * 0.6
        c.fillStyle = rgba(C.encre, 0.06); c.fillRect(x - S * 0.022, top + S * 0.04, S * 0.044, base - top - S * 0.04)
        for (const d of [-0.012, 0, 0.012]) trait(c, x + d * S, top + S * 0.045, x + d * S, base - S * 0.005, rgba(C.encre, 0.32), lw)
        trait(c, x - S * 0.03, top + S * 0.04, x + S * 0.03, top + S * 0.04, rgba(C.encre, 0.55), lw * 1.4)
      }
      // embrasure : lumière + anneau du temps
      c.save(); c.beginPath(); c.rect(dx, dy, dw, dh); c.clip()
      c.fillStyle = rgba(C.encre, 0.85); c.fillRect(dx, dy, dw, dh)
      if (ouv > 0) {
        const gr = c.createRadialGradient(cx, dy + dh * 0.55, 0, cx, dy + dh * 0.55, dh * 0.8)
        gr.addColorStop(0, rgba(C.nuit, 0.95 * ouv)); gr.addColorStop(1, rgba(C.nuit, 0.25 * ouv))
        c.fillStyle = gr; c.fillRect(dx, dy, dw, dh)
        const ay = dy + dh * 0.48, ar = dw * 0.36
        for (let i = 0; i < 41; i++) {
          const a = t * 0.8 + (i / 41) * TAU, z = Math.sin(a)
          rond(c, cx + Math.cos(a) * ar, ay + z * ar * 0.3, lw * (i % 10 === 0 ? 1.6 : 0.8), rgba(i < 20 ? C.encre : C.violet, ouv * (0.35 + 0.4 * (z * 0.5 + 0.5))))
        }
      }
      // battants : se replient vers leurs gonds
      const bw = (dw / 2) * (1 - ouv * 0.86)
      c.fillStyle = rgba(C.encre, 1)
      c.fillRect(dx, dy, bw, dh); c.fillRect(dx + dw - bw, dy, bw, dh)
      c.restore()
      c.strokeStyle = rgba(C.encre, 0.8); c.lineWidth = lw * 1.4; c.strokeRect(dx, dy, dw, dh)
    }
  }
}

function initVignettes() {
  const boites = [...document.querySelectorAll('#mu-pieces .mu-vignette')]
  if (!boites.length) return
  const fige = reduit()
  const C = {
    encre: lireRgb('--ink'), encreDouce: lireRgb('--ink-soft'), papier: lireRgb('--paper'), papier2: lireRgb('--paper-2'),
    violet: lireRgb('--accent2'), cyan: lireRgb('--accent'), nuit: lireRgb('--warn'), vert: lireRgb('--ok'), rouge: lireRgb('--ko'),
    texte: lireRgb('--text'), fond: lireRgb('--bg-deep')
  }
  const fin = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const vues = boites.map((el) => {
    const li = el.closest('.mu-piece')
    const sc = SCENES[li && li.dataset.annee]
    if (!sc) return null
    if (sc.prep && !sc.pret) { sc.prep(); sc.pret = true }
    const toile = document.createElement('canvas')
    toile.className = 'mu-vignette-toile'
    el.append(toile)
    return {
      el, li, sc, toile, c: toile.getContext('2d'), W: 1, H: 1, dpr: 1,
      t: 0, visible: false, vue: false,
      entree: ressort(fige ? 1 : 0, 0.9), eveil: ressort(0, 0.6), tempo: ressort(1, 0.8),
      px: ressort(0, 0.55), py: ressort(0, 0.55), survol: false
    }
  }).filter(Boolean)

  function mesurer(v) {
    const b = v.el.getBoundingClientRect()
    v.dpr = Math.min(2, window.devicePixelRatio || 1)
    v.W = Math.max(1, b.width); v.H = Math.max(1, b.height)
    v.toile.width = Math.round(v.W * v.dpr); v.toile.height = Math.round(v.H * v.dpr)
    v.rayon = parseFloat(getComputedStyle(v.el).borderTopLeftRadius) || 0
  }
  function dessiner(v) {
    const { c, W, H, sc } = v
    const S = Math.min(W, H * 1.05) * 0.94
    const u = fige ? sc.pose : (v.t / sc.periode) % 1
    const t = fige ? sc.pose * sc.periode : v.t
    c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0)
    c.clearRect(0, 0, W, H)
    // coins arrondis de la vitrine : découpés ICI (clip 2D, quasi gratuit)
    // plutôt que par overflow:hidden + border-radius sur la boîte, qui
    // impose au compositeur un masque à chaque image du canvas animé
    // (intégration lanes 2 : galerie 59 → 28-51 i/s sans ce déplacement)
    c.save()
    if (v.rayon) { rrect(c, 0, 0, W, H, v.rayon); c.clip() }
    const e = v.entree.x
    c.globalAlpha = clamp01(e)
    if (e < 0.999) { c.translate(W / 2, H / 2 + (1 - e) * 10); c.scale(0.97 + 0.03 * e, 0.97 + 0.03 * e); c.translate(-W / 2, -H / 2) }
    sc.dessin(c, { W, H, S, cx: W / 2, cy: H / 2, t, u, k: clamp01(v.eveil.x), px: v.px.x, py: v.py.x, lw: Math.max(1, S / 240), C })
    c.globalAlpha = 1
    c.restore()
  }

  let raf = 0, dernier = 0
  function boucle(ts) {
    const dt = dernier ? Math.min(0.064, (ts - dernier) / 1000) : 1 / 60
    dernier = ts
    let actives = 0
    for (const v of vues) {
      if (!v.visible) continue
      actives++
      v.entree.pas(dt); v.eveil.pas(dt); v.px.pas(dt); v.py.pas(dt); v.tempo.pas(dt)
      v.t += dt * v.tempo.x
      dessiner(v)
    }
    raf = actives && !document.hidden ? requestAnimationFrame(boucle) : 0
    if (!raf) dernier = 0
  }
  const lancer = () => { if (!raf && !fige && !document.hidden) { dernier = 0; raf = requestAnimationFrame(boucle) } }

  // éveil : pièce visée par l'horloge ou survolée → tempo + contraste (ressorts)
  const eveiller = (v) => {
    const on = v.survol || v.li.classList.contains('mu-piece--active')
    v.eveil.cible = on ? 1 : 0
    v.tempo.cible = on ? 1.18 : 1
  }
  for (const v of vues) {
    mesurer(v)
    v.el.dataset.etat = fige ? 'statique' : 'pause'
    if (fige) { dessiner(v) }
    eveiller(v)
    if (!fige) {
      new MutationObserver(() => eveiller(v)).observe(v.li, { attributes: true, attributeFilter: ['class'] })
      if (fin) {
        v.li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { v.survol = true; eveiller(v) } })
        v.li.addEventListener('pointerleave', () => { v.survol = false; v.px.cible = 0; v.py.cible = 0; eveiller(v) })
        v.el.addEventListener('pointermove', (e) => {
          if (e.pointerType !== 'mouse') return
          const b = v.el.getBoundingClientRect()
          v.px.cible = ((e.clientX - b.left) / b.width - 0.5) * 2
          v.py.cible = ((e.clientY - b.top) / b.height - 0.5) * 2
        })
        v.el.addEventListener('pointerleave', () => { v.px.cible = 0; v.py.cible = 0 })
      }
    }
    requestAnimationFrame(() => v.toile.classList.add('mu-vignette-toile--pret'))
  }

  const parEl = new Map(vues.map((v) => [v.el, v]))
  const ro = new ResizeObserver((entrees) => { for (const en of entrees) { const v = parEl.get(en.target); if (v) { mesurer(v); dessiner(v) } } })
  vues.forEach((v) => ro.observe(v.el))

  if (fige) return
  const io = new IntersectionObserver((entrees) => {
    for (const en of entrees) {
      const v = parEl.get(en.target)
      if (!v) continue
      v.visible = en.isIntersecting
      if (v.visible && !v.vue) { v.vue = true; v.t = 0; v.entree.cible = 1 }   // le récit de la scène commence quand on la regarde
      v.el.dataset.etat = v.visible ? 'anime' : 'pause'
    }
    lancer()
  }, { rootMargin: '40px 0px' })
  vues.forEach((v) => io.observe(v.el))
  document.addEventListener('visibilitychange', lancer)
}

/* ============================================================
   4. LE BANDEAU DE LA PIÈCE AFFICHÉE (PC) — sous la grande horloge
   La vitrine de la pièce que vise l'horloge, en format bandeau : MÊMES
   scènes que les vitrines du zigzag (SCENES, aucun doublon), relayées à
   chaque changement de pièce, plus une règle des années qui glisse avec
   l'horloge (le millésime au centre, les pièces posées à leur année).
   • changement de pièce : fondu enchaîné ~300 ms, interruptible — chaque
     calque part de son opacité AFFICHÉE (on peut balayer la frise d'un
     bout à l'autre : jamais de saut, au plus 3 calques dessinés) ;
   • la scène entrante reprend son récit au début (t = 0) ;
   • règle : ressort critique vers l'année de l'horloge (#mu-annee) ;
   • boucle rAF seulement si le bandeau est à l'écran (IntersectionObserver)
     et l'onglet visible ; masqué (tablette, mobile, écran bas) = aucun coût ;
   • prefers-reduced-motion : image fixe de la pièce (pose de sa scène),
     redessinée net à chaque changement de pièce — jamais de bandeau mort.
   Lecture seule de la frise : aucun ID ni contrat de musee.js modifié.
   ============================================================ */
const melange = (a, b, k) => { const x = a.split(','), y = b.split(','); return x.map((v, i) => Math.round(lerp(+v, +y[i], k))).join(', ') }
function initBandeau() {
  const el = document.getElementById('mu-bandeau')
  const anneeEl = document.getElementById('mu-annee')
  const legAnnee = document.getElementById('mu-legende-annee')
  if (!el || !anneeEl || !legAnnee || el.querySelector('.mu-bandeau-toile')) return
  const fige = reduit()
  const C = {
    encre: lireRgb('--ink'), encreDouce: lireRgb('--ink-soft'), papier: lireRgb('--paper'), papier2: lireRgb('--paper-2'),
    violet: lireRgb('--accent2'), cyan: lireRgb('--accent'), nuit: lireRgb('--warn'), vert: lireRgb('--ok'), rouge: lireRgb('--ko'),
    texte: lireRgb('--text'), fond: lireRgb('--bg-deep')
  }
  const teinte = { reel: C.encre, nuit: C.nuit, fiction: C.violet }
  const pieces = ((CONFIG.musee && CONFIG.musee.pieces) || []).map((p) => ({ a: Number(p.annee), nature: p.nature })).filter((p) => Number.isFinite(p.a))
  const natureDe = (a) => (pieces.find((p) => p.a === a) || {}).nature || 'reel'

  const toile = document.createElement('canvas')
  toile.className = 'mu-bandeau-toile'
  el.append(toile)
  const c = toile.getContext('2d')
  let W = 1, H = 1, dpr = 1, rayon = 0

  const FONDU = 0.3                      // s : durée du fondu enchaîné
  const REGLE = 26                       // px : hauteur de la règle des années
  let calques = []                       // { sc, annee, t, a, cible }
  const regle = ressort(Number(anneeEl.textContent) || AUJ, 0.45)
  const nuit = ressort(0, 0.35)          // 0 papier → 1 nuit (couleurs de la règle)
  const px = ressort(0, 0.55), py = ressort(0, 0.55)

  function scene(annee) {
    const sc = SCENES[annee]
    if (sc && sc.prep && !sc.pret) { sc.prep(); sc.pret = true }
    return sc
  }
  function montrer(annee) {
    const sc = scene(annee)
    if (!sc) return
    el.dataset.nature = natureDe(annee)
    nuit.cible = el.dataset.nature === 'nuit' ? 1 : 0
    const deja = calques.find((k) => k.annee === annee)
    for (const k of calques) k.cible = 0
    if (deja) deja.cible = 1                                   // retour en plein fondu : il repart de son opacité
    else calques.push({ sc, annee, t: 0, a: fige ? 1 : 0, cible: 1, fiction: natureDe(annee) === 'fiction' })
    if (fige) { calques = calques.filter((k) => k.cible); nuit.x = nuit.cible; return }
    // au plus 3 calques : on lâche le plus effacé
    while (calques.length > 3) {
      let m = 0
      calques.forEach((k, i) => { if (k.cible === 0 && (calques[m].cible === 1 || k.a < calques[m].a)) m = i })
      calques.splice(m, 1)
    }
  }

  function mesurer() {
    const b = el.getBoundingClientRect()
    dpr = Math.min(2, window.devicePixelRatio || 1)
    W = Math.max(1, b.width); H = Math.max(1, b.height)
    toile.width = Math.round(W * dpr); toile.height = Math.round(H * dpr)
    rayon = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
  }

  function dessinerRegle(y0) {
    const n = clamp01(nuit.x)
    const cx = W / 2, pas = Math.max(18, W / 15), an = regle.x
    const base = melange(C.encre, C.texte, n)                // encre sur papier → texte clair sur la nuit
    const col = (alpha, futur) => rgba(futur ? C.violet : base, alpha)
    const yb = y0 + 9
    // filet de séparation scène | règle
    c.fillStyle = col(0.08, false); c.fillRect(0, y0, W, 1)
    const span = Math.ceil(cx / pas) + 1
    c.font = '500 9px ui-monospace, "SF Mono", Menlo, Consolas, monospace'
    c.textAlign = 'center'; c.textBaseline = 'top'
    for (let a = Math.max(MIN, Math.floor(an) - span); a <= Math.min(MAX, Math.ceil(an) + span); a++) {
      const x = cx + (a - an) * pas
      const d = Math.abs(x - cx) / (W / 2)
      if (d > 1) continue
      const f = 1 - d * d                                    // les bords s'effacent
      const rep = a % 10 === 6
      c.fillStyle = col((rep ? 0.7 : 0.34) * f, a > AUJ)
      c.fillRect(Math.round(x), yb - (rep ? 5 : 2.5), 1, rep ? 5 : 2.5)
      if (rep) c.fillText(String(a), x, yb + 3)
    }
    // pièces : un point à leur année (teinte de leur nature)
    for (const p of pieces) {
      const x = cx + (p.a - an) * pas
      const d = Math.abs(x - cx) / (W / 2)
      if (d > 1) continue
      const proche = 1 - clamp01(Math.abs(p.a - an) / 0.8)
      const rgb = p.nature === 'reel' ? base : (teinte[p.nature] || base)
      rond(c, x, yb - 1, 1.8 + proche * 1.4, rgba(rgb, (0.45 + 0.5 * proche) * (1 - d * d)))
    }
    // repère central : l'année de l'horloge
    const fut = an > AUJ + 0.5
    c.beginPath(); c.moveTo(cx - 4, y0 + 1); c.lineTo(cx + 4, y0 + 1); c.lineTo(cx, y0 + 5.5); c.closePath()
    c.fillStyle = fut ? rgba(C.violet, 0.9) : col(0.8, false); c.fill()
  }

  // souvenir de 2046 (fiction) : un voile de papier passe lentement sur la
  // scène et la trame se brouille un instant — le souvenir qui s'efface
  function memoire(Hs, t) {
    const x = ((t / 7) % 1) * (W + W * 0.6) - W * 0.3
    const gr = c.createLinearGradient(x - W * 0.18, 0, x + W * 0.18, 0)
    gr.addColorStop(0, rgba(C.papier, 0)); gr.addColorStop(0.5, rgba(C.papier, 0.55)); gr.addColorStop(1, rgba(C.papier, 0))
    c.fillStyle = gr; c.fillRect(0, 0, W, Hs)
    for (let i = 0; i < 3; i++) {
      const y = ((t * 9 + i * Hs / 3) % Hs)
      c.fillStyle = rgba(C.violet, 0.06); c.fillRect(0, Math.round(y), W, 1)
    }
  }

  function dessiner() {
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, W, H)
    c.save()
    if (rayon) { rrect(c, 0, 0, W, H, rayon); c.clip() }
    const Hs = Math.max(1, H - REGLE)
    c.save(); c.beginPath(); c.rect(0, 0, W, Hs); c.clip()
    const S = Math.min(W, Hs * 1.05) * 0.94
    for (const k of calques) {
      const e = fige ? 1 : doux(k.a)
      if (e <= 0.003) continue
      const u = fige ? k.sc.pose : (k.t / k.sc.periode) % 1
      const t = fige ? k.sc.pose * k.sc.periode : k.t
      c.save()
      c.globalAlpha = e
      if (e < 0.999 && k.cible) { c.translate(W / 2, Hs / 2 + (1 - e) * 6); c.scale(0.985 + 0.015 * e, 0.985 + 0.015 * e); c.translate(-W / 2, -Hs / 2) }
      k.sc.dessin(c, { W, H: Hs, S, cx: W / 2, cy: Hs / 2, t, u, k: 1, px: px.x, py: py.x, lw: Math.max(1, S / 240), C })
      if (k.fiction && !fige) memoire(Hs, t)
      c.restore()
    }
    c.restore()
    dessinerRegle(Hs)
    c.restore()
  }

  let raf = 0, dernier = 0, visible = false
  function boucle(ts) {
    const dt = dernier ? Math.min(0.064, (ts - dernier) / 1000) : 1 / 60
    dernier = ts
    regle.pas(dt); nuit.pas(dt); px.pas(dt); py.pas(dt)
    for (const k of calques) {
      k.t += dt
      const d = dt / FONDU
      k.a = k.cible ? Math.min(1, k.a + d) : Math.max(0, k.a - d)
    }
    calques = calques.filter((k) => k.cible || k.a > 0)
    dessiner()
    raf = visible && !document.hidden ? requestAnimationFrame(boucle) : 0
    if (!raf) dernier = 0
  }
  const lancer = () => { if (!raf && visible && !fige && !document.hidden) { dernier = 0; raf = requestAnimationFrame(boucle) } }
  const poserNet = () => { regle.x = regle.cible; nuit.x = nuit.cible; dessiner() }

  // la frise : changement de pièce (légende) et année affichée (horloge)
  const pieceCourante = () => {
    const a = Number(legAnnee.textContent)
    if (Number.isFinite(a) && !calques.some((k) => k.annee === a && k.cible)) montrer(a)
    if (fige) poserNet()
  }
  const anneeCourante = () => {
    const a = Number(anneeEl.textContent)
    if (!Number.isFinite(a)) return
    regle.cible = a
    if (fige) poserNet()
  }
  new MutationObserver(pieceCourante).observe(legAnnee, { childList: true, characterData: true, subtree: true })
  new MutationObserver(anneeCourante).observe(anneeEl, { childList: true, characterData: true, subtree: true })
  anneeCourante(); regle.x = regle.cible
  pieceCourante(); nuit.x = nuit.cible
  for (const k of calques) k.a = 1                             // première pièce : déjà là (le canvas entre en fondu)

  // parallaxe au survol (souris seulement), comme les vitrines
  if (!fige && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return
      const b = el.getBoundingClientRect()
      px.cible = ((e.clientX - b.left) / b.width - 0.5) * 2
      py.cible = ((e.clientY - b.top) / b.height - 0.5) * 2
    })
    el.addEventListener('pointerleave', () => { px.cible = 0; py.cible = 0 })
  }

  mesurer()
  el.dataset.etat = fige ? 'statique' : 'pause'
  new ResizeObserver(() => { mesurer(); dessiner() }).observe(el)
  dessiner()
  requestAnimationFrame(() => toile.classList.add('mu-bandeau-toile--pret'))
  if (fige) return
  new IntersectionObserver((en) => {
    visible = en.some((e) => e.isIntersecting)
    el.dataset.etat = visible ? 'anime' : 'pause'
    lancer()
  }, { rootMargin: '40px 0px' }).observe(el)
  document.addEventListener('visibilitychange', lancer)
}

let fait = false
export function initAnimationsMusee() {
  if (fait) return
  fait = true
  try { initAnneau() } catch (e) { console.error('[aube] anneau du hall :', e) }
  try { initInclinaison() } catch (e) { console.error('[aube] cartels :', e) }
  try { initVignettes() } catch (e) { console.error('[aube] vitrines des pièces :', e) }
  try { initBandeau() } catch (e) { console.error('[aube] bandeau de la pièce :', e) }
}
