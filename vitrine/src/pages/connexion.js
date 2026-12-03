/* ============================================================
   CONNEXION — un seul écran, deux modes (connexion / inscription).
   • Bascule segmentée : pouce glissant (ressort CSS, repart de sa
     position courante si on rebascule en cours de route).
   • Validation inline : au départ du champ, puis à chaque frappe tant
     que le champ est en erreur (jamais de reproche avant d'avoir fini).
   • Erreurs serveur affichées telles quelles (françaises, sobres) ;
     échec de connexion volontairement générique côté serveur.
   ============================================================ */
import { demarrerPage } from '../commun.js'
import { typo } from '../lib/typo.js'
import { api, etat, suivreEtat } from '../lib/joueur.js'
import { texte } from '../lib/langue.js'

// retours autorisés après connexion (jamais d'URL libre : pas de redirection ouverte)
const RETOURS = { espace: './espace.html', quiz: './quiz.html', jeu: './jeu.html' }

demarrerPage(() => {
  // textes dans la langue courante (FR | EN) : relus à chaque « aube:langue »
  const T = (k) => texte(`pages.connexion.${k}`)
  const $ = (id) => document.getElementById(id)
  const form = $('cx-form')
  const bascule = document.querySelector('[data-cx-bascule]')
  const pouce = bascule.querySelector('.cx-pouce')
  const modes = [...bascule.querySelectorAll('.cx-mode')]
  const champs = { pseudo: $('cx-pseudo'), mdp: $('cx-mdp'), email: $('cx-email') }
  const retour = $('cx-retour')
  const envoyer = $('cx-envoyer')
  const voir = $('cx-voir')
  const params = new URLSearchParams(location.search)
  const cible = RETOURS[params.get('retour')] || RETOURS.espace
  let mode = params.get('mode') === 'inscription' ? 'inscription' : 'connexion'
  let occupe = false
  const touches = new Set()

  /* ---------- déjà connecté : direction l'espace ---------- */
  etat().then((r) => { if (r.data.connecte) location.replace(cible) }).catch(() => {})

  /* ---------- bascule ---------- */
  function placerPouce() {
    const b = modes.find((m) => m.dataset.mode === mode)
    if (!b) return
    pouce.style.width = b.offsetWidth + 'px'
    pouce.style.transform = `translateX(${b.offsetLeft}px)`
  }
  function changerMode(m, focus = false) {
    mode = m
    form.dataset.mode = m
    modes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)))
    champs.mdp.setAttribute('autocomplete', m === 'inscription' ? 'new-password' : 'current-password')
    champs.email.disabled = m !== 'inscription'   // hors inscription : ni tabulation ni envoi
    envoyer.textContent = T(`envoyer.${m}`)
    retour.textContent = ''
    retour.className = 'cx-retour'
    // les règles changent : on revalide seulement ce qui a déjà été touché
    Object.keys(champs).forEach((k) => (touches.has(k) ? verifier(k) : effacer(k)))
    placerPouce()
    if (focus) champs.pseudo.focus({ preventScroll: true })
    const u = new URL(location.href)
    if (m === 'inscription') u.searchParams.set('mode', 'inscription'); else u.searchParams.delete('mode')
    history.replaceState(null, '', u)
  }
  modes.forEach((b) => b.addEventListener('click', () => { if (b.dataset.mode !== mode) changerMode(b.dataset.mode, true) }))
  // flèches gauche/droite : comme un vrai sélecteur segmenté
  bascule.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const m = mode === 'connexion' ? 'inscription' : 'connexion'
    changerMode(m)
    modes.find((b) => b.dataset.mode === m).focus()
    e.preventDefault()
  })

  /* ---------- validation inline ---------- */
  const RE_PSEUDO = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{2,29}$/u
  const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  function erreur(k) {
    const v = champs[k].value
    const vt = v.trim().replace(/\s+/g, ' ')
    if (k === 'email') return mode === 'inscription' && vt && !RE_EMAIL.test(vt) ? T('erreurs.email') : ''
    if (!vt) return T('erreurs.requis')
    if (mode === 'connexion') return ''
    if (k === 'pseudo') return RE_PSEUDO.test(vt) ? '' : T('erreurs.pseudo')
    if (k === 'mdp') return [...v].length >= 10 ? '' : T('erreurs.mdp')
    return ''
  }
  function afficher(k, msg) {
    const c = champs[k]
    const aide = $(`${c.id}-aide`)
    c.setAttribute('aria-invalid', msg ? 'true' : 'false')
    aide.textContent = msg ? typo(msg) : T(`aides.${k}`)
    aide.classList.toggle('est-erreur', !!msg)
    c.closest('.cx-champ').classList.toggle('est-erreur', !!msg)
  }
  const effacer = (k) => afficher(k, '')
  function verifier(k) { const msg = erreur(k); afficher(k, msg); return !msg }

  Object.entries(champs).forEach(([k, c]) => {
    c.addEventListener('blur', () => { if (c.value) touches.add(k); if (touches.has(k)) verifier(k) })
    c.addEventListener('input', () => {
      if (c.closest('.cx-champ').classList.contains('est-erreur')) verifier(k)
      if (retour.classList.contains('cx-retour--ko')) { retour.textContent = ''; retour.className = 'cx-retour' }
    })
  })

  voir.addEventListener('click', () => {
    const montre = champs.mdp.type === 'password'
    champs.mdp.type = montre ? 'text' : 'password'
    voir.setAttribute('aria-pressed', String(montre))
    voir.textContent = T(montre ? 'champs.cacher' : 'champs.voir')
  })

  /* ---------- envoi ---------- */
  function dire(msg, ton) {
    retour.textContent = typo(msg)
    retour.className = 'cx-retour' + (ton ? ' cx-retour--' + ton : '')
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    if (occupe) return
    const ks = mode === 'inscription' ? ['pseudo', 'mdp', 'email'] : ['pseudo', 'mdp']
    ks.forEach((k) => touches.add(k))
    const fautif = ks.find((k) => !verifier(k))
    if (fautif) { champs[fautif].focus(); return }
    const corps = { action: mode, pseudo: champs.pseudo.value.trim(), mdp: champs.mdp.value }
    if (mode === 'inscription' && champs.email.value.trim()) corps.email = champs.email.value.trim()
    occupe = true
    envoyer.disabled = true
    envoyer.textContent = T('attente')
    form.setAttribute('aria-busy', 'true')
    dire('', '')
    api(corps).then(({ status, data }) => {
      if (data.ok && data.connecte) {
        suivreEtat(data)
        dire(T(mode === 'inscription' ? 'bienvenueNouveau' : 'bienvenue').replace('{pseudo}', data.joueur.pseudo), 'ok')
        setTimeout(() => location.assign(cible), 450)
        return
      }
      const msg = data.error || T('erreurs.reseau')   // data.error : déjà dans la langue demandée (?lang=en)
      if (data.champ && champs[data.champ]) { afficher(data.champ, msg); champs[data.champ].focus() }
      else dire(msg, 'ko')
      if (status === 401) { champs.mdp.value = ''; champs.mdp.focus() }
      liberer()
    }).catch(() => { dire(T('erreurs.reseau'), 'ko'); liberer() })
  })
  function liberer() {
    occupe = false
    envoyer.disabled = false
    envoyer.textContent = T(`envoyer.${mode}`)
    form.removeAttribute('aria-busy')
  }

  /* ---------- bascule FR | EN : libellés pilotés par ce module ---------- */
  document.addEventListener('aube:langue', () => {
    if (!occupe) envoyer.textContent = T(`envoyer.${mode}`)
    voir.textContent = T(champs.mdp.type === 'text' ? 'champs.cacher' : 'champs.voir')
    Object.keys(champs).forEach((k) => { if (champs[k].getAttribute('aria-invalid') === 'true') verifier(k); else effacer(k) })
    placerPouce()
  })

  /* ---------- départ ---------- */
  changerMode(mode)
  // le pouce ne s'anime qu'après la première pose (pas de glissade au chargement)
  requestAnimationFrame(() => requestAnimationFrame(() => bascule.classList.add('pret')))
  addEventListener('resize', placerPouce, { passive: true })
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placerPouce)
  if (!matchMedia('(pointer: coarse)').matches) champs.pseudo.focus({ preventScroll: true })
})
