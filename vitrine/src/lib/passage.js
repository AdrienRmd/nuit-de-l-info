/* ============================================================
   PASSAGE — l'identité train partout où l'on va (toutes les pages,
   chargé par lib/traversee.js). Décor pur : aria-hidden, pointer-events
   none, jamais de focus, jamais de verrou d'entrée.
   1) Changement d'événement de la traversée (départ + 5 événements) :
      le Shuttle passe DEVANT l'écran (~1 s, travelling avant).
      • 3D (three.js, chunk lib/passage-3d.js chargé à la demande) :
        page traversée, grand écran à pointeur fin, WebGL matériel
        (?train3d=1 force, ?train3d=0 coupe) ;
      • sinon convoi CSS : nez de motrice qui grandit depuis le point de
        fuite (échelle = 1/z, vraie perspective), phares + halo, rails qui
        convergent, anneaux du tunnel. Transform/opacity seulement.
      • interruptible : un nouvel événement relance depuis l'état courant,
        une saisie accélère la sortie.
   2) Navigation entre pages (« quai ») : la page part vers la gauche,
      la suivante arrive par la droite (View Transitions, natif), et un
      convoi traverse le bas de l'écran sur un rail, phare devant, feu
      rouge derrière, halo sur le rail. CSS seul (aucun chunk) ;
      navigateurs sans View Transitions : le convoi d'arrivée suffit.
      Train (1 chance sur 5, lib/train-tirage.js — window.__trainRoll
      injectable/seedable) : le quai devient le Shuttle de la traversée qui
      traverse l'écran (~1 s) sur une bande de voie discrète, par-dessus la
      View Transition (calque nommé). Arrivée seulement : la navigation n'attend
      jamais ; une saisie accélère la sortie.
   prefers-reduced-motion : aucun convoi ni train ; le rail apparaît en fondu.
   ============================================================ */
import '../styles/passage.css'
import { tirerTrain } from './train-tirage.js'

const CLE_QUAI = 'aube.quai'
const mqReduit = window.matchMedia('(prefers-reduced-motion: reduce)')
const parametre = (() => { const m = /[?&]train3d=([01])/.exec(location.search); return m ? m[1] : null })()

/* ---------- calque commun ---------- */
let calque = null
function hote() {
  if (calque) return calque
  calque = document.createElement('div')
  calque.className = 'psg'
  calque.setAttribute('aria-hidden', 'true')
  document.body.appendChild(calque)
  return calque
}

/* ---------- 1. passage CSS (repli universel) ---------- */
const NEZ = `<svg class="psg-nez" viewBox="0 0 200 170" focusable="false">
  <path class="psg-nez-caisse" d="M24 160V62C24 30 52 10 100 10s76 20 76 52v98z"/>
  <path class="psg-nez-vitre" d="M44 72c4-26 24-40 56-40s52 14 56 40l-6 18H50z"/>
  <path class="psg-nez-reflet" d="M58 44c10-6 24-9 42-9"/>
  <rect class="psg-nez-bandeau" x="24" y="104" width="152" height="7"/>
  <rect class="psg-nez-jupe" x="30" y="146" width="140" height="14" rx="3"/>
  <circle class="psg-nez-feu" cx="52" cy="128" r="7"/><circle class="psg-nez-feu" cx="148" cy="128" r="7"/>
  <circle class="psg-nez-feu psg-nez-feu--haut" cx="100" cy="22" r="4.5"/>
  <circle class="psg-nez-gabarit" cx="40" cy="96" r="3.5"/><circle class="psg-nez-gabarit psg-nez-gabarit--b" cx="160" cy="96" r="3.5"/>
</svg>`
let css = null   // { el, train, phares, rails, anneaux, voile, anims }
function scene2d() {
  if (css) return css
  const el = document.createElement('div')
  el.className = 'psg-2d'
  el.innerHTML = `<span class="psg-voile"></span>
  <svg class="psg-rails" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
    <path d="M49.3 46 L22 100"/><path d="M50.7 46 L78 100"/>
  </svg>
  <span class="psg-anneau"></span><span class="psg-anneau"></span><span class="psg-anneau"></span>
  <span class="psg-train">${NEZ}<span class="psg-phares"><i></i><i></i></span></span>`
  hote().appendChild(el)
  css = { el, train: el.querySelector('.psg-train'), voile: el.querySelector('.psg-voile'), rails: el.querySelector('.psg-rails'), anneaux: [...el.querySelectorAll('.psg-anneau')], anims: [] }
  return css
}

