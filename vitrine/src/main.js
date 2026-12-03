/* ============================================================
   MAIN — orchestration du vitrine.
   • Lenis (défilement fluide) branché sur le ticker GSAP :
     UNE SEULE boucle requestAnimationFrame pour tout le site.
   • ScrollTrigger synchronisé sur le scroll Lenis.
   • Les 5 sections s'initialisent chacune depuis src/config.js.
   • prefers-reduced-motion → les sections reçoivent le flag et
     réduisent leurs animations (fondus au lieu des mouvements).
   ============================================================ */
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CONFIG } from './config.js'
import { initCurseur } from './cursor.js'
import { initTransitions } from './transitions.js'
import { chargerContenu, initCommun } from './commun.js'
import { monterFonds } from './lib/fond-anime.js'
import { texte } from './lib/langue.js'

import { initGalerie } from './sections/hero-galerie.js'
import { initMarquee } from './sections/hero-marquee.js'
import { initEditorial } from './sections/hero-editorial.js'
// paysage + nuit embarquent three.js (~650 kB) : chargés APRÈS le premier
// écran (import dynamique) pour que la galerie s'affiche sans l'attendre.
const chargerPaysage = () => import('./sections/hero-paysage.js').then((m) => m.initPaysage)
const chargerNuit = () => import('./sections/hero-nuit.js').then((m) => m.initNuit)

gsap.registerPlugin(ScrollTrigger)

/* ---------- contexte partagé transmis à chaque section ---------- */
const ctx = {
  gsap,
  ScrollTrigger,
  lenis: null,                 // rempli plus bas
  reduit: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  mobile: window.matchMedia('(pointer: coarse)').matches || innerWidth < 720,
  sections: new Map()          // id → module { destroy() }
}

/* ---------- Lenis : défilement à inertie ---------- */
const lenis = new Lenis({
  duration: 1.15,                      // « réponse » du spring (~1s pour traverser)
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // ease-out exponentiel
  smoothWheel: true,
  wheelMultiplier: 0.9
})
ctx.lenis = lenis
lenis.on('scroll', ScrollTrigger.update)   // GSAP voit le scroll lissé

/* UNE boucle : Lenis roule dans le ticker GSAP (pas de double rAF) */
gsap.ticker.add((temps) => lenis.raf(temps * 1000))
gsap.ticker.lagSmoothing(0)

/* ---------- sections ---------- */
const DEFINITIONS = [
  { cle: 'galerie', el: document.getElementById('hero-1'), init: initGalerie, claire: true },
  { cle: 'marquee', el: document.getElementById('hero-2'), init: initMarquee },
  { cle: 'editorial', el: document.getElementById('hero-3'), init: initEditorial, claire: true },
  { cle: 'paysage', el: document.getElementById('hero-4'), charger: chargerPaysage },
  { cle: 'nuit', el: document.getElementById('hero-5'), charger: chargerNuit }
]

/* ---------- contenu au runtime (P9) ----------
   content/vitrine.json (copié tel quel dans dist/ depuis public/)
   SURCHARGE la CONFIG embarquée (fusion profonde, src/commun.js).
   La barre du haut (compte à rebours, ton clair/sombre) est commune
   à toutes les pages : initCommun(). */
initCommun()

/* Pas de top-level await (cible es2020) : on enchaîne par une promesse. */
function initSection(def, init) {
  try {
    const module = init(def.el, { ...ctx, config: CONFIG[def.cle] })
    ctx.sections.set(def.cle, module)
  } catch (e) {
    // une section ne doit jamais casser le reste du site
    console.error(`[vitrine] section ${def.cle} en échec :`, e)
    secours(def.el)
  }
}
/* section en échec : message traduisible (data-t, bascule FR | EN) */
function secours(el) {
  el.innerHTML = '<div class="secours-sec"><p data-t="accueil.indisponible"></p></div>'
  el.querySelector('p').textContent = texte('accueil.indisponible')
}

function lancer() {
  const differees = []
  for (const def of DEFINITIONS) {
    if (!def.el) continue
    if (def.charger) differees.push(def)
    else initSection(def, def.init)
  }
  /* fond animé du premier écran : brume crème qui dérive derrière la
     galerie — même moteur que les en-têtes de pages, branché sur le
     ticker GSAP (aucune boucle rAF supplémentaire). Monté APRÈS
     initGalerie (qui reconstruit le contenu de la section). */
  const hero1 = document.getElementById('hero-1')
  if (hero1) { hero1.dataset.fond = 'papier'; hero1.dataset.fondClairiere = '50,26,46,34'; monterFonds(hero1, { ticker: gsap.ticker }) }
  // sections 3D : module chargé à la demande, puis ScrollTrigger recalcule
  Promise.all(differees.map((def) => def.charger()
    .then((init) => initSection(def, init))
    .catch((e) => {
      console.error(`[vitrine] chargement ${def.cle} en échec :`, e)
      secours(def.el)
    })
  )).then(() => ScrollTrigger.refresh())

  /* ---------- navigation par points (1 → 5) ---------- */
  const nav = document.getElementById('points')
  const transitions = initTransitions({})
  if (nav && CONFIG.global.pointsNavigation) {
    DEFINITIONS.forEach((def, i) => {
      const b = document.createElement('button')
      b.type = 'button'
      // libellés dans la langue courante ; data-t / data-ta-* → relus à la bascule FR | EN
      const lib = document.createElement('span')
      lib.dataset.t = `accueil.points.${i}`
      lib.textContent = texte(`accueil.points.${i}`)
      b.appendChild(lib)
      b.setAttribute('data-ta-aria-label', `accueil.sections.${i}`)
      b.setAttribute('aria-label', texte(`accueil.sections.${i}`))
      b.addEventListener('click', () => {
        transitions.declencher()
        lenis.scrollTo(def.el, { duration: 1.2 })
      })
      nav.appendChild(b)
    })
    const boutons = [...nav.querySelectorAll('button')]
    // point actif = section la plus visible
    const observateur = new IntersectionObserver((entrees) => {
      entrees.forEach((en) => {
        if (en.isIntersecting) {
          const i = DEFINITIONS.findIndex((d) => d.el === en.target)
          boutons.forEach((b, j) => b.classList.toggle('actif', i === j))
          // V9 : section claire active → contour sombre des points (base.css)
          document.body.classList.toggle('section-claire', !!DEFINITIONS[i]?.claire)
        }
      })
    }, { threshold: 0.55 })
    DEFINITIONS.forEach((d) => d.el && observateur.observe(d.el))
  }

  /* ---------- curseur ---------- */
  initCurseur()

  /* ---------- filet de secours révélations ----------
     Si un script échouait plus haut, les .apparait resteraient
     invisibles (html.js). Sécurité : après 2,5 s, tout apparaître. */
  setTimeout(() => {
    document.querySelectorAll('.apparait:not(.dedans)').forEach((el) => el.classList.add('dedans'))
  }, 2500)
}
chargerContenu().then(lancer)

/* ---------- nettoyage global ---------- */
window.addEventListener('pagehide', (e) => {
  // e.persisted : la page part en bfcache et peut revenir (retour arrière) ;
  // détruire ici laisserait des sections 3D mortes au retour.
  if (e.persisted) return
  ctx.sections.forEach((m) => m && m.destroy && m.destroy())
  lenis.destroy()
})
