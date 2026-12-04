/* ============================================================
   LANGUE — FR (défaut) / EN, toutes pages (commun.js → initLangue).
   • langue CHOISIE par le visiteur : bascule FR | EN de la barre,
     gardée dans CE navigateur (localStorage « aube.langue »), rien
     côté serveur. Suit les autres onglets (événement storage).
   • langue IMPOSÉE (prioritaire, temporaire) : « Contrôle britannique »
     du mode traversée (lib/traversee.js → imposerLangue('en'), puis
     imposerLangue(null) → retour à la langue choisie).
   • texte(chemin) : CONFIG.i18n.en si la clé existe en anglais, sinon
     le français. appliquerLangue() réécrit les [data-t], le titre
     d'onglet, <html lang>, puis émet « aube:langue ».
   Zéro dépendance.
   ============================================================ */
import { CONFIG } from '../config.js'
import { typo, lire } from './typo.js'
import { corpsTexte } from './replie.js'

const CLE = 'aube.langue'
const LANGUES = ['fr', 'en']
const racine = document.documentElement

function lireChoix() {
  try { const v = localStorage.getItem(CLE); return LANGUES.includes(v) ? v : 'fr' } catch { return 'fr' }
}

let langue = 'fr'          // langue affichée
let choisie = 'fr'         // choix du visiteur (persistant)
let imposee = null         // imposée par un événement (traversée)
export const langueCourante = () => langue
export const langueChoisie = () => choisie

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
    const c = corpsTexte(n)   // bloc replié (lib/replie.js) : le texte vit dans son corps
    if (typeof v === 'string' && c.textContent !== v) c.textContent = v
  })
  document.querySelectorAll('[data-t-aria]').forEach((n) => {
    const v = texte(n.dataset.tAria)
    if (typeof v === 'string') n.setAttribute('aria-label', v)
  })
  traduireAttributs(document)
  const st = document.getElementById('topbar-status')
  const ph = racine.dataset.phase
  if (st && ph) st.textContent = texte(`site.statut.${ph}`)
  const page = document.body.dataset.page
  const titre = page === 'accueil' ? texte('meta.titre') : texte(`pages.${page}.titreOnglet`)
  if (typeof titre === 'string') document.title = titre
  document.dispatchEvent(new CustomEvent('aube:langue', { detail: { langue: l } }))
}

/* attributs annotés au build (lib/rendu.js → annoter) : data-ta-<attr>="chemin" */
const ATTRS_T = ['aria-label', 'title', 'placeholder', 'alt', 'content', 'data-aide']
function traduireAttributs(racineDom) {
  for (const a of ATTRS_T) {
    const sel = `[data-ta-${a}]`
    const ns = [...racineDom.querySelectorAll(sel)]
    if (racineDom.matches && racineDom.matches(sel)) ns.push(racineDom)
    for (const n of ns) {
      const v = texte(n.getAttribute(`data-ta-${a}`))
      if (typeof v === 'string' && n.getAttribute(a) !== v) n.setAttribute(a, v)
    }
  }
}

/* ---------- contenus de données (data/*.json, embarqués) ----------
   Surcouche anglaise PAR ÉLÉMENT : un objet peut porter une clé « en »
   (même forme, partielle) ; en anglais elle est fusionnée par-dessus le
   français (tableaux d'objets : élément par élément, tableaux de textes :
   remplacés). La clé « en » n'est jamais exposée au rendu. Le français
   reste la source (admin, cli.php) ; un champ sans traduction reste FR. */
