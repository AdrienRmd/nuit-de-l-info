/* ============================================================
   MUSÉE — vie de la signalétique (commun.js → initMusee, toutes pages).
   • Exposition éphémère : état « ouvre à / ouvert / terminée » calculé
     depuis CONFIG.site.debut/fin, FR | EN (aube:langue).
   • Grande horloge 2006 → 2046 (accueil, #mu-horloge) — animation
     signature, skill apple-design :
     – ressort rAF (réponse + amortissement, pas de durée), parti TOUJOURS
       de la valeur affichée → interruptible à tout instant ;
     – poignée : glisser 1:1 (pointer capture, décalage de prise respecté),
       vitesse relevée → projection de l'élan (d = 0,998) → atterrit sur la
       pièce la plus proche du point projeté, vitesse transmise au ressort ;
     – clavier (role=slider) : flèches ±1 an, Page ± pièce, Début/Fin ;
     – défilement : la pièce au centre de l'écran devient la cible ;
     – à l'arrivée : le voyage 2026 → 2046 puis le retour en 2026
       (le récit du sujet), annulé dès la première interaction.
   • prefers-reduced-motion : aucune trajectoire, valeurs posées net,
     pas de voyage automatique.
   Zéro dépendance.
   ============================================================ */
import { CONFIG } from '../config.js'
import { texte } from './langue.js'

const reduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------- exposition éphémère ---------- */
function initEphemere() {
  const els = [...document.querySelectorAll('[data-mu-ephemere]')]
  if (!els.length || !CONFIG.site) return
  const DEBUT = new Date(CONFIG.site.debut).getTime()
  const FIN = new Date(CONFIG.site.fin).getTime()
  const maj = () => {
    const n = Date.now()
    const etat = n < DEBUT ? 'avant' : n < FIN ? 'pendant' : 'apres'
    const v = texte(`musee.ephemere.etats.${etat}`)
    for (const el of els) {
      el.dataset.etat = etat
      const s = el.querySelector('[data-mu-etat]')
      if (s && typeof v === 'string' && s.textContent !== v) s.textContent = v
    }
  }
  maj()
  setInterval(maj, 30000)
  document.addEventListener('aube:langue', maj)
}

/* ---------- ressort (Apple : réponse en s, amortissement 1 = critique) ---------- */
function ressort() {
  return {
    x: 2026, v: 0, cible: 2026, reponse: 0.5, amorti: 1,
    pas(dt) {
      const k = Math.pow((2 * Math.PI) / this.reponse, 2)
      const c = (4 * Math.PI * this.amorti) / this.reponse
      // sous-pas fixes : stable même si une frame tarde
      let reste = Math.min(dt, 0.064)
      while (reste > 0) {
        const h = Math.min(reste, 1 / 240)
        const a = -k * (this.x - this.cible) - c * this.v
        this.v += a * h
        this.x += this.v * h
        reste -= h
      }
      return Math.abs(this.x - this.cible) < 0.004 && Math.abs(this.v) < 0.02
    }
  }
}

/* projection de l'élan (Apple, Designing Fluid Interfaces) — px/s → px */
const projeter = (v, d = 0.998) => (v / 1000) * d / (1 - d)

