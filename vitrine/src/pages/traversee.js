/* ============================================================
   TRAVERSÉE (page dédiée) — tableau d'état de l'appareil (copie
   hors ligne / réseau / traversée), libellé du bouton principal,
   étapes cliquables (« aller à » l'événement). Le moteur et le
   bandeau sont globaux : src/lib/traversee.js.
   ============================================================ */
import { demarrerPage } from '../commun.js'
import { texte, etatTraversee, lancerTraversee, infoSW } from '../lib/traversee.js'
import { initTrain } from '../lib/train.js'

const $ = (s) => document.querySelector(s)
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

demarrerPage(() => {
  const bouton = $('#traversee-bouton')
  const etapes = [...document.querySelectorAll('.trv-etape-btn')]
  let sw = { support: 'serviceWorker' in navigator, actif: false, version: null }
  // la frise devient une voie : convoi décoratif (aria-hidden), état lisible sans lui
  const train = initTrain({ voie: $('.trv-voie'), etapes, liste: $('.trv-etapes'), etat: etatTraversee })

  function ligne(cle, valeur, ton) {
    const n = $(`[data-etat-${cle}]`)
    const p = $(`[data-etat-${cle}-p]`)
    if (n && n.textContent !== valeur) n.textContent = valeur
    if (p) p.dataset.ton = ton
  }

  function rendre() {
    const e = etatTraversee()
    const t = (k) => texte(`pages.traversee.${k}`)
    if (bouton) {
      bouton.textContent = e.active ? t('arreter') : t('lancer')
      bouton.setAttribute('aria-pressed', String(e.active))
      bouton.classList.toggle('btn--trait', e.active)
    }
    ligne('sw', sw.actif ? t('etat.swOk') : sw.support ? t('etat.swAttente') : t('etat.swNon'), sw.actif ? 'ok' : sw.support ? 'attente' : 'ko')
    const reel = navigator.onLine !== false
    ligne('reseau', e.active ? t('etat.simule') : reel ? t('etat.enLigne') : t('etat.horsLigne'), e.active ? 'attente' : reel ? 'ok' : 'ko')
    ligne('mode', e.active ? `${t('etat.enCours')} · ${mmss(e.t)} / ${mmss(e.duree)}` : t('etat.inactive'), e.active ? 'attente' : 'neutre')
    const vl = $('[data-etat-version-l]')
    if (vl) vl.hidden = !sw.version
    const v = $('[data-etat-version]')
    if (v && sw.version) v.textContent = sw.version
    etapes.forEach((b, i) => {
      const fait = e.active && i < e.index
      const courant = e.active && i === e.index
      b.classList.toggle('est-fait', fait)
      if (courant) b.setAttribute('aria-current', 'step')
      else b.removeAttribute('aria-current')
    })
    train.maj()
  }

  async function lireSW() { sw = await infoSW(); rendre() }

  etapes.forEach((b) => b.addEventListener('click', () => lancerTraversee(Number(b.dataset.aller) || 0)))
  document.addEventListener('aube:traversee', rendre)
  document.addEventListener('aube:langue', rendre)
  addEventListener('online', rendre)
  addEventListener('offline', rendre)
  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('controllerchange', lireSW)
    navigator.serviceWorker.ready.then(() => setTimeout(lireSW, 300))
  }
  rendre()
  lireSW()
})
