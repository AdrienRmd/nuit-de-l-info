/* ============================================================
   PIÈGE — salle 02 du Cyber Escape, après le clic (confirmation-don.html).
   SIMULATION PÉDAGOGIQUE d'hameçonnage : une fausse page de connexion
   « Trésorerie AUBE » (AUBE est fictif), puis la leçon.

   ZÉRO COLLECTE (garanties vérifiées par test-cyber.mjs) :
   • aucun <form>, aucun attribut « name », aucun fetch/XHR/beacon ici ;
   • les champs sont readonly : rien ne peut y être tapé ;
   • ce script ne lit JAMAIS .value : le premier geste vers un champ
     (appui, touche, collage, dépôt) est intercepté et devient la leçon ;
   • aucun stockage (ni local, ni session).
   IDs : #pg-fenetre, #pg-site, #pg-url, #pg-compteur, #pg-email,
   #pg-mdp, #pg-iban, #pg-confirmer, #pg-revele, #pg-revele-titre,
   #pg-action, #pg-rejouer.
   ============================================================ */
import { demarrerPage, reduit } from '../commun.js'
import { texte } from '../lib/langue.js'

const $ = (id) => document.getElementById(id)
const t = (cle) => texte(`pages.piege.${cle}`)
const fmt = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? String(v[k]) : ''))
const deux = (n) => String(n).padStart(2, '0')

demarrerPage(() => {
  const corps = document.body
  const fenetre = $('pg-fenetre')
  const revele = $('pg-revele')
  const action = $('pg-action')
  let cause = null   // { champ: 'mdp' } | { bouton: true } — jamais de contenu saisi

  /* compte à rebours jusqu'à minuit (heure locale) : la pression du temps, en vrai */
  function compteur() {
    const n = new Date()
    const minuit = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1)
    const s = Math.max(0, Math.floor((minuit - n) / 1000))
    $('pg-compteur').textContent = `${deux(Math.floor(s / 3600))}:${deux(Math.floor((s % 3600) / 60))}:${deux(s % 60)}`
  }
  compteur()
  setInterval(compteur, 1000)

  function titre() {
    const v = cause ? t('titreRevele') : t('titreOnglet')
    if (typeof v === 'string') document.title = v
  }
  function rendreAction() {
    action.hidden = !cause
    if (!cause) { action.textContent = ''; return }
    action.textContent = cause.champ
      ? fmt(t('revele.actionChamp'), { champ: t(`fenetre.${cause.champ}`) })
      : fmt(t('revele.actionBouton'), { bouton: t('fenetre.bouton') })
  }

  function reveler(c) {
    if (cause) return
    cause = c
    corps.dataset.etat = 'revele'
    fenetre.inert = true   // le faux site ne réagit plus : la leçon prend la main
    rendreAction()
    titre()
    revele.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'start' })
    revele.focus({ preventScroll: true })
  }
  function rejouer() {
    cause = null
    delete corps.dataset.etat
    fenetre.inert = false
    rendreAction()
    titre()
    fenetre.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'center' })
    $('pg-email').focus({ preventScroll: true })
  }

  /* champs : le premier geste de saisie déclenche la leçon (la valeur n'est jamais lue) */
  const NAVIGATION = new Set(['Tab', 'Shift', 'Alt', 'Control', 'Meta', 'Escape', 'CapsLock'])
  document.querySelectorAll('.pg-saisie').forEach((ch) => {
    const piege = (e) => { e.preventDefault(); reveler({ champ: ch.dataset.champ }) }
    ch.addEventListener('pointerdown', piege)
    ch.addEventListener('keydown', (e) => { if (!NAVIGATION.has(e.key)) piege(e) })
    ch.addEventListener('beforeinput', piege)
    ch.addEventListener('paste', piege)
    ch.addEventListener('drop', piege)
  })
  $('pg-confirmer').addEventListener('click', () => reveler({ bouton: true }))
  $('pg-rejouer').addEventListener('click', rejouer)

  document.addEventListener('aube:langue', () => { rendreAction(); titre() })
  document.addEventListener('aube:contenu', titre)
  // iOS : :active ne s'applique qu'avec un écouteur tactile
  document.addEventListener('touchstart', () => {}, { passive: true })
  corps.classList.add('pg-pret')
})
