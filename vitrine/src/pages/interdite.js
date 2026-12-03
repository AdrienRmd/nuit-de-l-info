/* ============================================================
   SALLE INTERDITE (salle 8 / 7) — fin de « la faille du curieux »
   (src/lib/faille.js). Porte fermée par défaut (HTML statique, lisible
   sans JS) ; la salle n'est CONSTRUITE qu'avec la clé (aube.faille
   etape ≥ 4, posée par la console de maintenance). Rien côté serveur.
   IDs : #secr-fermee, #secr-salle, #secr-titre, #secr-oeuvre,
   #secr-lettre, #secr-badge, #secr-date, #secr-oublier, #secr-statut.
   ============================================================ */
import { demarrerPage } from '../commun.js'
import { texte, langueCourante } from '../lib/langue.js'
import { lireEtat, ecrireEtat, oublier } from '../lib/faille.js'

const $ = (id) => document.getElementById(id)

function el(tag, classe, chemin, attrs = {}) {
  const n = document.createElement(tag)
  if (classe) n.className = classe
  if (chemin) { n.dataset.t = chemin; n.textContent = texte(chemin) }
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
  return n
}

const dateBadge = (iso) => new Intl.DateTimeFormat(langueCourante() === 'en' ? 'en-GB' : 'fr-FR',
  { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

function titreOnglet() {
  const ouverte = !$('secr-salle').hidden
  const t = texte(ouverte ? 'faille.salle.titreOnglet' : 'faille.salle.fermee.titre')
  if (typeof t === 'string') document.title = ouverte ? t : `${t} · AUBE`
}

function construire(badge) {
  const s = $('secr-salle')
  s.textContent = ''
  // en-tête
  const tete = el('header', 'tete cadre')
  const g = el('div', 'tete-grille')
  const k = el('p', 'kicker'); k.append(el('span', null, 'faille.salle.kicker'))
  g.append(k, el('h1', 'tete-titre', 'faille.salle.titre', { id: 'secr-titre' }), el('p', 'tete-chapo', 'faille.salle.chapo'))
  tete.append(g)

  const corps = el('div', 'cadre')
  // l'œuvre + son cartel
  const expo = el('div', 'secr-expo')
  const oeuvre = el('figure', 'secr-oeuvre secr-entre', null, { id: 'secr-oeuvre', role: 'img', 'data-ta-aria-label': 'faille.salle.oeuvre.alt', 'aria-label': texte('faille.salle.oeuvre.alt') })
  oeuvre.append(el('span', 'secr-halo', null, { 'aria-hidden': 'true' }), el('span', 'secr-faille', null, { 'aria-hidden': 'true' }))
  const cartel = el('div', 'secr-cartel secr-entre')
  const h = el('h2', 'secr-cartel-titre')
  h.append(el('span', null, 'faille.salle.oeuvre.titre'), document.createTextNode(', '), el('span', 'secr-cartel-annee', 'faille.salle.oeuvre.annee'))
  cartel.append(h,
    el('p', 'secr-cartel-meta', 'faille.salle.oeuvre.auteur'),
    el('p', 'secr-cartel-meta', 'faille.salle.oeuvre.technique'),
    el('p', 'secr-cartel-texte', 'faille.salle.oeuvre.texte'))
  expo.append(oeuvre, cartel)

  // message du retourneur de futur
  const lettre = el('article', 'secr-lettre', null, { id: 'secr-lettre', 'aria-labelledby': 'secr-lettre-sur' })
  lettre.append(el('p', 'secr-lettre-sur', 'faille.salle.lettre.surtitre', { id: 'secr-lettre-sur' }))
  const lignes = texte('faille.salle.lettre.lignes')
  ;(Array.isArray(lignes) ? lignes : []).forEach((_, i) => lettre.append(el('p', null, `faille.salle.lettre.lignes.${i}`)))
  lettre.append(el('p', 'secr-signature', 'faille.salle.lettre.signature'))

  // badge « curieux » (date de la première entrée)
  const b = el('div', 'secr-badge', null, { id: 'secr-badge', role: 'group', 'aria-labelledby': 'secr-badge-nom' })
  const med = el('span', 'secr-medaille', null, { 'aria-hidden': 'true' }); med.textContent = '8'
  const info = el('div')
  const date = el('p', 'secr-badge-date')
  date.append(el('span', null, 'faille.salle.badge.depuis'), document.createTextNode(' '), el('time', null, null, { id: 'secr-date', datetime: badge }))
  info.append(el('p', 'secr-badge-sur', 'faille.salle.badge.surtitre'), el('p', 'secr-badge-nom', 'faille.salle.badge.nom', { id: 'secr-badge-nom' }), date, el('p', 'secr-badge-note', 'faille.salle.badge.note'))
  b.append(med, info)

  const actions = el('p', 'secr-actions')
  const retour = el('a', 'btn btn--clair btn--petit', 'faille.salle.retour', { href: './index.html' })
  const oubli = el('button', 'btn btn--trait btn--petit', 'faille.salle.badge.oublier', { id: 'secr-oublier', type: 'button' })
  oubli.addEventListener('click', refermer)
  actions.append(retour, oubli)

  corps.append(expo, lettre, b, el('p', 'secr-sincerite', 'faille.salle.sincerite'), actions)
  s.append(tete, corps)
  majDate()
}

function majDate() {
  const t = $('secr-date')
  if (t && t.getAttribute('datetime')) t.textContent = dateBadge(t.getAttribute('datetime'))
}

function ouvrir() {
  const e = lireEtat()
  const badge = e.badge || new Date().toISOString()
  ecrireEtat({ etape: 5, badge })
  construire(badge)
  $('secr-fermee').hidden = true
  const s = $('secr-salle')
  s.hidden = false
  titreOnglet()
  requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('secr-ouverte')))
}

function refermer() {
  oublier()
  const s = $('secr-salle')
  s.classList.remove('secr-ouverte')
  s.hidden = true
  s.textContent = ''
  const f = $('secr-fermee')
  f.hidden = false
  let st = $('secr-statut')
  if (!st) {
    st = el('p', 'secr-statut', 'faille.salle.badge.oublie', { id: 'secr-statut', role: 'status' })
    f.querySelector('.cadre').prepend(st)
  }
  titreOnglet()
  $('secr-fermee-titre').setAttribute('tabindex', '-1')
  $('secr-fermee-titre').focus()
}

demarrerPage(() => {
  if (lireEtat().etape >= 4) ouvrir()
  else titreOnglet()
  document.addEventListener('aube:langue', () => { majDate(); titreOnglet() })
  document.addEventListener('aube:contenu', titreOnglet)
})
