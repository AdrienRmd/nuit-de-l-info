/* ============================================================
   ÉQUIPE / MENTIONS — contenu depuis data/equipe.json (admin) :
   [data-equipe-nom], [data-equipe-membres], [data-equipe-journal],
   [data-equipe-contact]. Le journal embarqué ci-dessous sert de
   repli (réseau coupé) ; un champ vide garde le texte de config.
   ============================================================ */
import { demarrerPage, observerRevelations } from '../commun.js'
import { typo } from '../lib/typo.js'

const JOURNAL_EMBARQUE = [
  { heure: '23h35', texte: 'Recherche : les 33 défis 2026 passés en revue, un par un.' },
  { heure: '00h05', texte: 'Le socle est en ligne. Reste à lui donner une voix.' },
  { heure: '01h05', texte: 'Première relecture franche : le site parlait comme un dossier. On a coupé.' },
  { heure: '01h30', texte: 'Un back-office et une version terminal pour curl. Le contenu ne dépend plus du code.' },
  { heure: '01h55', texte: 'Les réponses de l\'escape déménagent côté serveur. Rien ne se valide dans le navigateur.' }
]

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
    const li = el('li', 'membre revele')
    li.append(el('span', 'membre-prenom', m.prenom))
    if (m.ligne) li.append(el('span', 'membre-ligne', m.ligne))
    zone.appendChild(li)
  })
  observerRevelations(zone)
}

demarrerPage(() => {
  const journal = document.querySelector('[data-equipe-journal]')
  rendreJournal(journal, JOURNAL_EMBARQUE)   // jamais de section vide, même hors ligne
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 3000)
  fetch('data/equipe.json', { cache: 'no-cache', signal: ctrl.signal })
    .then((r) => (r.ok ? r.json() : null))
    .then((eq) => {
      if (!eq) return
      if (eq.nom) document.querySelectorAll('[data-equipe-nom]').forEach((n) => { n.textContent = typo(eq.nom); n.removeAttribute('data-t') })
      rendreMembres(document.querySelector('[data-equipe-membres]'), eq.membres)
      if (Array.isArray(eq.journal) && eq.journal.some((j) => j && j.heure && j.texte)) rendreJournal(journal, eq.journal)
      if (eq.contact) document.querySelectorAll('[data-equipe-contact]').forEach((n) => {
        n.textContent = eq.contact
        const bloc = n.closest('.ml-contact')
        if (bloc) bloc.hidden = false
      })
    })
    .catch(() => { /* repli : contenu embarqué conservé */ })
    .finally(() => clearTimeout(t))
})
