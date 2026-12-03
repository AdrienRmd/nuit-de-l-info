/* ============================================================
   TRAVERSÉE — défi Getlink « Traversée sous la Manche ».
   Chargé par TOUTES les pages (commun.js → initTraversee) :
   • inscrit le service worker (build seulement ; ?nosw=1 = coupe-circuit) ;
   • moteur du « Mode traversée » : coupure réseau SIMULÉE (le SW sert
     tout depuis le cache, l'API répond « pas de réseau ») + 5 événements
     déduits du temps écoulé depuis le départ (localStorage) → l'état
     suit la navigation d'une page à l'autre :
       remous (tremblement, coupé en reduced-motion) · tunnel (sombre) ·
       contrôle britannique (anglais) · retour français · pause famille (quiz) ;
   • bandeau d'état (matériau translucide, bas d'écran), aussi affiché
     lors d'une VRAIE perte de réseau.
   Tout bouton [data-traversee] (non désactivé) lance / arrête.
   Événements DOM : « aube:traversee » (à chaque pas), « aube:langue ».
   Textes : CONFIG.traversee + CONFIG.i18n.en. Zéro dépendance.
   ============================================================ */
import { CONFIG } from '../config.js'
import { typo, lire } from './typo.js'
import '../styles/traversee.css'

const CLE = 'aube.traversee'
const racine = document.documentElement
const mqReduit = window.matchMedia('(prefers-reduced-motion: reduce)')

/* ---------- langue ---------- */
let langue = 'fr'
export const langueCourante = () => langue

/* texte localisé : clé EN si elle existe en anglais, sinon français */
export function texte(chemin) {
  if (langue === 'en') {
    const v = lire(CONFIG.i18n && CONFIG.i18n.en, chemin)
    if (typeof v === 'string') return v.replace(/(\p{L})'(?=\p{L})/gu, '$1’')
  }
  const f = lire(CONFIG, chemin)
  return typeof f === 'string' ? typo(f) : f
}

function appliquerLangue(l) {
  langue = l
  racine.lang = l
  document.querySelectorAll('[data-t]').forEach((n) => {
    const v = texte(n.dataset.t)
    if (typeof v === 'string' && n.textContent !== v) n.textContent = v
  })
  const st = document.getElementById('topbar-status')
  const ph = racine.dataset.phase
  if (st && ph) st.textContent = texte(`site.statut.${ph}`)
  const titre = texte(`pages.${document.body.dataset.page}.titreOnglet`)
  if (typeof titre === 'string') document.title = titre
  document.dispatchEvent(new CustomEvent('aube:langue', { detail: { langue: l } }))
}

/* ---------- état (le temps fait foi) ---------- */
const T = () => CONFIG.traversee
const evts = () => T().evenements
const seconde = (cle) => (evts().find((e) => e.cle === cle) || { a: Infinity }).a

function lireDebut() {
  try {
    const d = JSON.parse(localStorage.getItem(CLE) || 'null')
    const debut = d && Number(d.debut)
    if (debut && Date.now() >= debut - 1000 && Date.now() < debut + T().duree * 1000) return debut
  } catch { /* stockage indisponible : pas de traversée */ }
  return 0
}
function ecrireDebut(debut) {
  try { debut ? localStorage.setItem(CLE, JSON.stringify({ debut })) : localStorage.removeItem(CLE) } catch { /* idem */ }
}

let debut = 0
let dernierT = -1
let minuteur = 0

export function etatTraversee() {
  if (!debut) return { active: false, t: 0, duree: T().duree, index: -1 }
  const t = Math.max(0, (Date.now() - debut) / 1000)
  let index = -1
  evts().forEach((e, i) => { if (t >= e.a) index = i })
  return { active: true, t, duree: T().duree, index }
}

/* ---------- service worker ---------- */
const URL_ETAT = () => new URL('sw-etat-traversee', document.baseURI).href
async function signalerSW(fin) {
  try {
    if (window.caches) {
      const c = await caches.open('aube-etat')
      if (fin) await c.put(URL_ETAT(), new Response(String(fin)))
      else await c.delete(URL_ETAT())
    }
  } catch { /* contexte non sécurisé : simulation visuelle seule */ }
  const sw = navigator.serviceWorker && navigator.serviceWorker.controller
  if (sw) sw.postMessage({ type: 'traversee', fin })
}

function enregistrerSW() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  if (/[?&]nosw(=|&|$)/.test(location.search)) {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()))
    if (window.caches) caches.keys().then((ks) => ks.filter((k) => k.startsWith('aube-')).forEach((k) => caches.delete(k)))
    console.info('[aube] ?nosw : service worker désinscrit, caches vidés')
    return
  }
  const go = () => navigator.serviceWorker.register('sw.js', { scope: './' })
    .catch((e) => console.info('[aube] service worker indisponible', e.message || e))
  if (document.readyState === 'complete') go()
  else addEventListener('load', go, { once: true })
}

