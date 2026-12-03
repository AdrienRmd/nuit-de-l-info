/* ============================================================
   LA FAILLE DU CURIEUX — ARG caché, toutes pages (commun.js).
   Fausse faille SCÉNARISÉE : rien d'exploitable, aucun secret réel,
   aucun appel réseau. Textes : CONFIG.faille (+ i18n.en.faille).

   Chaîne (chaque étape ne se voit que si on la cherche) :
   1. console du navigateur : message « anomalie détectée » à chaque
      chargement (texte dans la langue courante) → le code source de
      la salle des conservateurs, chiffre de César, clé = l'heure du
      sujet (16h39 → 16) ;
   2. a-propos.html : commentaire HTML chiffré (FR + EN) → « salle sept,
      le registre, touchez trois fois son titre » ;
   3. stats.html : trois appuis rapprochés sur le titre (souris, doigt
      ou stylet) → cartel n° 8 #arg-cartel, mot gravé en miroir ;
   4. bouton du cartel → console de maintenance #arg-console (mini
      terminal DOM, aucun accès réel) : le mot remis à l'endroit ouvre
      la porte 8 → interdite.html (src/pages/interdite.js).
   Le mot de passe n'est stocké que sous forme d'empreinte FNV-1a
   (32 bits) : pas de clair dans le bundle, sans prétention de sécurité.
   État : localStorage « aube.faille » = { etape, badge } (try/catch).
   ============================================================ */
import { CONFIG } from '../config.js'
import { texte, langueCourante } from './langue.js'

const CLE = 'aube.faille'
const EMPREINTE = 0x499b6781            // fnv1a('aurora')
const DELAI_APPUI = 650                 // ms max entre deux appuis du triple appui
const reduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------- état local ---------- */
export function lireEtat() {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) || 'null')
    return v && typeof v === 'object' ? { etape: Number(v.etape) || 0, badge: typeof v.badge === 'string' ? v.badge : null } : { etape: 0, badge: null }
  } catch { return { etape: 0, badge: null } }
}
export function ecrireEtat(maj) {
  const e = { ...lireEtat(), ...maj }
  e.etape = Math.max(lireEtat().etape, e.etape || 0)   // on ne recule jamais (sauf oublier())
  try { localStorage.setItem(CLE, JSON.stringify(e)) } catch { /* stockage indisponible : le parcours vaut pour cette page */ }
  return e
}
export function oublier() {
  try { localStorage.removeItem(CLE) } catch { /* rien à oublier */ }
}

/* FNV-1a 32 bits : multiplie/xor octet par octet (Math.imul = produit
   32 bits exact), >>> 0 ramène en entier non signé. */
export function fnv1a(s) {
  let h = 0x811c9dc5
  for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0 }
  return h
}
export const motJuste = (s) => fnv1a(String(s).trim().toLowerCase()) === EMPREINTE

/* ---------- 1. console ----------
   Les styles %c ne lisent pas les variables CSS : on prend leurs
   VALEURS calculées (palette variables.css, zéro teinte en dur). */
function messageConsole() {
  const css = getComputedStyle(document.documentElement)
  const v = (n) => css.getPropertyValue(n).trim()
  const titre = `font: 600 13px ${v('--font-mono')}; color: ${v('--warn')}; background: ${v('--bg-deep')}; padding: 6px 10px; border-left: 3px solid ${v('--warn')}`
  const ligne = `font: 12px/1.6 ${v('--font-mono')}; color: ${v('--accent')}`
  const fin = `font: italic 12px/1.6 ${v('--font-mono')}; color: ${v('--muted')}`
  const lignes = texte('faille.console.lignes')
  const lignesEn = langueCourante() === 'en' ? CONFIG.i18n?.en?.faille?.console?.lignes : null
  const corps = (Array.isArray(lignesEn) ? lignesEn : Array.isArray(lignes) ? lignes : []).map((l) => '  ' + l).join('\n')
  console.log(`%c${texte('faille.console.titre')}%c\n\n${corps}\n\n%c  ${texte('faille.console.fin')}`, titre, ligne, fin)
}

/* ---------- helpers DOM ---------- */
function el(tag, classe, chemin, attrs = {}) {
  const n = document.createElement(tag)
  if (classe) n.className = classe
  if (chemin) { n.dataset.t = chemin; n.textContent = texte(chemin) }
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
  return n
}

/* ---------- 3. triple appui sur le titre du registre ---------- */
function initRegistre() {
  const titre = document.querySelector('body[data-page="stats"] .tete-titre')
  if (!titre) return
  let n = 0, dernier = 0
  titre.addEventListener('click', () => {
    const t = performance.now()
    n = t - dernier < DELAI_APPUI ? n + 1 : 1
    dernier = t
    if (n < 3) return
    n = 0
    try { window.getSelection()?.removeAllRanges() } catch { /* sélection du triple clic */ }
    reveler(titre.closest('header') || titre)
  })
}

