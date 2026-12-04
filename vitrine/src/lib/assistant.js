/* ============================================================
   GUIDE DU MUSÉE — bulle « i' » en bas à droite, TOUTES pages
   (commun.js → initAssistant).
   • Bulle (#llm-bulle) : ouvre / ferme le panneau (#llm-panneau),
     aria-expanded + aria-controls. Échap ou « × » ferment, le focus
     revient à la bulle.
   • Panneau NON modal (pas de voile, la visite continue dessous) :
     6 questions fréquentes en chips (.llm-chip) + champ libre
     (#llm-form / #llm-champ), fil de conversation #llm-fil (aria-live).
   • Réponse : POST api/llm.php {question, lang, historique} → le LLM
     tourne sur le GPU du PC de l'équipe (routeur du VPS). Réponse en
     texte brut (textContent, jamais de HTML injecté).
   • Fail-closed, jamais bloquant : routeur éteint / 503 / réseau
     coupé (mode traversée) / délai dépassé → message gracieux, le site
     reste utilisable. 429 → « réessayez dans une minute ».
   • FR | EN : libellés en [data-t] / [data-t-aria] / [data-ta-placeholder],
     retraduits par lib/langue.js à la bascule ; les chips envoient la
     question dans la langue affichée.
   • Mouvement : apparition « matérialisée » (flou + échelle depuis la
     bulle, ressort CSS, interruptible : un nouvel appui repart de la
     position courante) ; reduced-motion → fondu seul (assistant.css).
   Zéro dépendance.
   ============================================================ */
import { CONFIG } from '../config.js'
import { texte, langueCourante, paramLangue } from './langue.js'
import '../styles/assistant.css'

const DELAI_MS = 25000                 // > timeout serveur (20 s) : c'est le serveur qui tranche
const HISTO_MAX = 4                    // messages renvoyés pour le contexte (2 échanges)
const NS = 'http://www.w3.org/2000/svg'

let bulle = null, panneau = null, fil = null, champ = null, envoyer = null
let ouvert = false, enCours = false, minuteurFermeture = 0
const historique = []

function el(tag, attrs, txt) {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v)
  if (txt != null) n.textContent = txt
  return n
}

/* Icône « i' » (esprit du logo Nuit de l'Info) : bulle de dialogue + i + apostrophe.
   SVG inline, couleurs = currentColor (+ point en --warn via CSS). */
function icone() {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', '0 0 48 48')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  svg.classList.add('llm-icone')
  const forme = (d, cls) => {
    const p = document.createElementNS(NS, 'path')
    p.setAttribute('d', d)
    if (cls) p.setAttribute('class', cls)
    svg.appendChild(p)
  }
  // bulle : rond doux, queue en bas à droite (vers le coin où elle vit)
  forme('M24 5C13.5 5 5 12.9 5 22.6c0 5.3 2.5 10 6.5 13.2L10 43l8.2-4.1c1.8.5 3.8.8 5.8.8 10.5 0 19-7.9 19-17.6S34.5 5 24 5Z', 'llm-icone-bulle')
  // i : point (lune d'or) + fût
  forme('M21.2 15.4a2.9 2.9 0 1 1 5.8 0 2.9 2.9 0 0 1-5.8 0Z', 'llm-icone-point')
  forme('M21.6 21.2h5v11.6h2.2v3.6h-9.6v-3.6h2.4Z', 'llm-icone-i')
  // apostrophe
  forme('M31.4 12.6h3.6l-1.6 7.2h-2.6Z', 'llm-icone-i')
  return svg
}

function construireBulle() {
  const b = el('button', {
    type: 'button', id: 'llm-bulle', class: 'llm-bulle',
    'aria-expanded': 'false', 'aria-controls': 'llm-panneau',
    'data-t-aria': 'site.assistant.bulle', 'aria-label': texte('site.assistant.bulle')
  })
  b.appendChild(icone())
  b.addEventListener('click', () => (ouvert ? fermer() : ouvrir()))
  document.body.appendChild(b)
  return b
}