function fusionEn(fr, en) {
  if (Array.isArray(fr) && Array.isArray(en)) {
    return fr.map((x, i) => (i < en.length && en[i] != null ? fusionEn(x, en[i]) : x))
  }
  if (fr && en && typeof fr === 'object' && typeof en === 'object' && !Array.isArray(fr) && !Array.isArray(en)) {
    const o = { ...fr }
    for (const k of Object.keys(en)) if (k !== '__proto__' && k !== 'constructor') o[k] = k in fr ? fusionEn(fr[k], en[k]) : en[k]
    return o
  }
  return typeof en === typeof fr || fr == null ? en : fr
}
export function localiser(x, l = langue) {
  if (Array.isArray(x)) return x.map((v) => localiser(v, l))
  if (!x || typeof x !== 'object') return x
  const { en, ...fr } = x
  const base = {}
  for (const k of Object.keys(fr)) base[k] = localiser(fr[k], l)
  return l === 'en' && en && typeof en === 'object' ? fusionEn(base, en) : base
}
/* bloc de CONFIG (objet) dans la langue courante : FR + clés i18n.en par-dessus */
export function texteObjet(chemin) {
  const fr = lire(CONFIG, chemin)
  const en = langue === 'en' ? lire(CONFIG.i18n && CONFIG.i18n.en, chemin) : undefined
  return en === undefined ? fr : fusionEn(fr, en)
}
/* paramètre de langue des appels API (api/*.php : messages, indices, explications) */
export const paramLangue = (sep = '?') => (langue === 'en' ? `${sep}lang=en` : '')

/* contenu construit APRÈS coup (sections de l'accueil, listes des pages) :
   en anglais, tout nouveau [data-t] est traduit dès son insertion */
let observateur = null
function suivreAjouts(actif) {
  if (!actif) { if (observateur) observateur.disconnect(); observateur = null; return }
  if (observateur || !window.MutationObserver) return
  observateur = new MutationObserver((ms) => {
    if (langue === 'fr') return
    for (const mu of ms) for (const n of mu.addedNodes) {
      if (n.nodeType !== 1) continue
      const cibles = n.matches('[data-t]') ? [n, ...n.querySelectorAll('[data-t]')] : n.querySelectorAll('[data-t]')
      for (const c of cibles) {
        const v = texte(c.dataset.t)
        if (typeof v === 'string' && c.textContent !== v) c.textContent = v
      }
      traduireAttributs(n)
    }
  })
  observateur.observe(document.body, { childList: true, subtree: true })
}

/* applique la langue effective (imposée sinon choisie) ; true si elle a changé */
function synchroniser(force = false) {
  const cible = imposee || choisie
  majBascule()
  if (cible === langue && !force) return false
  appliquerLangue(cible)
  suivreAjouts(cible !== 'fr')
  return true
}

/* traversée : 'en' pendant le contrôle britannique, null ensuite */
export function imposerLangue(l) {
  imposee = LANGUES.includes(l) ? l : null
  return synchroniser()
}

export function choisirLangue(l) {
  if (!LANGUES.includes(l)) return
  choisie = l
  try { l === 'fr' ? localStorage.removeItem(CLE) : localStorage.setItem(CLE, l) } catch { /* stockage indisponible : choix pour cette page */ }
  synchroniser()
}

/* bascule FR | EN (rendue au build par lib/rendu.js) : aria-pressed = choix du visiteur */
function majBascule() {
  document.querySelectorAll('.langue').forEach((g) => {
    g.dataset.langue = choisie
    g.querySelectorAll('[data-langue-choix]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.langueChoix === choisie)))
  })
}

let fait = false
export function initLangue() {
  if (fait) return
  fait = true
  choisie = lireChoix()
  synchroniser()
  // ressort du pouce seulement après la 1re pose (pas d'animation au chargement)
  requestAnimationFrame(() => document.querySelectorAll('.langue').forEach((g) => g.classList.add('pret')))
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-langue-choix]')
    if (b) choisirLangue(b.dataset.langueChoix)
  })
  // le contenu à chaud (commun.js) ré-écrit les [data-t] en français
  document.addEventListener('aube:contenu', () => { if (langue !== 'fr') appliquerLangue(langue) })
  // un autre onglet change de langue : on suit
  addEventListener('storage', (e) => {
    if (e.key !== CLE && e.key !== null) return
    choisie = lireChoix()
    synchroniser()
  })
}
