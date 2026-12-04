/* ============================================================
   REPLIÉ — divulgation progressive, UN composant pour tout le site
   (lane texte, 04/12). Styles et LISTE des blocs : styles/replie.css
   (la règle pose --replie: 1 ; ce module ne fait que la lire).
   • Le texte reste intégral dans le DOM ; on enveloppe ses nœuds dans
     .replie-corps (borné) et on ajoute un <button> posé sur la dernière
     ligne visible (libellé en ::before → textContent du bloc inchangé).
   • Bouton visible seulement si le texte déborde réellement (mesuré,
     re-mesuré au redimensionnement et à la bascule FR | EN).
   • aria-expanded + aria-controls ; focus conservé sur le bouton ;
     ressort CSS interruptible (la transition repart de la hauteur
     affichée) ; reduced-motion → instantané.
   • État mémorisé par bloc pour la page (survit aux re-rendus JS :
     fiche boutique, liste d'avis, bascule de langue). Pas de
     restauration au rechargement : un bloc qui s'ouvrirait après le
     premier rendu décalerait la page (CLS).
   • Contenus injectés plus tard (boutique, avis, salle 8…) : pris en
     charge par un MutationObserver, dans la même tâche que le rendu
     (micro-tâche) → pas de décalage visible.
   Zéro dépendance.
   ============================================================ */
import '../styles/replie.css'
import { texte } from './langue.js'

const CANDIDATS = 'p, blockquote'
const ouverts = new Set()      // clés des blocs dépliés (mémoire de page)
const blocs = new Set()
let n = 0
let ro = null
const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const libelle = (ouvert) => texte(ouvert ? 'site.replie.moins' : 'site.replie.plus') || (ouvert ? 'Réduire' : 'Lire la suite')

function estCible(el) {
  if (el.classList.contains('replie') || el.closest('.replie-corps')) return false
  const cs = getComputedStyle(el)
  if (cs.getPropertyValue('--replie').trim() !== '1') return false
  // la propriété s'hérite : seul le bloc qui la porte en propre est une cible
  const p = el.parentElement
  return !p || getComputedStyle(p).getPropertyValue('--replie').trim() !== '1'
}

function cleDe(el) {
  if (el.dataset.t) return el.dataset.t
  const hote = el.closest('[id]')
  const sel = el.classList[0] ? `.${CSS.escape(el.classList[0])}` : el.tagName.toLowerCase()
  const pareils = hote ? [...hote.querySelectorAll(sel)] : []
  return `${location.search}|${hote ? hote.id : ''}|${el.className}|${el.tagName}|${Math.max(0, pareils.indexOf(el))}|${(el.textContent || '').trim().length}`
}

function libeller(el) {
  const b = el.querySelector(':scope > .replie-bouton')
  if (!b) return
  const ouvert = el.classList.contains('replie--ouvert')
  const l = libelle(ouvert)
  if (b.dataset.libelle !== l) b.dataset.libelle = l
  b.setAttribute('aria-expanded', String(ouvert))
}

/* déborde-t-il ? (replié) → bouton + fondu ; sinon rien du tout */
function mesurer(el) {
  if (!el.isConnected) { blocs.delete(el); ro?.unobserve(el); return }
  const b = el.querySelector(':scope > .replie-bouton')
  const corps = el.querySelector(':scope > .replie-corps')
  if (!b || !corps) return
  if (el.classList.contains('replie--ouvert')) { b.hidden = false; return }
  if (el.dataset.replieAnim) return
  const deborde = corps.scrollHeight - corps.clientHeight > 2
  b.hidden = !deborde
  el.classList.toggle('replie--coupe', deborde)
  if (deborde) el.style.setProperty('--replie-bw', `${Math.ceil(b.offsetWidth) + 6}px`)
}

