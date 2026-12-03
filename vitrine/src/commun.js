/* ============================================================
   COMMUN — chargé par TOUTES les pages (vitrine comprise).
   • chargerContenu() : content/vitrine.json fusionné dans CONFIG
     (correctif à chaud sans rebuild), puis ré-application des
     textes [data-t] et du titre d'onglet.
   • Barre du haut : compte à rebours (#countdown, #cd-j…#cd-s, #topbar-status),
     ton clair/sombre selon la section passée dessous (matériau).
   • Révélations .revele (opacité + translation, ressort CSS),
     appui instantané au pointer-down (.est-presse).
 • Service worker + « Mode traversée » (lib/traversee.js).
 • Langue FR | EN : bascule de la barre (lib/langue.js), choix gardé localement.
 • Mesure d'audience : bandeau Accepter/Refuser + compteur maison (lib/audience.js).
   Zéro dépendance.
   ============================================================ */
import { CONFIG } from './config.js'
import { typo, lire } from './lib/typo.js'
import { monterFonds } from './lib/fond-anime.js'
import { initTraversee } from './lib/traversee.js'
import { initLangue, texte } from './lib/langue.js'
import { initBarreJoueur } from './lib/joueur.js'
import { initAudience } from './lib/audience.js'
import { initMusee } from './lib/musee.js'
import './styles/musee.css'   // signalétique du musée (cartels, hall, transitions de salle)
import { initFaille } from './lib/faille.js'

export const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches
// seuil de la barre d'onglets basse (même valeur que site.css)
const ONGLETS = window.matchMedia('(max-width: 760px)')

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

/* Fusion PROFONDE de content/vitrine.json dans CONFIG (mutation : tous
   les modules qui importent CONFIG voient le contenu fusionné).
   Repli silencieux si absent / invalide / > 0,8 s. */
export async function chargerContenu() {
  const abandon = new AbortController()
  const minuteur = setTimeout(() => abandon.abort(), 800)
  try {
    const rep = await fetch('content/vitrine.json', { cache: 'no-cache', signal: abandon.signal })
    if (!rep.ok) throw new Error(`HTTP ${rep.status}`)
    const json = await rep.json()
    if (estObjet(json)) fusionProfonde(CONFIG, json)
  } catch (e) {
    console.info('[aube] content/vitrine.json indisponible → CONFIG embarquée', e.message || e)
  } finally {
    clearTimeout(minuteur)
  }
  // textes de page déjà rendus au build : on ne réécrit que s'ils ont changé
  document.querySelectorAll('[data-t]').forEach((n) => {
    const v = lire(CONFIG, n.dataset.t)
    if (typeof v === 'string' && n.textContent !== typo(v)) n.textContent = typo(v)
  })
  const page = document.body.dataset.page
  const titre = page && CONFIG.pages?.[page]?.titreOnglet
  if (titre) document.title = titre
  else if (page === 'accueil' && CONFIG.meta?.titre) document.title = CONFIG.meta.titre
  const desc = document.querySelector('meta[name="description"]')
  if (page === 'accueil' && desc && CONFIG.meta?.description) desc.setAttribute('content', CONFIG.meta.description)
  // la traversée (bascule EN) ré-applique sa langue par-dessus
  document.dispatchEvent(new Event('aube:contenu'))
}

/* ---------- compte à rebours ----------
   Avant 16h39 : vers le sujet. Pendant la nuit : vers le figeage
   (le chiffre utile quand on code). Après 08h01 : statut seul. */
function initCompteARebours() {
  const box = document.getElementById('countdown')
  const statut = document.getElementById('topbar-status')
  if (!box && !statut) return
  const $ = (id) => document.getElementById(id)
  const j = $('cd-j'), h = $('cd-h'), m = $('cd-m'), s = $('cd-s')
  const blocJours = box && box.querySelector('.cd-jours')
  const DEBUT = new Date(CONFIG.site.debut).getTime()
  const FIN = new Date(CONFIG.site.fin).getTime()
  const pad = (n) => (n < 10 ? '0' : '') + n
  let phase = null

  function rendre() {
    const now = Date.now()
    const p = now < DEBUT ? 'avant' : now < FIN ? 'pendant' : 'apres'
    if (p !== phase) {
      phase = p
      if (statut) statut.textContent = texte(`site.statut.${p}`)   // langue courante (FR | EN)
      if (box) box.hidden = p === 'apres'
      document.documentElement.dataset.phase = p
    }
    if (p === 'apres') return
    const d = (p === 'avant' ? DEBUT : FIN) - now
    const jj = Math.floor(d / 86400000)
    if (j) j.textContent = String(jj)
    if (blocJours) blocJours.hidden = jj === 0
    if (h) h.textContent = pad(Math.floor((d % 86400000) / 3600000))
    if (m) m.textContent = pad(Math.floor((d % 3600000) / 60000))
    if (s) s.textContent = pad(Math.floor((d % 60000) / 1000))
  }
  rendre()
  // calé sur le changement de seconde (pas de dérive visible)
  const tic = () => { rendre(); setTimeout(tic, 1000 - (Date.now() % 1000) + 5) }
  setTimeout(tic, 1000 - (Date.now() % 1000) + 5)
}

