/* ============================================================
   AUDIENCE — bandeau de consentement + compteur maison (défi
   « Conforme by design »). Toutes pages (commun.js → initAudience).
   • 1er chargement sans choix : bandeau discret en bas (non bloquant,
     pas de voile), « Accepter » et « Refuser » CÔTE À CÔTE, même
     taille, même style, même nombre de clics (1).
   • Choix gardé dans CE navigateur : localStorage « aube.audience »
     = {"c":"oui"|"non","t":<ms>}, redemandé après 6 mois (CNIL).
   • « oui » → POST api/audience.php {page} (credentials: 'omit' : pas
     même le cookie de session). « non » ou pas de choix → AUCUNE
     requête de mesure. Rien d'autre n'est envoyé (cf. lib/audience.php).
   • Pied de page #aud-gerer : rouvre le bandeau (retrait aussi simple
     que l'accord). Suit les autres onglets (événement storage).
   IDs : #aud-bandeau, #aud-titre, #aud-texte, #aud-etat, #aud-accepter,
   #aud-refuser, #aud-plus, #aud-fermer, #aud-gerer (pied).
   Événement émis : « aube:audience » {detail: {choix, compte}}.
   ============================================================ */
import { CONFIG } from '../config.js'
import { texte } from './langue.js'

const CLE = 'aube.audience'
const VALIDITE = 1000 * 60 * 60 * 24 * 182   // ≈ 6 mois
const PAGES = ['accueil', 'jeu', 'quiz', 'boutique', 'equipe', 'asso', 'mentions', 'jury', 'traversee', 'connexion', 'espace', 'stats']

/* 'oui' | 'non' | null (pas de choix, ou choix expiré / illisible) */
export function choixAudience() {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) || 'null')
    if (v && (v.c === 'oui' || v.c === 'non') && typeof v.t === 'number' && Date.now() - v.t < VALIDITE) return v.c
  } catch { /* stockage indisponible ou valeur cassée : pas de choix */ }
  return null
}

function memoriser(c) {
  try { localStorage.setItem(CLE, JSON.stringify({ c, t: Date.now() })) } catch { /* choix pour cette page seulement */ }
}

/* Comptage de la page courante : une seule fois par chargement, et
   SEULEMENT si le choix est « oui ». Résout true si la vue est comptée. */
let envoi = null
export function compterPage() {
  if (envoi) return envoi
  const page = document.body.dataset.page
  if (choixAudience() !== 'oui' || !PAGES.includes(page)) return Promise.resolve(false)
  envoi = fetch('api/audience.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ page }),
    credentials: 'omit',
    cache: 'no-store',
    keepalive: true
  }).then((r) => r.ok).catch(() => false)
  envoi.then((compte) => document.dispatchEvent(new CustomEvent('aube:audience', { detail: { choix: 'oui', compte } })))
  return envoi
}
/* promesse du comptage de CETTE page (stats.html attend sa propre vue) */
export const comptageEnCours = () => envoi || Promise.resolve(false)

/* ---------- bandeau ---------- */
let bandeau = null
let retourFocus = null

function el(tag, attrs, txt) {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v)
  if (txt != null) n.textContent = txt
  return n
}