function basculer(el) {
  const corps = el.querySelector(':scope > .replie-corps')
  const b = el.querySelector(':scope > .replie-bouton')
  const ouvrir = !el.classList.contains('replie--ouvert')
  const cle = el.dataset.replieCle
  if (ouvrir) ouverts.add(cle); else ouverts.delete(cle)
  const fin = () => {
    delete el.dataset.replieAnim
    corps.style.maxHeight = ''
    corps.removeEventListener('transitionend', surFin)
    if (!ouvrir) mesurer(el)
  }
  const surFin = (e) => { if (e.target === corps && e.propertyName === 'max-height') fin() }
  if (el._replieFin) corps.removeEventListener('transitionend', el._replieFin)
  el._replieFin = surFin
  if (reduit()) {
    el.classList.toggle('replie--ouvert', ouvrir)
    el.classList.toggle('replie--coupe', !ouvrir)
    libeller(el); fin()
    return
  }
  // départ = hauteur AFFICHÉE (interruptible : un second appui repart d'ici)
  const depart = corps.getBoundingClientRect().height
  el.dataset.replieAnim = '1'
  if (ouvrir) {
    el.classList.remove('replie--coupe')
    corps.style.maxHeight = `${depart}px`
    el.classList.add('replie--ouvert')
    libeller(el)
    void corps.offsetHeight
    corps.style.maxHeight = `${corps.scrollHeight}px`
  } else {
    corps.style.maxHeight = `${depart}px`
    el.classList.remove('replie--ouvert')
    libeller(el)
    void corps.offsetHeight
    corps.style.maxHeight = ''            // → var(--replie-h) : le ressort replie (fondu posé à l'arrivée)
    // le haut du bloc était sorti de l'écran : on le ramène (le bouton reste sous le doigt)
    const r = el.getBoundingClientRect()
    if (r.top < 0) scrollBy({ top: r.top - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--barre-h')) || 56) - 16, behavior: 'smooth' })
  }
  corps.addEventListener('transitionend', surFin)
  clearTimeout(el._replieSecours)
  el._replieSecours = setTimeout(() => { if (el.dataset.replieAnim) fin() }, 1200)   // filet si transitionend ne vient pas
  b.focus({ preventScroll: true })
}

function monter(el) {
  const corps = document.createElement(el.tagName === 'P' ? 'span' : 'div')
  corps.className = 'replie-corps'
  corps.id = `replie-${++n}`
  corps.append(...el.childNodes)
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'replie-bouton'
  b.hidden = true
  b.setAttribute('aria-controls', corps.id)
  b.addEventListener('click', () => basculer(el))
  el.dataset.replieCle = cleDe(el)
  el.append(corps, b)
  el.classList.add('replie')
  if (ouverts.has(el.dataset.replieCle)) el.classList.add('replie--ouvert')
  libeller(el)
  mesurer(el)
  blocs.add(el)
  ro?.observe(el)
}

function traiter(racine) {
  if (!(racine instanceof Element)) return
  if (racine.closest('.replie-corps, .replie-bouton')) return
  const liste = racine.matches(CANDIDATS) ? [racine] : []
  liste.push(...racine.querySelectorAll(CANDIDATS))
  for (const el of liste) if (estCible(el)) monter(el)
}

/* le texte d'un bloc [data-t] est réécrit DANS son corps (lib/langue.js, commun.js) */
export function corpsTexte(n) {
  return (n && n.querySelector && n.querySelector(':scope > .replie-corps')) || n
}

let fait = false
export function initReplie() {
  if (fait || !document.documentElement.classList.contains('js')) return
  fait = true
  let attente = 0
  const toutMesurer = () => { attente = 0; blocs.forEach(mesurer) }
  const plusTard = () => { if (!attente) attente = requestAnimationFrame(toutMesurer) }
  if ('ResizeObserver' in window) ro = new ResizeObserver(plusTard)
  traiter(document.body)
  new MutationObserver((muts) => {
    for (const m of muts) for (const nd of m.addedNodes) traiter(nd)
  }).observe(document.body, { childList: true, subtree: true })
  const relibeller = () => { blocs.forEach(libeller); plusTard() }
  document.addEventListener('aube:langue', relibeller)
  document.addEventListener('aube:contenu', relibeller)
  document.fonts?.ready?.then(plusTard)
}