function initHorloge() {
  const racine = document.getElementById('mu-horloge')
  const frise = document.getElementById('mu-frise')
  const poignee = document.getElementById('mu-poignee')
  if (!racine || !frise || !poignee) return
  const anneeEl = document.getElementById('mu-annee')
  const rempli = document.getElementById('mu-frise-rempli')
  const leg = document.getElementById('mu-legende')
  const legAnnee = document.getElementById('mu-legende-annee')
  const legNature = document.getElementById('mu-legende-nature')
  const legTitre = document.getElementById('mu-legende-titre')
  const cartes = [...document.querySelectorAll('#mu-pieces .mu-piece')]
  const pieces = (CONFIG.musee && CONFIG.musee.pieces) || []
  const ANNEES = pieces.map((p) => Number(p.annee))
  const MIN = 2006, MAX = 2046, AUJ = 2026

  const r = ressort()
  let largeur = frise.clientWidth || 1
  let raf = 0, dernier = 0
  let pieceAffichee = -1, anneeAffichee = AUJ
  let interagi = false          // la première interaction annule le voyage auto
  let voyage = 0                // 0 aucun, 1 aller, 2 retour
  let minuteVoyage = 0

  const proche = (a) => {
    let best = 0, d = Infinity
    ANNEES.forEach((y, i) => { const e = Math.abs(y - a); if (e < d) { d = e; best = i } })
    return best
  }

  function legende(i) {
    if (i === pieceAffichee || !pieces[i]) return
    pieceAffichee = i
    const p = pieces[i]
    const ecrire = () => {
      leg.dataset.nature = p.nature
      legAnnee.textContent = String(p.annee)
      legNature.className = `mu-nature mu-nature--${p.nature}`
      legNature.dataset.t = `musee.natures.${p.nature}`
      legNature.textContent = texte(legNature.dataset.t)
      legTitre.dataset.t = `musee.pieces.${i}.titre`
      legTitre.textContent = texte(legTitre.dataset.t)
    }
    cartes.forEach((c, j) => c.classList.toggle('mu-piece--active', j === i))
    if (reduit()) { ecrire(); return }
    // fondu enchaîné court, relancé proprement même en plein vol
    leg.classList.remove('mu-legende--change')
    void leg.offsetWidth
    ecrire()
    leg.classList.add('mu-legende--change')
  }

  function rendre() {
    const x = Math.min(MAX + 1.5, Math.max(MIN - 1.5, r.x))   // léger dépassement visible (rebond)
    const p = (x - MIN) / (MAX - MIN)
    poignee.style.transform = `translateX(${(p * largeur).toFixed(2)}px)`
    // dévoile le dégradé fixe (réel encre | futur violet) jusqu'à l'année affichée
    rempli.style.clipPath = `inset(0 ${((1 - Math.min(1, Math.max(0, p))) * 100).toFixed(2)}% 0 0)`
    const a = Math.round(Math.min(MAX, Math.max(MIN, x)))
    if (a !== anneeAffichee) {
      anneeAffichee = a
      anneeEl.textContent = String(a)
      racine.dataset.futur = String(a > AUJ)
      poignee.setAttribute('aria-valuenow', String(a))
    }
    const i = proche(x)
    legende(i)
    const val = texte('musee.hall.horloge.valeur')
    if (typeof val === 'string') poignee.setAttribute('aria-valuetext', val.replace('{annee}', String(a)).replace('{titre}', texte(`musee.pieces.${i}.titre`)))
  }

  function boucle(t) {
    const dt = dernier ? (t - dernier) / 1000 : 1 / 60
    dernier = t
    const fini = r.pas(dt)
    if (fini) { r.x = r.cible; r.v = 0 }
    rendre()
    if (fini) { raf = 0; dernier = 0; arrive(); return }
    raf = requestAnimationFrame(boucle)
  }
  function lancer() { if (!raf) { dernier = 0; raf = requestAnimationFrame(boucle) } }
  function stopper() { if (raf) cancelAnimationFrame(raf); raf = 0; dernier = 0 }

  /* vers une cible : le ressort repart de la valeur ET de la vitesse affichées */
  function aller(cible, { reponse = 0.55, amorti = 1, vitesse } = {}) {
    r.cible = Math.min(MAX, Math.max(MIN, cible))
    r.reponse = reponse
    r.amorti = amorti
    if (vitesse !== undefined) r.v = vitesse
    if (reduit()) { stopper(); r.x = r.cible; r.v = 0; rendre(); return }
    lancer()
  }

  function interrompre() {
    interagi = true
    voyage = 0
    clearTimeout(minuteVoyage)
  }
  // retour du voyage : vers la pièce au centre de l'écran, sinon « aujourd'hui »
  let carteCentre = null
  function arrive() {
    if (voyage === 1) {
      minuteVoyage = setTimeout(() => {
        if (voyage !== 1) return
        voyage = 2
        const a = carteCentre ? Number(carteCentre.dataset.annee) : AUJ
        aller(Number.isFinite(a) ? a : AUJ, { reponse: 1.6 })
      }, 1100)
    } else if (voyage === 2) voyage = 0
  }

  /* ---------- glisser la poignée (ou presser la piste) ---------- */
  let prise = null   // { id, decalage, hist: [{t, x}] }
  const anneeDe = (clientX) => {
    const b = frise.getBoundingClientRect()
    return MIN + ((clientX - b.left) / (b.width || 1)) * (MAX - MIN)
  }
  frise.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    interrompre()
    frise.setPointerCapture(e.pointerId)
    const surPoignee = poignee.contains(e.target)
    // prise sur la poignée : on garde le décalage (pas de saut au centre)
    const decalage = surPoignee ? anneeDe(e.clientX) - r.x : 0
    prise = { id: e.pointerId, decalage, hist: [{ t: e.timeStamp, x: anneeDe(e.clientX) - decalage }], piste: !surPoignee }
    racine.classList.add('mu-horloge--prise')
    poignee.focus({ preventScroll: true })
    if (!surPoignee) aller(anneeDe(e.clientX), { reponse: 0.22 })   // piste : la poignée vient au doigt
    else { stopper(); r.v = 0 }
    e.preventDefault()
  })
  frise.addEventListener('pointermove', (e) => {
    if (!prise || e.pointerId !== prise.id) return
    const x = anneeDe(e.clientX) - prise.decalage
    prise.hist.push({ t: e.timeStamp, x })
    if (prise.hist.length > 6) prise.hist.shift()
    if (prise.piste) { r.cible = Math.min(MAX, Math.max(MIN, x)); lancer(); return }
    // 1:1 ; au-delà des bornes : élastique (rubber-band)
    const borne = x < MIN ? MIN : x > MAX ? MAX : x
    const dep = x - borne
    r.x = borne + (dep * 2 * 0.55) / (2 + 0.55 * Math.abs(dep))   // résistance croissante, plafonnée à ~2 ans
    r.cible = r.x
    rendre()
  })
  const lacher = (e) => {
    if (!prise || e.pointerId !== prise.id) return
    const h = prise.hist
    const a = h[0], b = h[h.length - 1]
    const dt = (b.t - a.t) / 1000
    const v = dt > 0.008 && e.timeStamp - b.t < 90 ? (b.x - a.x) / dt : 0    // ans / s
    prise = null
    racine.classList.remove('mu-horloge--prise')
    const pxAn = largeur / (MAX - MIN)
    const fin = r.x + projeter(v * pxAn) / pxAn
    const i = proche(fin)
    // élan franc ou proche d'une pièce → la pièce ; sinon l'année entière la plus proche
    const cible = Math.abs(v) > 3 || Math.abs(ANNEES[i] - fin) < 1.2 ? ANNEES[i] : Math.round(fin)
    aller(cible, { reponse: 0.42, amorti: Math.abs(v) > 3 ? 0.8 : 1, vitesse: v })
  }
  frise.addEventListener('pointerup', lacher)
  frise.addEventListener('pointercancel', lacher)
  frise.addEventListener('lostpointercapture', lacher)

  /* ---------- clavier (slider ARIA) ---------- */
  poignee.addEventListener('keydown', (e) => {
    const cur = Math.round(r.cible)
    let c = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') c = cur + 1
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') c = cur - 1
    else if (e.key === 'PageUp') c = ANNEES.find((y) => y > cur) ?? MAX
    else if (e.key === 'PageDown') c = [...ANNEES].reverse().find((y) => y < cur) ?? MIN
    else if (e.key === 'Home') c = MIN
    else if (e.key === 'End') c = MAX
    if (c === null) return
    e.preventDefault()
    interrompre()
    aller(c, { reponse: 0.35 })
  })

  /* ---------- pièces : la pièce au centre de l'écran devient la cible ---------- */
  // geste explicite (clic, focus) : interrompt le voyage ; défilement : le suit
  const viser = (carte, explicite) => {
    const a = Number(carte.dataset.annee)
    if (!Number.isFinite(a) || prise) return
    if (explicite) interrompre()
    else if (voyage === 1) return   // aller : le défilement ne fait que viser le retour (carteCentre)
    // retour en vol : on réoriente le même ressort (vitesse conservée) vers la
    // pièce au centre, sinon l'horloge finirait sur une année périmée
    aller(a, { reponse: voyage === 2 ? 1.6 : 0.6 })
  }
  if ('IntersectionObserver' in window && cartes.length) {
    const io = new IntersectionObserver((entrees) => {
      entrees.forEach((en) => {
        if (!en.isIntersecting) return
        carteCentre = en.target
        viser(en.target, false)
      })
    }, { rootMargin: '-46% 0px -46% 0px', threshold: 0 })
    cartes.forEach((c) => io.observe(c))
  }
  cartes.forEach((c) => {
    c.addEventListener('click', () => viser(c, true))
    c.addEventListener('focusin', () => viser(c, true))
  })

  /* ---------- voyage d'arrivée : 2026 → 2046, puis retour en 2026 ---------- */
  if (!reduit() && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entrees) => {
      if (!entrees.some((en) => en.isIntersecting)) return
      io.disconnect()
      if (interagi) return
      minuteVoyage = setTimeout(() => {
        if (interagi) return
        voyage = 1
        aller(MAX, { reponse: 2.2 })
      }, 450)
    }, { threshold: 0.6 })
    io.observe(frise)
  }

  /* ---------- mesures, langue ---------- */
  const mesurer = () => { largeur = frise.clientWidth || 1; rendre() }
  if ('ResizeObserver' in window) new ResizeObserver(mesurer).observe(frise)
  else addEventListener('resize', mesurer, { passive: true })
  document.addEventListener('aube:langue', () => { pieceAffichee = -1; rendre() })
  r.x = r.cible = AUJ
  mesurer()
}