function construire() {
  const a = CONFIG.site.audience
  const b = el('section', { id: 'aud-bandeau', class: 'aud', 'aria-labelledby': 'aud-titre', 'data-ton': 'sombre', hidden: '' })
  const corps = el('div', { class: 'aud-corps' })
  corps.append(
    el('h2', { id: 'aud-titre', class: 'aud-titre', 'data-t': 'site.audience.titre' }, texte('site.audience.titre')),
    el('p', { id: 'aud-texte', class: 'aud-texte', 'data-t': 'site.audience.texte' }, texte('site.audience.texte'))
  )
  const etat = el('p', { id: 'aud-etat', class: 'aud-etat', hidden: '' })
  const liens = el('p', { class: 'aud-liens' })
  liens.append(el('a', { id: 'aud-plus', href: a.plusHref, 'data-t': 'site.audience.plus' }, texte('site.audience.plus')))
  corps.append(etat, liens)
  // Accepter / Refuser : même classe, même taille, même place visuelle (refus aussi simple)
  const actions = el('div', { class: 'aud-actions' })
  const refuser = el('button', { type: 'button', id: 'aud-refuser', class: 'btn btn--petit aud-choix', 'data-choix': 'non', 'data-t': 'site.audience.refuser' }, texte('site.audience.refuser'))
  const accepter = el('button', { type: 'button', id: 'aud-accepter', class: 'btn btn--petit aud-choix', 'data-choix': 'oui', 'data-t': 'site.audience.accepter' }, texte('site.audience.accepter'))
  actions.append(refuser, accepter)
  const fermer = el('button', { type: 'button', id: 'aud-fermer', class: 'aud-fermer', 'data-t-aria': 'site.audience.fermer', 'aria-label': texte('site.audience.fermer'), hidden: '' }, '×')
  b.append(corps, actions, fermer)
  document.body.appendChild(b)
  b.addEventListener('click', (e) => {
    const c = e.target.closest('[data-choix]')
    if (c) return choisir(c.dataset.choix)
    if (e.target.closest('#aud-fermer')) masquer()
  })
  b.addEventListener('keydown', (e) => { if (e.key === 'Escape' && choixAudience()) masquer() })
  return b
}

function majEtat() {
  if (!bandeau) return
  const c = choixAudience()
  const etat = bandeau.querySelector('#aud-etat')
  etat.hidden = !c
  if (c) { etat.dataset.t = `site.audience.etat.${c}`; etat.textContent = texte(`site.audience.etat.${c}`) }
  // un choix existe déjà : le bandeau rouvert se referme sans rien changer
  bandeau.querySelector('#aud-fermer').hidden = !c
  bandeau.querySelectorAll('[data-choix]').forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.choix === c)))
}

export function ouvrirBandeau(focus = false) {
  if (!bandeau) bandeau = construire()
  majEtat()
  bandeau.hidden = false
  empiler()
  requestAnimationFrame(() => { empiler(); bandeau.classList.add('aud--visible') })
  if (focus) {
    retourFocus = document.activeElement
    bandeau.querySelector('#aud-accepter').focus({ preventScroll: true })
  }
}

function masquer() {
  if (!bandeau) return
  bandeau.classList.remove('aud--visible')
  bandeau.hidden = true
  if (retourFocus && document.contains(retourFocus)) retourFocus.focus({ preventScroll: true })
  retourFocus = null
}

function choisir(c) {
  memoriser(c)
  masquer()
  if (c === 'oui') compterPage()
  document.dispatchEvent(new CustomEvent('aube:audience', { detail: { choix: c, compte: false } }))
}

/* Cohabitation avec le bandeau du mode traversée (même coin bas, z 860) :
   s'il est visible, le bandeau d'audience s'empile AU-DESSUS (rien n'est masqué). */
function empiler() {
  if (!bandeau) return
  const trav = document.querySelector('.trav.trav--visible')
  // bas du bandeau = 10 px au-dessus du haut du bandeau traversée (position de repos, hors ressort)
  if (trav) bandeau.style.bottom = `${Math.round(innerHeight - trav.getBoundingClientRect().bottom + trav.offsetHeight + 10)}px`
  else bandeau.style.removeProperty('bottom')
}

let fait = false
export function initAudience() {
  if (fait) return
  fait = true
  if (choixAudience() === 'oui') compterPage()
  else if (!choixAudience()) ouvrirBandeau(false)   // pas de vol de focus au chargement
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('#aud-gerer, [data-aud-gerer]')) { e.preventDefault(); ouvrirBandeau(true) }
  })
  document.addEventListener('aube:langue', majEtat)
  document.addEventListener('aube:traversee', () => requestAnimationFrame(empiler))
  addEventListener('resize', empiler, { passive: true })
  document.addEventListener('transitionend', (e) => { if (e.target.classList && e.target.classList.contains('trav')) empiler() })
  addEventListener('storage', (e) => {
    if (e.key !== CLE && e.key !== null) return
    if (choixAudience()) masquer()
    if (choixAudience() === 'oui') compterPage()
    majEtat()
    document.dispatchEvent(new CustomEvent('aube:audience', { detail: { choix: choixAudience(), compte: false } }))
  })
}