/* version du cache servie par le SW qui contrôle la page (null sinon) */
export async function infoSW() {
  if (!('serviceWorker' in navigator)) return { support: false, actif: false, version: null }
  const sw = navigator.serviceWorker.controller
  if (!sw) return { support: true, actif: false, version: null }
  const version = await new Promise((ok) => {
    const ch = new MessageChannel()
    const t = setTimeout(() => ok(null), 1500)
    ch.port1.onmessage = (e) => { clearTimeout(t); ok((e.data && e.data.version) || null) }
    sw.postMessage({ type: 'version' }, [ch.port2])
  })
  return { support: true, actif: true, version }
}

/* ---------- bandeau ---------- */
let b = null   // { el, temps, msg, lien, quitter, barre }
function bandeau() {
  if (b) return b
  const el = document.createElement('aside')
  el.className = 'trav'
  el.hidden = true
  el.innerHTML = `<span class="trav-point" aria-hidden="true"></span>
  <div class="trav-corps">
    <p class="trav-ligne"><span class="trav-titre"></span><span class="trav-temps" aria-hidden="true"></span><span class="trav-coupe"></span></p>
    <p class="trav-msg" role="status" aria-live="polite"></p>
  </div>
  <div class="trav-actions">
    <a class="btn btn--petit btn--clair trav-lien" hidden></a>
    <button type="button" class="btn btn--petit btn--trait-clair trav-quitter"></button>
  </div>
  <span class="trav-progres" aria-hidden="true"><span></span></span>`
  document.body.appendChild(el)
  b = {
    el,
    titre: el.querySelector('.trav-titre'),
    temps: el.querySelector('.trav-temps'),
    coupe: el.querySelector('.trav-coupe'),
    msg: el.querySelector('.trav-msg'),
    lien: el.querySelector('.trav-lien'),
    quitter: el.querySelector('.trav-quitter'),
    barre: el.querySelector('.trav-progres span')
  }
  b.quitter.addEventListener('click', () => arreterTraversee())
  el.addEventListener('transitionend', (e) => {
    if (e.target === el && !el.classList.contains('trav--visible')) el.hidden = true
  })
  return b
}

