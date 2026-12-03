/* ============================================================
   ÉQUIPE / MENTIONS — contenu depuis data/equipe.json (admin) :
   [data-equipe-nom], [data-equipe-membres], [data-equipe-journal],
   [data-equipe-contact]. Le journal embarqué ci-dessous sert de
   repli (réseau coupé) ; un champ vide garde le texte de config.
   ============================================================ */
import { demarrerPage, observerRevelations } from '../commun.js'
import { typo } from '../lib/typo.js'
import { localiser } from '../lib/langue.js'

// repli embarqué = le fichier servi (FR + surcouche « en »), importé au build
import EQUIPE_JSON from '../../../site/data/equipe.json'
const JOURNAL_EMBARQUE = EQUIPE_JSON.journal || []

function el(tag, classe, texte) {
  const n = document.createElement(tag)
  if (classe) n.className = classe
  if (texte != null) n.textContent = typo(String(texte))
  return n
}

function rendreJournal(zone, lignes) {
  if (!zone) return
  zone.textContent = ''
  lignes.filter((j) => j && j.heure && j.texte).forEach((j) => {
    const li = el('li', 'journal-ligne revele')
    li.append(el('span', 'journal-heure', j.heure), el('p', 'journal-texte', j.texte))
    zone.appendChild(li)
  })
  observerRevelations(zone)
}

function rendreMembres(zone, membres) {
  if (!zone) return
  const vrais = (membres || []).filter((m) => m && m.prenom)
  zone.hidden = !vrais.length
  zone.textContent = ''
  vrais.forEach((m) => {
    const li = el('li', m.lead ? 'membre membre--lead revele' : 'membre revele')
    const nom = el('span', 'membre-prenom', m.prenom)
    nom.setAttribute('translate', 'no')   // nom propre : ni traduit ni compté au balayage EN
    nom.lang = 'fr'
    li.append(nom)
    if (m.ligne) li.append(el('span', 'membre-ligne', m.ligne))
    zone.appendChild(li)
  })
  observerRevelations(zone)
}

function appliquerNom(nom) {
  if (!nom) return
  document.querySelectorAll('[data-equipe-nom]').forEach((n) => {
    if (n.textContent.includes(nom)) return   // titre de config déjà nominatif (« Équipe AEIC » / « Team AEIC ») : bascule FR | EN conservée
    n.textContent = typo(nom); n.removeAttribute('data-t')
  })
}

demarrerPage(() => {
  appliquerNom(EQUIPE_JSON.nom)   // repli embarqué : le nom d'équipe même hors ligne
  const journal = document.querySelector('[data-equipe-journal]')
  // journal et membres : données brutes gardées, rendues dans la langue courante (bascule FR | EN)
  let brutJournal = JOURNAL_EMBARQUE
  let brutMembres = Array.isArray(EQUIPE_JSON.membres) ? EQUIPE_JSON.membres : null   // repli embarqué
  const rendreTout = () => {
    rendreJournal(journal, localiser(brutJournal))
    if (brutMembres) rendreMembres(document.querySelector('[data-equipe-membres]'), localiser(brutMembres))
  }
  rendreTout()   // jamais de section vide, même hors ligne
  document.addEventListener('aube:langue', rendreTout)
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 3000)
  fetch('data/equipe.json', { cache: 'no-cache', signal: ctrl.signal })
    .then((r) => (r.ok ? r.json() : null))
    .then((eq) => {
      if (!eq) return
      appliquerNom(eq.nom)
      brutMembres = Array.isArray(eq.membres) ? eq.membres : []
      if (Array.isArray(eq.journal) && eq.journal.some((j) => j && j.heure && j.texte)) brutJournal = eq.journal
      rendreTout()
      if (eq.contact) document.querySelectorAll('[data-equipe-contact]').forEach((n) => {
        n.textContent = eq.contact
        const bloc = n.closest('.ml-contact')
        if (bloc) bloc.hidden = false
      })
    })
    .catch(() => { /* repli : contenu embarqué conservé */ })
    .finally(() => clearTimeout(t))
})
