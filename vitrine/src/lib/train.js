/* ============================================================
   TRAIN — la frise des 5 événements devient une voie (page traversée).
   • Décor seul : le conteneur .trv-voie est aria-hidden ; l'état courant
     reste porté par les boutons (aria-current="step", .est-fait).
   • Convoi « Shuttle » (motrice à chaque bout, matériau translucide) qui
     glisse d'une gare à l'autre sur un RESSORT rAF (skill apple-design §3-4) :
     amortissement 1.0, réponse 0.5 s ; toute nouvelle cible repart de la
     position ET de la vitesse courantes (interruptible, pas de « mur »).
   • X et Y sont deux ressorts indépendants (§3) : Y suit le profil de la voie,
     ce qui fait monter le convoi sur la voie d'évitement quand l'ordre
     saute (aiguillage visible : saut de 2 gares ou plus, ou marche arrière).
   • Travelling : pendant le trajet, la frise (premier plan) et la voie
     (plan moyen) glissent légèrement à l'opposé de la vitesse (parallaxe),
     et reviennent à 0 à l'arrêt (transform seul → CLS nul).
   • Économie : rAF seulement pendant un trajet, et seulement si la voie est
     visible (IntersectionObserver + mesure au changement) ; sinon le convoi est posé à sa gare.
   • Lumières (03/12) : phare + faisceau devant la motrice de tête, feux de
     gabarit cyan en alternance (~3 Hz) pendant la marche, halo des phares
     qui court sur les rails (intensité ∝ vitesse), baies éclairées.
   • prefers-reduced-motion : pas de convoi ni de travelling ; les gares
     s'allument en fondu (CSS). Zéro dépendance, couleurs = variables.css.
   ============================================================ */

const SVG = 'http://www.w3.org/2000/svg'
const ZETA = 1          // amortissement critique : pas de dépassement
const REPONSE = 0.5     // s — un train démarre et freine en douceur (déplacement Apple : 0.4)
const REPONSE_Y = 0.16  // s — le convoi épouse la voie
const RAMPE = 46        // px — longueur minimale d'un aiguillage (allongée au gabarit du convoi)
const ECART = 3         // px — demi-écartement des rails

const lisse = (u) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t) }