function construirePanneau() {
  const p = el('section', { id: 'llm-panneau', class: 'llm-panneau', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'llm-titre', 'aria-describedby': 'llm-sous-titre', 'data-ton': 'sombre', hidden: '' })

  const tete = el('header', { class: 'llm-tete' })
  const marque = el('span', { class: 'llm-tete-icone' })
  marque.appendChild(icone())
  const titres = el('div', { class: 'llm-titres' })
  titres.append(
    el('h2', { id: 'llm-titre', class: 'llm-titre', tabindex: '-1', 'data-t': 'site.assistant.titre' }, texte('site.assistant.titre')),
    el('p', { id: 'llm-sous-titre', class: 'llm-sous-titre', 'data-t': 'site.assistant.sousTitre' }, texte('site.assistant.sousTitre'))
  )
  const croix = el('button', { type: 'button', class: 'llm-fermer', 'data-t-aria': 'site.assistant.fermer', 'aria-label': texte('site.assistant.fermer') })
  croix.appendChild(el('span', { 'aria-hidden': 'true' }, '×'))
  croix.addEventListener('click', () => fermer())
  tete.append(marque, titres, croix)

  fil = el('div', { id: 'llm-fil', class: 'llm-fil', role: 'log', 'aria-live': 'polite', 'aria-relevant': 'additions', 'data-t-aria': 'site.assistant.fil', 'aria-label': texte('site.assistant.fil') })
  fil.appendChild(message('guide', texte('site.assistant.accueil'), 'site.assistant.accueil'))

  // questions fréquentes : envoyées telles qu'affichées (FR ou EN)
  const sugg = el('div', { class: 'llm-suggestions', role: 'group', 'data-t-aria': 'site.assistant.suggestions', 'aria-label': texte('site.assistant.suggestions') })
  for (const cle of Object.keys(CONFIG.site.assistant.questions)) {
    const chemin = `site.assistant.questions.${cle}`
    const c = el('button', { type: 'button', class: 'llm-chip', 'data-q': cle, 'data-t': chemin }, texte(chemin))
    c.addEventListener('click', () => demander(c.textContent))
    sugg.appendChild(c)
  }

  const form = el('form', { id: 'llm-form', class: 'llm-form', novalidate: '' })
  const lab = el('label', { for: 'llm-champ', class: 'llm-cache', 'data-t': 'site.assistant.champ' }, texte('site.assistant.champ'))
  champ = el('input', {
    id: 'llm-champ', class: 'llm-champ', type: 'text', name: 'question', maxlength: '500', autocomplete: 'off', enterkeyhint: 'send',
    'data-ta-placeholder': 'site.assistant.placeholder', placeholder: texte('site.assistant.placeholder')
  })
  envoyer = el('button', { type: 'submit', class: 'llm-envoyer', 'data-t-aria': 'site.assistant.envoyer', 'aria-label': texte('site.assistant.envoyer') })
  const fleche = document.createElementNS(NS, 'svg')
  fleche.setAttribute('viewBox', '0 0 24 24'); fleche.setAttribute('aria-hidden', 'true'); fleche.setAttribute('focusable', 'false')
  const fp = document.createElementNS(NS, 'path')
  fp.setAttribute('d', 'M12 19V5m0 0-6 6m6-6 6 6')
  fleche.appendChild(fp)
  envoyer.appendChild(fleche)
  form.append(lab, champ, envoyer)
  form.addEventListener('submit', (e) => { e.preventDefault(); demander(champ.value) })

  p.append(tete, fil, sugg, form)
  p.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); fermer() } })
  // fin du fondu de fermeture → hidden (sauf si rouvert entre-temps : interruptible)
  p.addEventListener('transitionend', (e) => { if (e.target === p && e.propertyName === 'opacity' && !ouvert) cacher() })
  document.body.appendChild(p)
  return p
}

/* une bulle de conversation ; cle = chemin de config (texte retraduit à la bascule) */
function message(qui, txt, cle) {
  const m = el('div', { class: `llm-msg llm-msg--${qui}` })
  m.appendChild(el('span', { class: 'llm-cache', 'data-t': `site.assistant.${qui === 'vous' ? 'vous' : 'guide'}` }, texte(`site.assistant.${qui === 'vous' ? 'vous' : 'guide'}`)))
  const corps = el('p', cle ? { class: 'llm-msg-texte', 'data-t': cle } : { class: 'llm-msg-texte' }, txt)
  m.appendChild(corps)
  return m
}