function jouer2d(duree) {
  const s = scene2d()
  const enCours = s.anims.length && s.anims[0].playState === 'running'
  const depart = enCours ? Math.min(s.anims[0].currentTime || 0, duree * 0.18) : 0   // interruption : pas de re-fondu
  s.anims.forEach((a) => a.cancel())
  s.el.classList.add('psg-2d--on')
  // perspective : échelle ∝ 1/z, z de 34 → 0,62 (le nez finit plus large que l'écran)
  const W = innerWidth, H = innerHeight
  const S = Math.max(W, H * 0.9) * 1.15 / 200
  const kf = []
  for (let i = 0; i <= 14; i++) {
    const u = i / 14
    const z = 34 - 33.38 * u ** 1.2
    const k = S / z
    const y = H * 0.46 + (H * 0.42) / z    // la voie est sous l'œil : le nez descend en approchant
    kf.push({
      offset: u,
      transform: `translate3d(${(W / 2).toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -82%) scale(${k.toFixed(4)})`,
      opacity: u < 0.12 ? u / 0.12 : u > 0.86 ? Math.max(0, (1 - u) / 0.14) : 1
    })
  }
  const opt = { duration: duree, fill: 'both', easing: 'linear' }
  s.anims = [
    s.train.animate(kf, opt),
    s.voile.animate([{ opacity: 0 }, { opacity: 1, offset: 0.16 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }], opt),
    s.rails.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.2 }, { opacity: 0.85, offset: 0.8 }, { opacity: 0 }], opt),
    ...s.anneaux.map((a, i) => a.animate([
      { transform: 'translate(-50%, -50%) scale(0.05)', opacity: 0 },
      { opacity: 0.55, offset: 0.35 },
      { transform: 'translate(-50%, -50%) scale(2.6)', opacity: 0 }
    ], { duration: duree * 0.62, delay: i * duree * 0.12, fill: 'both', easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' }))
  ]
  s.anims.forEach((a) => { a.currentTime = depart })
  s.anims[0].onfinish = () => { s.el.classList.remove('psg-2d--on'); s.anims.forEach((a) => a.cancel()); s.anims = [] }
  return s
}
function accelerer2d() { if (css) css.anims.forEach((a) => { if (a.playState === 'running') a.playbackRate = 3 }) }

/* ---------- 1bis. passage 3D (chunk à la demande) ---------- */
let p3d = null, p3dPromesse = null
function webglMateriel() {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    if (!gl) return false
    const i = gl.getExtension('WEBGL_debug_renderer_info')
    const r = i ? String(gl.getParameter(i.UNMASKED_RENDERER_WEBGL)) : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return !/swiftshader|llvmpipe|software/i.test(r)   // rendu logiciel : le repli CSS est plus fluide
  } catch { return false }
}
function veut3d() {
  if (parametre === '0' || mqReduit.matches) return false
  if (parametre === '1') return true
  if (document.body.dataset.page !== 'traversee') return false   // les autres pages restent légères
  if (!matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)').matches) return false
  if (navigator.connection?.saveData) return false
  if ((navigator.deviceMemory || 8) < 4) return false
  return webglMateriel()
}
function charger3d() {
  if (p3dPromesse) return p3dPromesse
  p3dPromesse = import('./passage-3d.js')
    .then((m) => (p3d = m.creerPassage3D(hote())))
    .catch((e) => { console.info('[aube] passage 3D indisponible, repli CSS', e.message || e); return null })
  return p3dPromesse
}

let reglage3d = null
function jouerPassage() {
  if (mqReduit.matches || document.hidden) return
  const mobile = innerWidth < 700
  if (reglage3d === null) reglage3d = veut3d()
  if (reglage3d && p3d && !p3d.perdu && p3d.jouer({ duree: 1150 })) return
  if (reglage3d && !p3d) charger3d()          // pas encore prêt : repli CSS cette fois-ci
  jouer2d(mobile ? 900 : 1050)
}

/* ---------- 2. quai : transition entre pages ---------- */
function marquerDepart() {
  try { sessionStorage.setItem(CLE_QUAI, JSON.stringify({ t: Date.now(), de: document.body.dataset.page || '' })) } catch { /* stockage indisponible */ }
}
function lienInterne(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const a = e.target.closest && e.target.closest('a[href]')
  if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
  const u = new URL(a.href, location.href)
  if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return
  marquerDepart()
}

const QUAI = `<span class="quai-rail"></span><span class="quai-halo"></span>
  <span class="quai-convoi"><i class="quai-caisse quai-caisse--m"></i><i class="quai-caisse"></i><i class="quai-caisse"></i><i class="quai-caisse quai-caisse--m quai-caisse--tete"></i></span>`