let cartel = null
function reveler(apres) {
  ecrireEtat({ etape: 3 })
  if (!cartel) {
    cartel = el('aside', 'arg-cartel cadre', null, { id: 'arg-cartel', 'aria-labelledby': 'arg-cartel-titre', tabindex: '-1' })
    const carte = el('div', 'arg-cartel-carte')
    carte.append(
      el('p', 'arg-cartel-sur', 'faille.cartel.surtitre'),
      el('h2', 'arg-cartel-titre', 'faille.cartel.titre', { id: 'arg-cartel-titre' }),
      el('p', 'arg-cartel-texte', 'faille.cartel.texte'),
      el('p', 'arg-inscription', 'faille.cartel.inscription', { id: 'arg-inscription', translate: 'no' })
    )
    const ouvrir = el('button', 'btn btn--petit arg-ouvrir', 'faille.cartel.ouvrir', { id: 'arg-ouvrir', type: 'button', 'aria-controls': 'arg-console', 'aria-expanded': 'false' })
    ouvrir.addEventListener('click', () => ouvrirConsole(ouvrir))
    carte.append(ouvrir)
    cartel.append(carte)
    apres.after(cartel)
    // ressort CSS : l'état initial est posé, la classe arrive à la frame suivante
    requestAnimationFrame(() => requestAnimationFrame(() => cartel.classList.add('arg-visible')))
  }
  cartel.focus({ preventScroll: true })
  cartel.scrollIntoView({ block: 'nearest', behavior: reduit() ? 'auto' : 'smooth' })
}

/* ---------- 4. console de maintenance ---------- */
let terminal = null, journal = null, saisie = null, essais = 0, declencheur = null
function ligne(classe, chemin, brut) {
  const p = el('p', `arg-ligne ${classe || ''}`.trim(), chemin)
  if (brut != null) p.textContent = brut
  journal.append(p)
  journal.scrollTop = journal.scrollHeight
  return p
}

function construireConsole() {
  terminal = el('div', 'arg-console', null, { id: 'arg-console', role: 'dialog', 'aria-labelledby': 'arg-console-titre', hidden: '' })
  const tete = el('div', 'arg-console-tete')
  const points = el('span', 'arg-points', null, { 'aria-hidden': 'true' })
  points.append(el('i'), el('i'), el('i'))
  const fermer = el('button', 'arg-fermer', null, { id: 'arg-fermer', type: 'button', 'data-t-aria': 'faille.terminal.fermer', 'aria-label': texte('faille.terminal.fermer') })
  fermer.textContent = '×'
  fermer.addEventListener('click', fermerConsole)
  tete.append(points, el('p', 'arg-console-titre', 'faille.terminal.titre', { id: 'arg-console-titre', translate: 'no' }), fermer)
  journal = el('div', 'arg-journal', null, { id: 'arg-journal', 'aria-live': 'polite' })
  const form = el('form', 'arg-form', null, { id: 'arg-form', autocomplete: 'off' })
  const lab = el('label', 'sr', 'faille.terminal.libelle', { for: 'arg-saisie' })
  const invite = el('span', 'arg-invite', null, { 'aria-hidden': 'true', translate: 'no' })
  invite.textContent = 'maint@aube:~$'
  saisie = el('input', 'arg-saisie', null, {
    id: 'arg-saisie', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
    enterkeyhint: 'send', 'data-ta-placeholder': 'faille.terminal.invite', placeholder: texte('faille.terminal.invite')
  })
  form.append(lab, invite, saisie)
  form.addEventListener('submit', (e) => { e.preventDefault(); soumettre() })
  terminal.append(tete, journal, form)
  terminal.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); fermerConsole() } })
  ;(cartel || document.querySelector('main') || document.body).append(terminal)
  ;['0', '1', '2'].forEach((i) => ligne(i === '0' ? 'arg-ligne--mut' : '', `faille.terminal.accueil.${i}`))
}

function ouvrirConsole(btn) {
  declencheur = btn || null
  if (!terminal) construireConsole()
  terminal.hidden = false
  if (btn) btn.setAttribute('aria-expanded', 'true')
  requestAnimationFrame(() => terminal.classList.add('arg-visible'))
  saisie.focus({ preventScroll: true })
  terminal.scrollIntoView({ block: 'nearest', behavior: reduit() ? 'auto' : 'smooth' })
}

function fermerConsole() {
  if (!terminal) return
  terminal.classList.remove('arg-visible')
  terminal.hidden = true
  if (declencheur) { declencheur.setAttribute('aria-expanded', 'false'); declencheur.focus() }
}

function soumettre() {
  const v = saisie.value.trim()
  saisie.value = ''
  if (!v) return
  ligne('arg-ligne--saisie', null, `> ${'•'.repeat(Math.min(v.length, 24))}`)
  const mot = v.toLowerCase()
  if (mot === 'aide' || mot === 'help' || mot === '?') { ligne('arg-ligne--warn', 'faille.terminal.aide'); return }
  if (mot === 'exit' || mot === 'quitter' || mot === 'quit') { ligne('arg-ligne--mut', 'faille.terminal.quitter'); setTimeout(fermerConsole, reduit() ? 0 : 420); return }
  if (motJuste(v)) {
    ecrireEtat({ etape: 4 })
    ligne('arg-ligne--ok', 'faille.terminal.ok')
    if (!document.getElementById('arg-porte')) {
      const p = el('p', 'arg-ligne arg-ligne--porte')
      const a = el('a', 'btn btn--petit arg-porte', 'faille.terminal.entrer', { id: 'arg-porte', href: './interdite.html' })
      p.append(a)
      journal.append(p)
      journal.scrollTop = journal.scrollHeight
      a.focus({ preventScroll: true })
      a.scrollIntoView({ block: 'nearest', behavior: reduit() ? 'auto' : 'smooth' })
    }
    saisie.disabled = true
    return
  }
  essais++
  const refus = ligne('arg-ligne--ko', null, `${texte('faille.terminal.refus')} (${texte('faille.terminal.essai')} ${essais})`)
  refus.classList.add('arg-secousse')
  if (essais % 3 === 0) ligne('arg-ligne--warn', 'faille.terminal.aide')
}

let fait = false
export function initFaille() {
  if (fait) return
  fait = true
  try { messageConsole() } catch { /* console indisponible */ }
  initRegistre()
}