/* enseigne : le trait 2006 → 2046 se trace une fois, à l'arrivée dans le hall */
function initHall() {
  const hall = document.getElementById('mu-hall')
  if (!hall) return
  if (!('IntersectionObserver' in window)) { hall.classList.add('mu-vu'); return }
  const io = new IntersectionObserver((en) => {
    if (en.some((e) => e.isIntersecting)) { hall.classList.add('mu-vu'); io.disconnect() }
  }, { threshold: 0.15 })
  io.observe(hall)
}

/* animations du hall (anneau du temps, cartels inclinables) : module
   chargé À LA DEMANDE quand le hall approche de l'écran, après le
   premier rendu → zéro coût sur le premier écran et sur les autres pages */
function chargerAnimations() {
  const hall = document.getElementById('mu-hall')
  if (!hall) return
  const charger = () => import('./musee-anim.js').then((m) => m.initAnimationsMusee()).catch((e) => console.error('[aube] animations du musée :', e))
  if (!('IntersectionObserver' in window)) { charger(); return }
  const io = new IntersectionObserver((en) => {
    if (!en.some((e) => e.isIntersecting)) return
    io.disconnect()
    ;(window.requestIdleCallback || ((f) => setTimeout(f, 1)))(charger, { timeout: 600 })
  }, { rootMargin: '400px 0px' })
  // après la première image : le hall peut être visible dès le chargement
  requestAnimationFrame(() => setTimeout(() => io.observe(hall), 0))
}

let fait = false
export function initMusee() {
  if (fait) return
  fait = true
  try { initEphemere(); initHall(); initHorloge() } catch (e) { console.error('[aube] musée :', e) }
  chargerAnimations()
}
