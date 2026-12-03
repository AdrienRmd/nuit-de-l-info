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

import { initGalerie } from './sections/hero-galerie.js'
import { initMarquee } from './sections/hero-marquee.js'
import { initEditorial } from './sections/hero-editorial.js'
import { initPaysage } from './sections/hero-paysage.js'
import { initNuit } from './sections/hero-nuit.js'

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
  { cle: 'paysage', el: document.getElementById('hero-4'), init: initPaysage },
  { cle: 'nuit', el: document.getElementById('hero-5'), init: initNuit }
]

/* ---------- contenu au runtime (P9) ----------
   content/vitrine.json (copié tel quel dans dist/ depuis public/)
   SURCHARGE la CONFIG embarquée : on peut corriger un texte sur le
   serveur sans rebuild. Fusion PROFONDE : un objet n'écrase que les
   clés qu'il fournit ; un tableau ou une valeur simple remplace.
   On fusionne DANS l'objet CONFIG (mutation) : cursor.js et
   transitions.js, qui l'importent aussi, voient le contenu fusionné.
   Si le fichier manque, est invalide ou met > 0,8 s : repli silencieux
   sur la CONFIG embarquée. */
function estObjet(v) { return v !== null && typeof v === 'object' && !Array.isArray(v) }
function fusionProfonde(cible, source) {
  for (const cle of Object.keys(source)) {
    if (cle === '__proto__' || cle === 'constructor' || cle === 'prototype') continue
    const v = source[cle]
    if (estObjet(v) && estObjet(cible[cle])) fusionProfonde(cible[cle], v)
    else cible[cle] = v
  }
  return cible
}
async function chargerContenu() {
  const abandon = new AbortController()
  const minuteur = setTimeout(() => abandon.abort(), 800)  // V4 : le 1er écran ne doit pas attendre
  try {
    const rep = await fetch('content/vitrine.json', { cache: 'no-cache', signal: abandon.signal })
    if (!rep.ok) throw new Error(`HTTP ${rep.status}`)
    const json = await rep.json()
    if (estObjet(json)) fusionProfonde(CONFIG, json)
  } catch (e) {
    console.info('[vitrine] content/vitrine.json indisponible → CONFIG embarquée', e.message || e)
  } finally {
    clearTimeout(minuteur)
  }
  // métadonnées de la page (titre d'onglet, description)
  if (CONFIG.meta?.titre) document.title = CONFIG.meta.titre
  const desc = document.querySelector('meta[name="description"]')
  if (desc && CONFIG.meta?.description) desc.setAttribute('content', CONFIG.meta.description)
}

/* Pas de top-level await (cible es2020) : on enchaîne par une promesse. */
function lancer() {
  const initiales = []
  for (const def of DEFINITIONS) {
    if (!def.el) continue
    try {
      const module = def.init(def.el, { ...ctx, config: CONFIG[def.cle] })
      ctx.sections.set(def.cle, module)
      if (module && module.initiales) initiales.push(module.initiales())
    } catch (e) {
      // une section ne doit jamais casser le reste du site
      console.error(`[vitrine] section ${def.cle} en échec :`, e)
      def.el.innerHTML = `<div class="secours-sec"><p>Section momentanément indisponible.</p></div>`
    }
  }

  /* ---------- navigation par points (1 → 5) ---------- */
  const nav = document.getElementById('points')
  const transitions = initTransitions({})
  if (nav && CONFIG.global.pointsNavigation) {
    DEFINITIONS.forEach((def, i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.innerHTML = `<span>Aller à la section ${i + 1} — ${def.cle}</span>`
      b.setAttribute('aria-label', `Section ${i + 1}`)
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
window.addEventListener('pagehide', () => {
  ctx.sections.forEach((m) => m && m.destroy && m.destroy())
  lenis.destroy()
})
