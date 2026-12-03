/* ============================================================
   SECTION 1 — GALERIE COURBÉE (CSS 3D, fond clair)

   Idée géométrique : on se place À L'INTÉRIEUR d'un cylindre
   vertical virtuel de rayon R. Les cartes sont collées sur la
   paroi intérieure et regardent vers l'axe (donc vers nous).
   Résultat : la courbe est CONCAVE — la carte du centre est la
   plus lointaine (petite), celles des bords se rapprochent de
   l'œil (plus grandes) et pivotent vers le centre.

   Tout le texte vient de ctx.config (= CONFIG.galerie).
   Une seule boucle d'animation : on s'abonne au ticker GSAP
   (déjà synchronisé avec Lenis dans main.js), et on se désabonne
   quand la section sort de l'écran (IntersectionObserver).
   ============================================================ */
import '../styles/hero-galerie.css'

const TAU = Math.PI * 2           // un tour complet = 2π radians
const FRAME = 1000 / 60           // durée d'une frame « de référence » (60 fps) en ms

/* Modulo toujours positif : en JS, -1 % 5 vaut -1 (pas 4).
   ((a % n) + n) % n ramène n'importe quel angle dans [0, n[.
   C'est ce qui empêche l'angle de grandir à l'infini. */
const wrap = (a, n) => ((a % n) + n) % n

/* smoothstep : rampe douce de 0 à 1 entre a et b (dérivée nulle
   aux deux bouts → pas de « cassure » visuelle). Sert au fondu
   des cartes qui arrivent au bord du champ de vision. */
