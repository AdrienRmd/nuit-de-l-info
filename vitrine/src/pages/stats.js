/* ============================================================
   STATISTIQUES — lecture publique de la mesure d'audience
   (api/stats.php, agrégats jour × page, rien sur personne).
   Attend d'abord le comptage de SA propre vue (si le visiteur a
   accepté) : la visite témoin du jury s'affiche immédiatement.
   IDs : #aud-total, #aud-jour, #aud-depuis, #aud-pages, #aud-jours,
   #aud-statut, #aud-maj, #aud-rafraichir, #aud-choix-stats.
   ============================================================ */
import { demarrerPage } from '../commun.js'
import { texte, langueCourante } from '../lib/langue.js'
import { choixAudience, comptageEnCours } from '../lib/audience.js'

const $ = (id) => document.getElementById(id)
let derniere = null

const nombre = (n) => new Intl.NumberFormat(langueCourante() === 'en' ? 'en-GB' : 'fr-FR').format(n)
const date = (iso) => {
  const [a, m, j] = iso.split('-').map(Number)
  return new Intl.DateTimeFormat(langueCourante() === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(a, m - 1, j))
}

function ligne(cellules) {
  const tr = document.createElement('tr')
  cellules.forEach(([v, num]) => {
    const td = document.createElement('td')
    td.textContent = v
    if (num) td.className = 'st-n'
    tr.appendChild(td)
  })
  return tr
}

function rendreChoix() {
  const c = choixAudience() || 'aucun'
  const n = $('aud-choix-stats')
  if (n) n.textContent = texte(`pages.stats.choix.${c}`)
}

function rendre(d) {
  derniere = d
  $('aud-total').textContent = nombre(d.total)
  $('aud-jour').textContent = nombre(d.aujourdhui.total)
  $('aud-depuis').textContent = date(d.depuis)
  const pages = $('aud-pages'), jours = $('aud-jours')
  pages.textContent = ''
  jours.textContent = ''
  d.pages.filter((p) => p.vues > 0).sort((a, b) => b.vues - a.vues)
    .forEach((p) => pages.appendChild(ligne([[texte(`pages.stats.noms.${p.page}`) || p.libelle], [nombre(p.vues), true]])))
  d.jours.slice(0, 31).forEach((j) => jours.appendChild(ligne([[date(j.jour)], [nombre(j.total), true]])))
  const statut = $('aud-statut')
  statut.hidden = d.total > 0
  if (!d.total) { statut.dataset.t = 'pages.stats.vide'; statut.textContent = texte('pages.stats.vide') }
  const h = new Date(d.maj)
  $('aud-maj').textContent = `${texte('pages.stats.maj')} ${h.toLocaleTimeString(langueCourante() === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
}

async function charger() {
  const statut = $('aud-statut')
  try {
    const r = await fetch('api/stats.php', { cache: 'no-store', credentials: 'omit' })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    rendre(await r.json())
  } catch {
    statut.hidden = false
    statut.dataset.t = 'pages.stats.erreur'
    statut.textContent = texte('pages.stats.erreur')
  }
}

demarrerPage(() => {
  rendreChoix()
  // la vue de cette page (si acceptée) d'abord, puis la lecture — 1,5 s max
  Promise.race([comptageEnCours(), new Promise((r) => setTimeout(r, 1500))]).then(charger)
  $('aud-rafraichir').addEventListener('click', charger)
  document.addEventListener('aube:audience', (e) => { rendreChoix(); if (e.detail && e.detail.compte) charger() })
  document.addEventListener('aube:langue', () => { rendreChoix(); if (derniere) rendre(derniere) })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') charger() })
})