/* ---------- ton de la barre ----------
   La barre est un matériau translucide : claire sur papier, sombre
   au-dessus d'une section [data-ton="sombre"]. On regarde ce qui se
   trouve juste SOUS la barre (elementsFromPoint), une fois par frame
   au plus pendant le défilement : robuste aux sections épinglées
   (ScrollTrigger) et aux changements de peau (caméléon). */
let verifierTon = () => {}
function initTonBarre() {
  const barre = document.getElementById('barre')
  if (!barre) return
  const nav = barre.querySelector('.barre-nav')
  let attente = false
  const calculer = () => {
    attente = false
    const y = barre.offsetHeight + 4
    const pile = document.elementsFromPoint(innerWidth / 2, Math.min(y, innerHeight - 1))
    const dessous = pile.find((n) => !barre.contains(n))
    const ton = dessous && dessous.closest('[data-ton]')
    barre.classList.toggle('barre--sombre', !!ton && ton.dataset.ton === 'sombre')
    // mobile : la nav est une capsule fixée en BAS (site.css) → son propre ton,
    // lu sur ce qui passe sous elle (même principe que la barre du haut)
    if (nav && ONGLETS.matches) {
      const r = nav.getBoundingClientRect()
      const pileBas = document.elementsFromPoint(innerWidth / 2, Math.max(0, Math.min(r.top + r.height / 2, innerHeight - 1)))
      const sous = pileBas.find((n) => !barre.contains(n))
      const tonBas = sous && sous.closest('[data-ton]')
      nav.classList.toggle('barre-nav--sombre', !!tonBas && tonBas.dataset.ton === 'sombre')
    } else if (nav) nav.classList.remove('barre-nav--sombre')
  }
  verifierTon = () => { if (!attente) { attente = true; requestAnimationFrame(calculer) } }
  addEventListener('scroll', verifierTon, { passive: true })
  addEventListener('resize', verifierTon, { passive: true })
  calculer()
  setTimeout(verifierTon, 400)   // sections construites en JS (vitrine)
}
/* à appeler quand une section change de ton sous la barre (ex. caméléon) */
export function rafraichirTon() { verifierTon() }

/* ---------- révélations ---------- */
export function observerRevelations(racine = document) {
  const els = [...racine.querySelectorAll('.revele:not(.dedans)')]
  if (reduit || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('dedans')); return }
  const io = new IntersectionObserver((entrees) => {
    // plusieurs éléments entrent ensemble → cascade douce (--revele-i, plafonnée à 4)
    let rang = 0
    entrees.forEach((en) => {
      if (!en.isIntersecting) return
      io.unobserve(en.target)
      en.target.style.setProperty('--revele-i', String(Math.min(4, rang++)))
      en.target.classList.add('dedans')
    })
  }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' })
  els.forEach((e) => io.observe(e))
}

/* ---------- appui instantané (skill §1 : retour au pointer-down) ---------- */
function initAppui() {
  const CIBLES = '.btn, .verrou, .quiz-opt, .seg-option, .langue-choix, .barre-nav a'
  const relacher = () => document.querySelectorAll('.est-presse').forEach((n) => n.classList.remove('est-presse'))
  document.addEventListener('pointerdown', (e) => {
    const c = e.target.closest(CIBLES)
    if (c && !c.disabled) c.classList.add('est-presse')
  }, { passive: true })
  ;['pointerup', 'pointercancel', 'dragstart'].forEach((t) => document.addEventListener(t, relacher, { passive: true }))
  document.addEventListener('pointerout', (e) => { if (e.target.closest && e.target.closest('.est-presse') && !e.relatedTarget?.closest?.('.est-presse')) relacher() }, { passive: true })
}

/* ---------- nav ----------
   Mobile (≤ 760 px, même seuil que site.css) : barre d'onglets fixée en
   bas, tout tient, rien à faire défiler. Desktop étroit : la liste peut
   déborder → la page courante est amenée dans la vue. */
function initNav() {
  if (ONGLETS.matches) return
  const actif = document.querySelector('.barre-nav [aria-current="page"]')
  const ul = actif && actif.closest('ul')
  if (ul && ul.scrollWidth > ul.clientWidth) ul.scrollLeft = actif.offsetLeft - 16
}

let fait = false
export function initCommun() {
  if (fait) return
  fait = true
  initCompteARebours()
  initLangue()       // FR | EN choisi par le visiteur (avant la traversée, qui peut imposer EN)
  initFaille()      // « la faille du curieux » : message console + passages cachés (après la langue)
  initTonBarre()
  initAppui()
  initNav()
  observerRevelations()
  initTraversee()   // service worker + mode traversée (défi Getlink), toutes pages
  initBarreJoueur() // espace joueur : pseudo dans la barre si connecté
  initAudience()    // bandeau de mesure d'audience (consentement) + compteur maison si « oui »
  initMusee()       // musée : exposition éphémère (état), grande horloge de l'accueil
  // filet : si un script échoue, rien ne doit rester invisible
  setTimeout(() => document.querySelectorAll('.revele:not(.dedans)').forEach((e) => e.classList.add('dedans')), 2500)
}

/* Point d'entrée des pages modules : barre + contenu, puis le module. */
export function demarrerPage(init) {
  initCommun()
  monterFonds(document, { intensite: 0.55 })  // fonds animés des en-têtes [data-fond] (une boucle partagée), plus discrets que le hero
  // le module démarre tout de suite (textes déjà dans le HTML) ;
  // la surcharge éventuelle arrive en parallèle
  chargerContenu()
  if (init) init(CONFIG)
}