let cacheMinuteur = 0
function montrer(v) {
  const { el } = bandeau()
  clearTimeout(cacheMinuteur)
  if (v) {
    el.hidden = false
    void el.offsetWidth  // part de l'état caché : la transition joue
    el.classList.add('trav--visible')
  } else {
    el.classList.remove('trav--visible')
    // filet si transitionend ne vient pas (reduced-motion, onglet caché)
    cacheMinuteur = setTimeout(() => { if (!el.classList.contains('trav--visible')) el.hidden = true }, 700)
  }
}
function dire(msg) {
  const { msg: n } = bandeau()
  if (n.textContent !== msg) n.textContent = msg
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/* ---------- moteur ---------- */
function remous() {
  if (mqReduit.matches) return   // tremblement coupé : le message suffit
  racine.classList.remove('traversee-remous')
  void racine.offsetWidth
  racine.classList.add('traversee-remous')
  setTimeout(() => racine.classList.remove('traversee-remous'), 1400)
}

let indexAnnonce = -2
function pas() {
  const e = etatTraversee()
  if (!e.active) return
  if (e.t >= e.duree) { arriver(); return }
  const tunnel = e.t >= seconde('tunnel')
  const en = e.t >= seconde('anglais') && e.t < seconde('francais')
  const famille = e.t >= seconde('famille')
  if (dernierT < seconde('remous') && e.t >= seconde('remous') && e.t < seconde('remous') + 3) remous()
  dernierT = e.t

  racine.classList.add('traversee-active')
  racine.classList.toggle('traversee-tunnel', tunnel)
  if ((en ? 'en' : 'fr') !== langue) { appliquerLangue(en ? 'en' : 'fr'); indexAnnonce = -2 }

  const x = bandeau()
  x.el.classList.remove('trav--reel')
  x.titre.textContent = texte('traversee.bandeau.titre')
  x.coupe.textContent = texte('traversee.bandeau.coupe')
  x.quitter.textContent = texte('traversee.bandeau.quitter')
  x.quitter.hidden = false
  x.temps.textContent = `${mmss(e.t)} / ${mmss(e.duree)}`
  x.barre.style.transform = `scaleX(${Math.min(1, e.t / e.duree).toFixed(4)})`
  if (e.index !== indexAnnonce) {
    indexAnnonce = e.index
    dire(e.index < 0 ? texte('traversee.bandeau.depart')
      : `${texte(`traversee.evenements.${e.index}.titre`)}. ${texte(`traversee.evenements.${e.index}.texte`)}`)
  }
  const ev = evts()[evts().findIndex((v) => v.cle === 'famille')]
  x.lien.hidden = !famille || !ev || document.body.dataset.page === 'quiz'
  if (famille && ev) {
    x.lien.href = ev.href
    x.lien.textContent = texte(`traversee.evenements.${evts().indexOf(ev)}.lien`)
  }
  montrer(true)
  document.dispatchEvent(new CustomEvent('aube:traversee', { detail: e }))
}

function boucler() {
  clearInterval(minuteur)
  minuteur = setInterval(pas, 250)
  pas()
}

function nettoyer() {
  clearInterval(minuteur)
  debut = 0
  dernierT = -1
  indexAnnonce = -2
  ecrireDebut(0)
  signalerSW(0)
  racine.classList.remove('traversee-active', 'traversee-tunnel', 'traversee-remous')
  if (langue !== 'fr') appliquerLangue('fr')
}

function arriver() {
  nettoyer()
  const x = bandeau()
  x.quitter.hidden = true
  x.lien.hidden = true
  x.temps.textContent = ''
  x.coupe.textContent = ''
  x.barre.style.transform = 'scaleX(1)'
  dire(texte('traversee.bandeau.arrivee'))
  setTimeout(() => { if (!debut) etatReel() }, 3500)
  document.dispatchEvent(new CustomEvent('aube:traversee', { detail: etatTraversee() }))
}

/* départ, ou saut direct à la seconde `a` (boutons d'étapes) */
export function lancerTraversee(a = 0) {
  debut = Date.now() - a * 1000
  dernierT = a - 0.001
  indexAnnonce = -2
  ecrireDebut(debut)
  signalerSW(debut + T().duree * 1000)
  boucler()
}

export function arreterTraversee() {
  if (!debut) return
  nettoyer()
  etatReel()
  document.dispatchEvent(new CustomEvent('aube:traversee', { detail: etatTraversee() }))
}

/* ---------- vraie perte de réseau (hors simulation) ---------- */
let retourMinuteur = 0
function etatReel(retour = false) {
  if (debut) return
  const x = bandeau()
  clearTimeout(retourMinuteur)
  if (navigator.onLine === false) {
    x.el.classList.add('trav--reel')
    x.titre.textContent = texte('traversee.bandeau.horsLigne')
    x.temps.textContent = ''
    x.coupe.textContent = ''
    x.quitter.hidden = true
    x.lien.hidden = true
    x.barre.style.transform = 'scaleX(0)'
    dire(texte('traversee.bandeau.horsLigneTexte'))
    montrer(true)
  } else if (retour) {
    x.el.classList.remove('trav--reel')
    x.titre.textContent = ''
    dire(texte('traversee.bandeau.retour'))
    montrer(true)
    retourMinuteur = setTimeout(() => montrer(false), 3000)
  } else {
    montrer(false)
  }
}

let fait = false
export function initTraversee() {
  if (fait) return
  fait = true
  enregistrerSW()
  document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('[data-traversee]')
    if (!btn || btn.disabled) return
    if (debut) arreterTraversee()
    else lancerTraversee(0)
  })
  addEventListener('offline', () => etatReel())
  addEventListener('online', () => etatReel(true))
  // le contenu à chaud (commun.js) ré-écrit les textes en français
  document.addEventListener('aube:contenu', () => { if (langue !== 'fr') appliquerLangue(langue) })
  // reprise d'une traversée commencée sur une autre page
  debut = lireDebut()
  if (debut) {
    dernierT = (Date.now() - debut) / 1000   // pas de remous rejoué au changement de page
    signalerSW(debut + T().duree * 1000)
    boucler()
  } else {
    ecrireDebut(0)
    if (navigator.onLine === false) etatReel()
  }
  // un autre onglet lance / arrête : on suit
  addEventListener('storage', (e) => {
    if (e.key !== CLE) return
    const d = lireDebut()
    if (d && d !== debut) { debut = d; dernierT = (Date.now() - d) / 1000; boucler() }
    else if (!d && debut) { clearInterval(minuteur); debut = 0; racine.classList.remove('traversee-active', 'traversee-tunnel'); if (langue !== 'fr') appliquerLangue('fr'); etatReel() }
  })
}