function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function initGalerie(el, ctx) {
  const cfg = ctx.config || {}
  const { gsap, lenis, reduit, mobile } = ctx

  /* ---------- 1. DOM (construit depuis la config, aucun texte en dur) ---------- */
  const nb = Math.max(3, Math.min(30, Math.round(cfg.nbCartes || 12)))
  const textes = Array.isArray(cfg.texteCartes) && cfg.texteCartes.length ? cfg.texteCartes : ['']

  el.classList.add('galerie')
  el.textContent = ''

  const entete = document.createElement('header')
  entete.className = 'galerie-entete'

  const kicker = document.createElement('p')
  kicker.className = 'galerie-kicker apparait'
  kicker.textContent = cfg.kicker || ''
  kicker.dataset.t = 'galerie.kicker'   // data-t : bascule FR | EN (lib/langue.js)

  const titre = document.createElement('h1')
  // V4 : le H1 du haut de page n'est PAS animé — lisible dès la 1re frame
  titre.className = 'galerie-titre'
  titre.textContent = cfg.titre || ''
  titre.dataset.t = 'galerie.titre'

  const accroche = document.createElement('p')
  accroche.className = 'galerie-accroche apparait'
  accroche.textContent = cfg.accroche || ''
  accroche.dataset.t = 'galerie.accroche'

  const actions = document.createElement('div')
  actions.className = 'galerie-actions apparait'
  ;(cfg.boutons || []).forEach((b, i) => {
    const a = document.createElement('a')
    a.className = 'galerie-btn ' + (i === 0 ? 'galerie-btn--plein' : 'galerie-btn--verre')
    a.href = b.action || '#'
    a.textContent = b.libelle || ''
    a.dataset.t = `galerie.boutons.${i}.libelle`
    actions.appendChild(a)
  })

  entete.append(kicker, titre, accroche, actions)

  // La scène : « perspective » = distance (px) entre l'œil et le plan de l'écran.
  const scene = document.createElement('div')
  scene.className = 'galerie-scene'
  const anneau = document.createElement('div')          // conteneur preserve-3d
  anneau.className = 'galerie-anneau'
  anneau.setAttribute('role', 'list')
  scene.appendChild(anneau)

  const cartes = []
  for (let i = 0; i < nb; i++) {
    const carte = document.createElement('article')
    carte.className = 'galerie-carte'
    carte.setAttribute('role', 'listitem')

    /* Visuel généré en code : une « aube » qui progresse de carte
       en carte. p ∈ [0,1] = avancement du lever de soleil.
       - le soleil monte (de sous l'horizon à haut dans le ciel)
       - le ciel s'éclaircit (plus de violet puis d'or mélangé au noir)
       Les pourcentages alimentent des color-mix() dans le CSS :
       aucune couleur nouvelle, que des mélanges de variables. */
    const p = nb > 1 ? i / (nb - 1) : 0
    carte.style.setProperty('--soleil-y', `${Math.round(92 - p * 62)}%`)
    carte.style.setProperty('--ciel', `${Math.round(8 + p * 46)}%`)
    carte.style.setProperty('--or', `${Math.round(10 + p * 50)}%`)

    const visuel = document.createElement('div')
    visuel.className = 'galerie-visuel'
    visuel.setAttribute('aria-hidden', 'true')

    const legende = document.createElement('div')
    legende.className = 'galerie-legende'
    const num = document.createElement('span')
    num.className = 'galerie-num'
    num.textContent = `${String(i + 1).padStart(2, '0')} / ${String(nb).padStart(2, '0')}`
    const nom = document.createElement('span')
    nom.className = 'galerie-nom'
    nom.textContent = textes[i % textes.length]
    if (textes === cfg.texteCartes) nom.dataset.t = `galerie.texteCartes.${i % textes.length}`   // bascule FR | EN
    legende.append(num, nom)

    carte.append(visuel, legende)
    anneau.appendChild(carte)
    cartes.push({ el: carte, theta: (i / nb) * TAU })   // θ = i / nb · 2π (spec)
  }

  el.append(entete, scene)

  /* ---------- 2. Géométrie (recalculée au redimensionnement) ----------
     R  : rayon du cylindre.
     P  : perspective CSS. Avec P = 0,9·R, la carte du centre
          (profondeur z = -R) est vue à l'échelle P/(P+R) ≈ 0,47
          et une carte à 75° (z ≈ -0,26·R) à ≈ 0,78 : les bords
          sont bien ~1,7× plus grands que le centre.
     Largeur des cartes : la corde entre deux cartes voisines vaut
          2·R·sin(π/nb) (géométrie du polygone régulier inscrit).
          On prend 78 % de cette corde → il reste toujours un
          interstice, quel que soit nb ou l'écran. */
  let R = 800, P = 720, pxParRadian = 400
  function mesurer() {
    const w = el.clientWidth || innerWidth
    const hScene = scene.clientHeight || innerHeight * 0.6
    R = Math.min(1400, Math.max(mobile ? 420 : 520, w * 0.8))
    P = R * 0.9
    const largeur = 2 * R * Math.sin(Math.PI / nb) * 0.78
    // hauteur limitée : une carte de bord (échelle ~0,85) doit tenir dans la scène
    const hauteur = Math.min(largeur * 1.34, hScene * 0.95)
    scene.style.setProperty('--perspective', `${P.toFixed(0)}px`)
    anneau.style.setProperty('--carte-l', `${largeur.toFixed(1)}px`)
    anneau.style.setProperty('--carte-h', `${hauteur.toFixed(1)}px`)
    /* Conversion glisser → rotation : près du centre, un arc de
       1 radian mesure R px dans l'espace 3D, réduit à l'écran par
       l'échelle de perspective ≈ P/(P+R). Le doigt et la carte
       centrale bougent alors ensemble (manipulation directe 1:1). */
    pxParRadian = R * (P / (P + R))
  }

  /* ---------- 3. Placement 3D de chaque carte ----------
     Pour une carte d'angle φ = θ + angle (angle = rotation globale) :
       x = R·sin φ          (gauche/droite sur le cercle)
       z = -R·cos φ         (profondeur : φ=0 → z=-R, tout au fond)
     puis rotateY(-φ) : la normale de la carte (0,0,1) devient
     (-sin φ, cos φ), c'est-à-dire qu'elle pointe vers l'axe du
     cylindre → les cartes des bords s'inclinent vers le centre.
     Les cartes « derrière nous » (cos φ < cos 82°) sont masquées :
     sinon elles passeraient derrière l'œil et seraient projetées
     à l'envers par le navigateur. */
  const COS_MAX = Math.cos((82 * Math.PI) / 180)
  const COS_FONDU = Math.cos((62 * Math.PI) / 180)
  let angle = 0

  function placer() {
    for (const c of cartes) {
      const phi = c.theta + angle
      const cos = Math.cos(phi)
      if (cos < COS_MAX) {
        if (!c.cachee) { c.el.style.visibility = 'hidden'; c.cachee = true }
        continue
      }
      if (c.cachee) { c.el.style.visibility = ''; c.cachee = false }
      const x = R * Math.sin(phi)
      const z = -R * cos
      c.el.style.transform =
        `translate(-50%, -50%) translate3d(${x.toFixed(2)}px, 0, ${z.toFixed(2)}px) rotateY(${(-phi).toFixed(4)}rad)`
      // fondu doux entre 62° et 82° : les cartes « naissent » au bord
      c.el.style.opacity = smoothstep(COS_MAX, COS_FONDU, cos).toFixed(3)
    }
  }

  /* ---------- 4. Physique du défilement ----------
     v      : vitesse angulaire actuelle, en radians PAR FRAME de 60 fps.
     vCible : vitesse vers laquelle on revient (auto-défilement).
     config.vitesseBase est interprétée en DEGRÉS par frame :
     0,12°/frame × 60 = 7,2°/s → un tour complet en 50 s (lent).

     Retour vers la cible (amortissement 0,95) :
       v ← vCible + (v - vCible) · 0,95^(dt/FRAME)
     L'écart à la cible est multiplié par 0,95 à chaque frame de
     référence : décroissance exponentielle. L'exposant dt/FRAME
     rend le résultat identique à 30, 60 ou 120 fps (0,95² sur une
     frame deux fois plus longue = même chose que deux frames). */
  const vBase = ((cfg.vitesseBase ?? 0.12) * Math.PI) / 180
  let v = reduit ? 0 : vBase
  let survol = false          // une carte est survolée → ralentir (×0,35)
  let boostScroll = 0         // contribution de la molette / du scroll Lenis

  /* ---------- 5. Glisser (Pointer Events + capture) ---------- */
  let saisie = null           // { id, x0, y0, xPrec, actif, hist: [{t, a}] }

  function onDown(e) {
    if (reduit || e.button > 0) return
    saisie = { id: e.pointerId, x0: e.clientX, y0: e.clientY, xPrec: e.clientX, actif: false, hist: [] }
    scene.classList.add('presse')      // retour visuel IMMÉDIAT au pointer-down (skill §1)
  }

  function onMove(e) {
    if (!saisie || e.pointerId !== saisie.id) return
    const dx = e.clientX - saisie.x0
    const dy = e.clientY - saisie.y0
    if (!saisie.actif) {
      /* Hystérésis de 8 px : on n'engage le glisser horizontal que
         si l'intention est claire (|dx| > |dy|). Sinon on laisse le
         navigateur faire défiler la page verticalement (touch-action: pan-y). */
      if (Math.hypot(dx, dy) < 8) return
      if (Math.abs(dy) > Math.abs(dx)) { relacher(); return }
      saisie.actif = true
      saisie.xPrec = e.clientX           // pas de saut : on part d'ici
      scene.setPointerCapture(e.pointerId)
      scene.classList.add('glisse')
    }
    // 1:1 : chaque pixel du doigt = 1/pxParRadian radian de rotation
    angle = wrap(angle + (e.clientX - saisie.xPrec) / pxParRadian, TAU)
    saisie.xPrec = e.clientX
    v = 0                                // pendant la saisie, c'est le doigt qui commande
    const t = performance.now()
    saisie.hist.push({ t, a: e.clientX })
    // on ne garde que les ~100 dernières ms : la vitesse « au lâcher »
    while (saisie.hist.length > 2 && t - saisie.hist[0].t > 100) saisie.hist.shift()
    placer()
  }

  function onUp(e) {
    if (!saisie || e.pointerId !== saisie.id) return
    if (saisie.actif) {
      /* Passage de relais de vitesse (skill §5) : la galerie repart
         EXACTEMENT à la vitesse du doigt.
         vitesse doigt (px/ms) = Δx / Δt sur l'historique récent
         → en rad/frame : ÷ pxParRadian × FRAME.
         Ensuite l'amortissement 0,95 la ramène doucement vers vCible
         (= inertie, comme un disque qu'on a lancé). */
      const h = saisie.hist
      if (h.length >= 2) {
        const dt = h[h.length - 1].t - h[0].t
        if (dt > 0 && performance.now() - h[h.length - 1].t < 80) {
          v = ((h[h.length - 1].a - h[0].a) / dt / pxParRadian) * FRAME
          v = Math.max(-0.12, Math.min(0.12, v))   // borne : ~7°/frame max
        }
      }
    }
    relacher()
  }

  function relacher() {
    if (saisie && scene.hasPointerCapture?.(saisie.id)) scene.releasePointerCapture(saisie.id)
    saisie = null
    scene.classList.remove('presse', 'glisse')
  }

  scene.addEventListener('pointerdown', onDown)
  scene.addEventListener('pointermove', onMove)
  scene.addEventListener('pointerup', onUp)
  scene.addEventListener('pointercancel', relacher)   // le navigateur a pris la main (scroll vertical)

  /* ---------- 6. Survol : éclaircir + ralentir ----------
     Uniquement souris/stylet (pas tactile : un « survol » au doigt
     resterait collé après le toucher). */
  function onEnter(e) {
    if (e.pointerType !== 'mouse') return
    survol = true
    e.currentTarget.classList.add('survol')
  }
  function onLeave(e) {
    survol = false
    e.currentTarget.classList.remove('survol')
  }
  cartes.forEach((c) => {
    c.el.addEventListener('pointerenter', onEnter)
    c.el.addEventListener('pointerleave', onLeave)
  })

  /* ---------- 7. Le scroll Lenis accélère la galerie ----------
     lenis.velocity ≈ px parcourus par frame (signé : négatif en remontant).
     On convertit en petite vitesse angulaire, bornée, puis elle
     s'éteint toute seule (×0,9 par frame dans tick). */
  let visible = false
  function onScroll(l) {
    if (!visible || reduit) return
    const vel = (l && typeof l.velocity === 'number') ? l.velocity : 0
    boostScroll = Math.max(-0.05, Math.min(0.05, vel * 0.0012))
  }
  const desabonnerScroll = lenis && !reduit ? lenis.on('scroll', onScroll) : null

  /* ---------- 8. Boucle (ticker GSAP = la boucle rAF unique du site) ---------- */
  function tick(_temps, deltaMs) {
    const dt = Math.min(deltaMs || FRAME, 64)       // garde-fou après un onglet en veille
    const k = dt / FRAME
    if (!saisie || !saisie.actif) {
      const vCible = vBase * (survol ? 0.35 : 1) + boostScroll
      v = vCible + (v - vCible) * Math.pow(0.95, k)
      angle = wrap(angle + v * k, TAU)
      placer()
    }
    boostScroll *= Math.pow(0.9, k)
  }

  /* ---------- 9. Pause hors écran ---------- */
  let abonne = false
  const io = new IntersectionObserver(([entree]) => {
    visible = entree.isIntersecting
    if (visible) {
      el.querySelectorAll('.apparait').forEach((n) => n.classList.add('dedans'))
      if (!reduit && !abonne) { gsap.ticker.add(tick); abonne = true }
    } else if (abonne) {
      gsap.ticker.remove(tick); abonne = false
      relacher()
    }
  }, { threshold: 0 })
  io.observe(el)

  /* ---------- 10. Boutons : défilement doux vers l'ancre ---------- */
  function onClicBouton(e) {
    const href = e.currentTarget.getAttribute('href') || ''
    if (!href.startsWith('#') || href.length < 2) return
    const cible = document.querySelector(href)
    if (!cible || !lenis) return
    e.preventDefault()
    lenis.scrollTo(cible, reduit ? { immediate: true } : { duration: 1.2 })
  }
  const liens = [...actions.querySelectorAll('a')]
  liens.forEach((a) => a.addEventListener('click', onClicBouton))

  /* ---------- 11. Redimensionnement ---------- */
  const ro = new ResizeObserver(() => { mesurer(); placer() })
  ro.observe(el)

  // état initial : en mode réduit, arc statique centré (carte 0 au fond, face à nous)
  mesurer()
  placer()

  return {
    destroy() {
      if (abonne) gsap.ticker.remove(tick)
      io.disconnect()
      ro.disconnect()
      if (typeof desabonnerScroll === 'function') desabonnerScroll()
      else if (lenis && lenis.off) lenis.off('scroll', onScroll)
      scene.removeEventListener('pointerdown', onDown)
      scene.removeEventListener('pointermove', onMove)
      scene.removeEventListener('pointerup', onUp)
      scene.removeEventListener('pointercancel', relacher)
      cartes.forEach((c) => {
        c.el.removeEventListener('pointerenter', onEnter)
        c.el.removeEventListener('pointerleave', onLeave)
      })
      liens.forEach((a) => a.removeEventListener('click', onClicBouton))
    },
    initiales() {
      // la typo display doit être prête avant de mesurer finement
      return document.fonts && document.fonts.ready ? [document.fonts.ready.then(() => { mesurer(); placer() })] : []
    }
  }
}
