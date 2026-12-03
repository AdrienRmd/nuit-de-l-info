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
   Couleurs : variables CSS (--ink, --ink-soft, --accent2, --warn,
   --accent) lues au montage. Zéro dépendance.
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

let fait = false
export function initAnimationsMusee() {
  if (fait) return
  fait = true
  try { initAnneau() } catch (e) { console.error('[aube] anneau du hall :', e) }
  try { initInclinaison() } catch (e) { console.error('[aube] cartels :', e) }
}