function jouerQuai() {
  let d = null
  try { d = JSON.parse(sessionStorage.getItem(CLE_QUAI) || 'null'); sessionStorage.removeItem(CLE_QUAI) } catch { d = null }
  if (!d || !(Date.now() - d.t < 4000)) return
  const reduit = mqReduit.matches
  let train = false
  try { train = !reduit && tirerTrain(window.__trainRoll) } catch { train = false }
  const el = document.createElement('div')
  el.className = train ? 'quai quai--train' : 'quai'
  el.innerHTML = train ? TRAIN : QUAI
  hote().appendChild(el)
  const fin = () => el.remove()
  if (train) return jouerTrain(el, fin)
  if (reduit) {   // pas de convoi : le rail apparaît puis s'efface (fondu seul)
    el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: 700, easing: 'ease' }).onfinish = fin
    return
  }
  const W = innerWidth
  const conv = el.querySelector('.quai-convoi'), halo = el.querySelector('.quai-halo')
  const duree = W < 700 ? 760 : 900
  // le convoi entre à gauche à pleine vitesse, freine au milieu (arrivée en gare), repart à droite
  const traj = [
    { transform: 'translate3d(-120px, 0, 0)' },
    { transform: `translate3d(${(W * 0.42).toFixed(0)}px, 0, 0)`, offset: 0.48, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
    { transform: `translate3d(${(W + 40).toFixed(0)}px, 0, 0)` }
  ]
  const o = { duration: duree, fill: 'both', easing: 'cubic-bezier(0.25, 0.1, 0.4, 1)' }
  conv.animate(traj, o)
  halo.animate(traj, o)
  el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: duree, fill: 'both' }).onfinish = fin
}

/* ---------- 2bis. train de navigation (variante du quai, tirage 1/5) ---------- */
const TRAIN = `<span class="tnv-voie"></span>
  <span class="tnv-convoi"><i class="tnv-caisse tnv-caisse--m"></i><i class="tnv-caisse"></i><i class="tnv-caisse"></i><i class="tnv-caisse tnv-caisse--m tnv-caisse--tete"></i><i class="tnv-halo"></i></span>`
let trainAnims = []
function jouerTrain(el, fin) {
  const W = innerWidth
  const conv = el.querySelector('.tnv-convoi'), voie = el.querySelector('.tnv-voie')
  const L = conv.offsetWidth || 200
  const duree = W < 700 ? 900 : 1050
  // travelling latéral : entre à gauche déjà lancé, croise l'écran presque à vitesse
  // constante (léger ralenti au centre, on le voit passer), sort à droite faisceau en tête
  const traj = [
    // vitesses raccordées au centre (pente 0,375 des deux côtés) : ni arrêt, ni à-coup
    { transform: `translate3d(${-L - 40}px, 0, 0)`, easing: 'cubic-bezier(0.3, 0.5, 0.6, 0.85)' },
    { transform: `translate3d(${(W * 0.5 - L * 0.5).toFixed(0)}px, 0, 0)`, offset: 0.5, easing: 'cubic-bezier(0.4, 0.15, 0.7, 0.5)' },
    { transform: `translate3d(${(W + 160).toFixed(0)}px, 0, 0)` }
  ]
  trainAnims = [
    conv.animate(traj, { duration: duree, fill: 'both', easing: 'linear' }),
    voie.animate([{ opacity: 0 }, { opacity: 1, offset: 0.14 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }], { duration: duree, fill: 'both' })
  ]
  trainAnims[0].onfinish = () => { trainAnims.forEach((a) => a.cancel()); trainAnims = []; fin() }
  // retrait immédiat si l'onglet part (bfcache) : rien ne reste figé au retour
  addEventListener('pagehide', () => { trainAnims.forEach((a) => a.cancel()); trainAnims = []; fin() }, { once: true })
}
function accelererTrain() { trainAnims.forEach((a) => { if (a.playState === 'running') a.playbackRate = 3 }) }

/* ---------- branchement ---------- */
let fait = false
export function initPassage({ etat } = {}) {
  if (fait) return
  fait = true
  // événements de la traversée : on rejoue au CHANGEMENT. Référence = état au chargement
  // (une traversée reprise sur une nouvelle page ne rejoue pas l'événement en cours).
  const e0 = etat ? etat() : { active: false }
  let index = e0.active ? e0.index : null
  document.addEventListener('aube:traversee', (e) => {
    const d = e.detail || {}
    const n = d.active ? d.index : null
    const avant = index
    index = n
    if (n !== null && n !== avant) jouerPassage()
  })
  document.addEventListener('pointerdown', accelerer2d, { passive: true, capture: true })
  document.addEventListener('keydown', accelerer2d, { capture: true })
  // train de navigation : interruptible, une saisie le fait sortir plus vite (jamais de blocage)
  document.addEventListener('pointerdown', accelererTrain, { passive: true, capture: true })
  document.addEventListener('keydown', accelererTrain, { capture: true })
  addEventListener('scroll', accelererTrain, { passive: true })
  // page traversée (grand écran) : préchauffe le chunk 3D au repos, après le premier rendu
  // (test WebGL lui-même différé : rien de lourd au chargement)
  if (parametre === '1' || (parametre !== '0' && document.body.dataset.page === 'traversee' && !mqReduit.matches)) {
    ;(window.requestIdleCallback || ((f) => setTimeout(f, 800)))(() => {
      if (reglage3d === null) reglage3d = veut3d()
      if (reglage3d) charger3d()
    }, { timeout: 2500 })
  }
  // quai : départ (clic sur un lien interne ou navigation déclenchée) → arrivée sur la page suivante
  document.addEventListener('click', lienInterne)
  addEventListener('pageswap', (e) => { if (e.activation && e.activation.navigationType !== 'reload') marquerDepart() })
  jouerQuai()
}