function ajouter(n) {
  fil.appendChild(n)
  fil.scrollTop = fil.scrollHeight
  return n
}

function cacher() {
  clearTimeout(minuteurFermeture)
  if (!ouvert && panneau) panneau.hidden = true
}

export function ouvrir() {
  if (!panneau) panneau = construirePanneau()
  clearTimeout(minuteurFermeture)
  ouvert = true
  panneau.hidden = false
  bulle.setAttribute('aria-expanded', 'true')
  document.documentElement.classList.add('llm-actif')
  void panneau.offsetWidth          // état de départ posé → la transition part de là (ou de la position courante)
  panneau.classList.add('llm-panneau--ouvert')
  // souris/clavier : focus dans le champ ; tactile : sur le titre (pas de clavier qui surgit)
  const tactile = window.matchMedia('(pointer: coarse)').matches
  ;(tactile ? panneau.querySelector('#llm-titre') : champ).focus({ preventScroll: true })
}

export function fermer({ focus = true } = {}) {
  if (!panneau || !ouvert) return
  ouvert = false
  panneau.classList.remove('llm-panneau--ouvert')
  bulle.setAttribute('aria-expanded', 'false')
  document.documentElement.classList.remove('llm-actif')
  minuteurFermeture = setTimeout(cacher, 450)     // filet si transitionend ne vient pas (onglet caché…)
  if (focus) bulle.focus({ preventScroll: true })
}

/* ---------- question → réponse ---------- */
async function demander(brut) {
  const question = String(brut || '').trim().slice(0, 500)
  if (!question) {
    ajouter(message('guide', texte('site.assistant.erreurs.vide'), 'site.assistant.erreurs.vide')).classList.add('llm-msg--note')
    champ.focus({ preventScroll: true })
    return
  }
  if (enCours) return
  enCours = true
  panneau.setAttribute('aria-busy', 'true')
  envoyer.disabled = true
  panneau.querySelectorAll('.llm-chip').forEach((c) => { c.disabled = true })
  champ.value = ''
  ajouter(message('vous', question))
  const attente = ajouter(message('guide', texte('site.assistant.attente'), 'site.assistant.attente'))
  attente.classList.add('llm-msg--attente')

  const abandon = new AbortController()
  const minuteur = setTimeout(() => abandon.abort(), DELAI_MS)
  let reponse = null, cleErreur = 'site.assistant.erreurs.indispo'
  try {
    const r = await fetch('api/llm.php' + paramLangue(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, lang: langueCourante(), historique: historique.slice(-HISTO_MAX) }),
      credentials: 'omit',
      cache: 'no-store',
      signal: abandon.signal
    })
    const json = await r.json().catch(() => null)
    if (r.ok && json && json.ok && typeof json.reponse === 'string' && json.reponse.trim()) reponse = json.reponse.trim()
    else if (r.status === 429) cleErreur = 'site.assistant.erreurs.tropVite'
  } catch { /* réseau coupé, délai dépassé, serveur muet : message gracieux */ }
  clearTimeout(minuteur)

  attente.remove()
  if (reponse) {
    ajouter(message('guide', reponse))
    historique.push({ role: 'user', content: question }, { role: 'assistant', content: reponse })
    if (historique.length > HISTO_MAX) historique.splice(0, historique.length - HISTO_MAX)
  } else {
    ajouter(message('guide', texte(cleErreur), cleErreur)).classList.add('llm-msg--erreur')
  }
  enCours = false
  panneau.removeAttribute('aria-busy')
  envoyer.disabled = false
  panneau.querySelectorAll('.llm-chip').forEach((c) => { c.disabled = false })
  if (ouvert && !window.matchMedia('(pointer: coarse)').matches) champ.focus({ preventScroll: true })
}

let fait = false
export function initAssistant() {
  if (fait || !CONFIG.site?.assistant) return
  fait = true
  bulle = construireBulle()
  // Échap hors panneau (focus resté sur la bulle) ferme aussi
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ouvert && !panneau.contains(document.activeElement)) fermer() })
}