export function initTrain({ voie, etapes, liste, etat }) {
  if (!voie || !etapes.length) return { maj() {} }
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')

  /* ---------- construction (tout en absolu : aucune reprise de mise en page) ---------- */
  voie.innerHTML = `<div class="trv-voie-plan">
    <svg class="trv-voie-svg" focusable="false">
      <path class="trv-traverses"/>
      <path class="trv-rail"/><path class="trv-rail"/>
      <g class="trv-evitement"><path class="trv-traverses"/><path class="trv-rail"/><path class="trv-rail"/></g>
    </svg>
    <span class="trv-signal"></span><span class="trv-signal"></span>
    ${etapes.map(() => '<span class="trv-gare"></span>').join('')}
    <span class="trv-halo"></span>
    <div class="trv-convoi">
      <span class="trv-caisse trv-caisse--motrice"></span><span class="trv-caisse"></span><span class="trv-caisse"></span><span class="trv-caisse trv-caisse--motrice"></span>
    </div>
  </div>`
  const plan = voie.querySelector('.trv-voie-plan')
  const svg = voie.querySelector('svg')
  const [travPrinc, railP1, railP2] = svg.querySelectorAll(':scope > path')
  const evit = svg.querySelector('.trv-evitement')
  const [travEvit, railE1, railE2] = evit.querySelectorAll('path')
  const signaux = [...voie.querySelectorAll('.trv-signal')]
  const gares = [...voie.querySelectorAll('.trv-gare')]
  const convoi = voie.querySelector('.trv-convoi')
  const halo = voie.querySelector('.trv-halo')   // feu de voie : reflet des phares sur les rails, ∝ vitesse
  const caisses = [...convoi.children]
  convoi.dataset.sens = 'avant'

  /* ---------- géométrie ---------- */
  let W = 0, H = 0, yRail = 0, yEvit = 0, demi = 40, rampe = RAMPE
  let centres = []   // centre de chaque caisse, relatif au centre du convoi
  let xs = []        // x des gares
  function mesurer() {
    const r = voie.getBoundingClientRect()
    W = r.width; H = r.height
    yRail = Math.round(H * 0.68); yEvit = Math.round(H * 0.24)
    demi = (convoi.offsetWidth || 80) / 2
    rampe = Math.max(RAMPE, demi * 1.5)
    centres = caisses.map((c) => c.offsetLeft + c.offsetWidth / 2 - demi)
    const cartes = etapes.map((b) => b.getBoundingClientRect())
    const uneLigne = cartes.every((c) => Math.abs(c.top - cartes[0].top) < 2)
    if (uneLigne) xs = cartes.map((c) => c.left + c.width / 2 - r.left)
    else {   // cartes empilées (mobile) : gares régulières, dépôt à gauche
      const d = demi * 2 + 10
      xs = etapes.map((_, i) => d + (i + 0.5) * (W - d) / etapes.length)
    }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
    const ligne = (dy) => `M0 ${yRail + dy}H${W}`
    travPrinc.setAttribute('d', ligne(0))
    railP1.setAttribute('d', ligne(-ECART)); railP2.setAttribute('d', ligne(ECART))
    gares.forEach((g, i) => { g.style.transform = `translate3d(${xs[i]}px, ${yRail}px, 0)` })
    if (route.evit) tracerEvitement()
  }
  const depot = () => demi + 2
  const xIndex = (i) => (i < 0 ? depot() : xs[i])

  /* ---------- itinéraire : voie principale ou évitement ---------- */
  const route = { evit: false, xa: 0, xb: 0 }
  // profil : 0 = voie principale, 1 = voie d'évitement
  function profil(x) {
    if (!route.evit) return 0
    const r = Math.min(rampe, Math.abs(route.xb - route.xa) / 3)
    return lisse(Math.abs(x - route.xa) / r) * lisse(Math.abs(route.xb - x) / r) *
      ((x - route.xa) * (route.xb - x) >= 0 ? 1 : 0)
  }
  const yDe = (x) => yRail + (yEvit - yRail) * profil(x)
  function tracerEvitement() {
    const a = Math.min(route.xa, route.xb), b = Math.max(route.xa, route.xb)
    const pts = (dy) => {
      let d = ''
      for (let x = a; x <= b + 0.1; x += 3) d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${(yDe(x) + dy * (1 - 0.15 * Math.sin(Math.PI * profil(x)))).toFixed(1)}`
      return d
    }
    travEvit.setAttribute('d', pts(0)); railE1.setAttribute('d', pts(-ECART)); railE2.setAttribute('d', pts(ECART))
    const L = Math.max(1, railE1.getTotalLength ? railE1.getTotalLength() : b - a)
    evit.style.setProperty('--long', L.toFixed(0))
    signaux[0].style.transform = `translate3d(${route.xa}px, ${yRail}px, 0)`
    signaux[1].style.transform = `translate3d(${route.xb}px, ${yRail}px, 0)`
  }
  function ouvrirEvitement(xa, xb) {
    route.evit = true; route.xa = xa; route.xb = xb
    voie.classList.remove('trv-voie--aiguillage')
    tracerEvitement()
    void evit.getBoundingClientRect()          // le tracé part de 0
    voie.classList.add('trv-voie--aiguillage')
  }
  function fermerEvitement() {
    route.evit = false
    voie.classList.remove('trv-voie--aiguillage')
  }

  /* ---------- ressorts ---------- */
  let x = 0, v = 0, cible = 0
  let y = 0, vy = 0
  let anim = 0, prec = 0, visible = true, sens = 1
  // au moment d'un changement (rare), on mesure : l'observateur est asynchrone et un clic
  // sur une carte vient souvent de faire défiler la voie dans l'écran
  const enVue = () => { const r = voie.getBoundingClientRect(); return (visible = r.bottom > 0 && r.top < innerHeight && r.width > 0) }
  let apres = null   // action quand le convoi s'arrête (sortie de ligne → retour au dépôt)
  const raideur = (rep) => (2 * Math.PI / rep) ** 2
  const frein = (rep) => 4 * Math.PI * ZETA / rep

  function peindre() {
    const etire = 1 + Math.min(Math.abs(v) / 9000, 0.05)          // §11 : légère traînée à grande vitesse
    convoi.style.transform = `translate3d(${(x - demi).toFixed(2)}px, ${y.toFixed(2)}px, 0) scaleX(${etire.toFixed(4)})`
    // caisses articulées : chacune épouse la voie sous son propre centre
    const y0 = yDe(x)
    caisses.forEach((c, i) => {
      const xc = x + centres[i]
      const dy = yDe(xc) - y0
      const pente = Math.atan2(yDe(xc + 4) - yDe(xc - 4), 8) * 180 / Math.PI
      c.style.transform = Math.abs(dy) < 0.05 && Math.abs(pente) < 0.05 ? '' : `translate3d(0, ${dy.toFixed(2)}px, 0) rotate(${pente.toFixed(2)}deg)`
    })
    if (Math.abs(v) > 30) {
      const s = v > 0 ? 1 : -1
      if (s !== sens) { sens = s; convoi.dataset.sens = s > 0 ? 'avant' : 'arriere' }
    }
    // travelling : premier plan (12 px) > plan moyen (4 px), à l'opposé de la vitesse, saturation douce
    liste.style.transform = Math.abs(v) < 1 ? '' : `translate3d(${(-12 * Math.tanh(v / 1100)).toFixed(2)}px, 0, 0)`
    plan.style.transform = Math.abs(v) < 1 ? '' : `translate3d(${(-4 * Math.tanh(v / 1100)).toFixed(2)}px, 0, 0)`
    gares.forEach((g, i) => g.classList.toggle('est-passee', actif && x >= xs[i] - 2))
    // halo devant le nez (sens de marche), intensité ∝ vitesse : la voie s'allume au passage
    const avance = (sens > 0 ? 1 : -1) * (demi + 18)
    halo.style.transform = `translate3d(${(x + avance).toFixed(1)}px, ${y.toFixed(1)}px, 0) scaleX(${sens > 0 ? 1 : -1})`
    halo.style.opacity = Math.min(1, Math.abs(v) / 500).toFixed(3)
  }

  function pas(t) {
    let dt = Math.min(0.05, (t - prec) / 1000 || 0.016)
    prec = t
    const k = raideur(REPONSE), c = frein(REPONSE), ky = raideur(REPONSE_Y), cy = frein(REPONSE_Y)
    while (dt > 0) {                          // sous-pas : intégration stable
      const h = Math.min(dt, 1 / 240)
      v += (-k * (x - cible) - c * v) * h; x += v * h
      vy += (-ky * (y - yDe(x)) - cy * vy) * h; y += vy * h
      dt -= h
    }
    if (Math.abs(x - cible) < 0.5 && Math.abs(v) < 12 && Math.abs(y - yDe(cible)) < 0.5) { arrivee(); return }
    peindre()
    anim = requestAnimationFrame(pas)
  }

  function poser(nx) {                        // sans animation
    cancelAnimationFrame(anim); anim = 0
    convoi.classList.remove('est-en-marche')
    x = cible = nx; v = 0
    fermerEvitement()
    y = yDe(x); vy = 0
    peindre()
  }

  function arrivee() {
    anim = 0
    convoi.classList.remove('est-en-marche')
    x = cible; v = 0
    const fin = apres; apres = null
    if (fin) { fin(); return }
    if (route.evit) fermerEvitement()
    y = yDe(x); vy = 0
    peindre()
    const g = gares.find((_, i) => Math.abs(xs[i] - x) < 1)
    if (g) { g.classList.remove('est-arrivee'); void g.offsetWidth; g.classList.add('est-arrivee') }
  }

  function rouler(nx) {
    if (mq.matches || !enVue() || !W) { poser(nx); return }
    cible = nx
    convoi.classList.add('est-en-marche')     // feux de gabarit qui clignotent, phare allumé
    if (!anim) { prec = performance.now(); anim = requestAnimationFrame(pas) }
  }

  /* ---------- état de la traversée → itinéraire ---------- */
  let actif = false, index = -2
  function maj() {
    const e = etat()
    const n = e.active ? e.index : -1
    if (e.active === actif && n === index) return
    const avant = index, etaitActif = actif
    actif = e.active; index = n
    voie.classList.toggle('trv-voie--active', actif)
    if (avant === -2) { poser(xIndex(n)); return }          // premier rendu : pas de mouvement
    if (!actif) {
      // fin ou arrêt : le convoi quitte la ligne à droite, revient par la gauche (même sens)
      if (!etaitActif) return
      fermerEvitement()
      if (mq.matches || !enVue()) { poser(depot()); return }
      apres = () => { x = -demi * 2; v = 0; y = yDe(x); vy = 0; rouler(depot()) }
      rouler(W + demi * 2)
      return
    }
    const saut = n - Math.max(avant, -1)
    const encoreSurEvitement = route.evit && profil(x) > 0.02
    if (!mq.matches && enVue() && (saut >= 2 || saut < 0 || encoreSurEvitement)) {
      // aiguillage : la voie d'évitement relie la position actuelle à la gare visée
      const dir = Math.sign(xIndex(n) - x) || 1
      ouvrirEvitement(encoreSurEvitement ? x - dir * rampe : x, xIndex(n))
    } else if (route.evit) fermerEvitement()
    apres = null
    rouler(xIndex(n))
  }

  /* ---------- environnement ---------- */
  const ro = new ResizeObserver(() => { mesurer(); if (!anim) poser(xIndex(index < -1 ? -1 : index)) })
  ro.observe(voie)
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      if (!visible && anim) { apres = null; poser(cible > W ? depot() : cible) }
    }).observe(voie)
  }
  const figer = () => { if (anim) { apres = null; poser(cible > W ? depot() : cible) } }
  mq.addEventListener?.('change', figer)
  // départ vers une autre page : le convoi est posé avant la capture de la transition de vue
  addEventListener('pageswap', figer)
  addEventListener('pagehide', figer)
  mesurer()
  maj()
  voie.classList.add('trv-voie--prete')
  return { maj }
}
