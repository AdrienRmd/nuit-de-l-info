/* ============================================================
   CYBER ESCAPE — défi Aman Technologies, section dédiée (cyber.html).
   Fil rouge : le rançongiciel ECLIPSE verrouille le musée ; le joueur
   reprend les six salles une à une, chaque faille refermée ouvre la
   suivante :
     e1 · Administration      — mot de passe (choix parmi quatre)
     e2 · Messagerie          — hameçonnage (lire le vrai domaine)
     e3 · Hall d'accueil      — Wi-Fi public (repérer le jumeau maléfique)
     e4 · Entrée du personnel — ingénierie sociale (rappeler le bon numéro)
     e5 · Archives            — fuite de données / API (champ de trop)
     e6 · Entrée principale   — code d'alarme (touches usées + post-it)
   • Logique 100 % front : réponses vérifiées ici, deux indices puis la
     solution, explication « Pourquoi » après chaque salle.
   • Progression : chrono (part à la première action), étoiles (3 − indices,
     0 si solution vue), points (100 − 30/indice − 10/erreur, plancher 10 ;
     0 si solution vue) + bonus de vitesse (300 − 1 pt / 4 s).
   • État de partie : sessionStorage « aube.cyber.v2 » (s'efface avec
     l'onglet). Meilleur score : localStorage « aube.cyber.record »
     (seule donnée durable, déclarée dans les mentions légales).
   • Textes : CONFIG.pages.cyber (FR) + CONFIG.i18n.en.pages.cyber (EN),
     relus à chaque changement de langue (événement aube:langue).
   • Contrat : identifiants #cy-* uniquement.
   ============================================================ */
import { demarrerPage, reduit } from '../commun.js'
import { texte } from '../lib/langue.js'

const CLE = 'aube.cyber.v2'
const CLE_RECORD = 'aube.cyber.record'
const ORDRE = ['e1', 'e2', 'e3', 'e4', 'e5', 'e6']
const CHOIX = { e1: { bonne: 3, n: 4 }, e3: { bonne: 2, n: 4 } }   // énigmes à options

/* Réponses attendues (données de jeu, pas du texte : identiques FR/EN). */
const E2_URL = 'https://aube-asso.fr.confirmation-don.co/connexion'
const E2_DOMAINE = 'confirmation-don.co'
const E2_PRESQUE = ['aube-asso.fr.confirmation-don.co']
const E2_LEURRE = ['aube-asso.fr']
const E3_RESEAUX = [
  { ssid: 'AUBE-Accueil', ouvert: true, signal: 4 },
  { ssid: 'AUBE-Accueil-Gratuit', ouvert: true, signal: 3 },
  { ssid: 'AUBE-Accueil', ouvert: false, signal: 2 },
  { ssid: 'Billetterie_Setup', ouvert: true, signal: 1 }
]
const E4_NUMERO = '0321469000'
const E4_AFFICHE = '03 21 46 90 00'
const E4_LEURRE = '0612487730'
const E4_PRESQUE = ['17', '112']
const E5_CHAMP = 'mdp_hash'
const E5_PRESQUE = ['email', 'nom', 'creneau']
const E6_CODE = '2026'
const E6_USEES = ['0', '2', '6']

/* ---------- barème ---------- */
const etoilesDe = (e) => (e.fin === 'resolue' ? 3 - e.indices : 0)
const pointsDe = (e) => (e.fin === 'resolue' ? Math.max(10, 100 - 30 * e.indices - 10 * e.erreurs) : 0)
const bonusDe = (ms) => Math.max(0, 300 - Math.floor(ms / 4000))
const duree = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}

/* ---------- état ---------- */
const vierge = () => {
  const e = { debut: null, finPartie: null, nouveauRecord: false }
  for (const k of ORDRE) e[k] = { fin: null, indices: 0, erreurs: 0, essais: [] }   // fin : null | 'resolue' | 'revelee'
  return e
}
const ent = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0))
function lireEtat() {
  try {
    const v = JSON.parse(sessionStorage.getItem(CLE) || 'null')
    if (!v || typeof v !== 'object') return vierge()
    const e = vierge()
    e.debut = Number.isFinite(v.debut) ? v.debut : null
    e.finPartie = Number.isFinite(v.finPartie) && e.debut ? v.finPartie : null
    e.nouveauRecord = v.nouveauRecord === true
    for (const k of ORDRE) {
      const s = v[k] || {}
      e[k].fin = s.fin === 'resolue' || s.fin === 'revelee' ? s.fin : null
      e[k].indices = ent(s.indices, 2)
      e[k].erreurs = ent(s.erreurs, 999)
      const c = CHOIX[k]
      if (c) e[k].essais = Array.isArray(s.essais) ? s.essais.filter((n) => Number.isInteger(n) && n >= 0 && n < c.n && n !== c.bonne) : []
    }
    return e
  } catch { return vierge() }
}
function ecrireEtat(e) {
  try { sessionStorage.setItem(CLE, JSON.stringify(e)) } catch { /* stockage indisponible : partie le temps de la page */ }
}
function lireRecord() {
  try {
    const r = JSON.parse(localStorage.getItem(CLE_RECORD) || 'null')
    return r && Number.isFinite(r.score) && Number.isFinite(r.ms) ? r : null
  } catch { return null }
}

/* ---------- normalisation des saisies ---------- */
const sansAccents = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
function domaine(v) {
  return sansAccents(String(v || '')).toLowerCase().trim()
    .replace(/\s+/g, '')
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, '')   // https://
    .replace(/^www\./, '')
    .split(/[/?#]/)[0]
    .replace(/\.+$/, '')
}
const chiffres = (v) => String(v || '').replace(/\D/g, '')
function telephone(v) {
  let d = chiffres(v)
  if (d.startsWith('0033')) d = '0' + d.slice(4)
  else if (d.startsWith('33') && d.length === 11) d = '0' + d.slice(2)
  return d
}
const champJson = (v) => sansAccents(String(v || '')).toLowerCase().replace(/["'`:,{}\s]/g, '').replace(/-/g, '_')

demarrerPage(() => {
  const $ = (id) => document.getElementById(id)
  const t = (cle) => texte(`pages.cyber.${cle}`)
  const fmt = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? String(v[k]) : ''))

  let etat = lireEtat()
  const retours = Object.fromEntries(ORDRE.map((k) => [k, null]))   // dernier retour affiché : { cle, ton }

  const ouverte = (k) => { const i = ORDRE.indexOf(k); return i === 0 || !!etat[ORDRE[i - 1]].fin }
  const resolues = () => ORDRE.filter((k) => etat[k].fin).length
  const fini = () => resolues() === ORDRE.length
  const somme = (f) => ORDRE.reduce((s, k) => s + f(etat[k]), 0)
  const ecoule = () => (etat.debut ? (etat.finPartie || Date.now()) - etat.debut : 0)
  const scoreTotal = () => somme(pointsDe) + (etat.finPartie ? bonusDe(etat.finPartie - etat.debut) : 0)

  /* le chrono part à la première action de jeu (pas au chargement) */
  function demarrer() {
    if (etat.debut) return
    etat.debut = Date.now()
    ecrireEtat(etat)
    battre()
  }

  /* ---------- rendu (idempotent : rappelé à chaque changement) ---------- */
  function rendre() {
    for (const k of ORDRE) rendreEnigme(k)
    for (const k of Object.keys(CHOIX)) rendreChoix(k)
    rendreE2()
    rendreE6()
    const n = resolues()
    $('cy-resolues').textContent = String(n)
    $('cy-indices').textContent = String(somme((e) => e.indices))
    $('cy-etoiles').textContent = String(somme(etoilesDe))
    $('cy-piste').style.transform = `scaleX(${n / ORDRE.length})`
    $('cy-reset').textContent = t('reinitialiser')
    rendreChrono()
    rendrePlan()
    rendreFin()
  }

  function statutDe(k) {
    const e = etat[k]
    return e.fin === 'resolue' ? 'resolue' : e.fin === 'revelee' ? 'revelee' : ouverte(k) ? 'ouverte' : 'verrouillee'
  }

  function rendreEnigme(k) {
    const li = $(`cy-${k}`)
    const e = etat[k]
    const statut = statutDe(k)
    li.dataset.etat = statut
    li.querySelector('.cy-contenu').inert = statut === 'verrouillee'
    $(`cy-${k}-statut`).textContent = t(`statut.${statut}`)

    const et = $(`cy-${k}-etoiles`)
    et.hidden = !e.fin
    if (e.fin) {
      const n = etoilesDe(e)
      et.textContent = '★'.repeat(n) + '☆'.repeat(3 - n)
      et.setAttribute('aria-label', fmt(t('etoilesLib'), { n }))
    }

    // indices déjà montrés, puis la solution si elle a été demandée
    const ol = $(`cy-${k}-indices`)
    ol.textContent = ''
    for (let i = 0; i < e.indices; i++) ol.append(ligne(fmt(t('indiceLibelle'), { n: i + 1 }), t(`${k}.indices.${i}`)))
    if (e.fin === 'revelee') ol.append(ligne(t('solutionLibelle'), solution(k), 'cy-indice--solution'))

    // bouton d'aide : indice 1 → indice 2 → solution → caché
    const b = $(`cy-${k}-indice`)
    b.hidden = !!e.fin
    b.textContent = e.indices === 0 ? t('indice') : e.indices === 1 ? t('indiceSuivant') : t('solution')

    // explication (« Pourquoi ») une fois la faille refermée
    const ex = $(`cy-${k}-expl`)
    if (e.fin) {
      ex.dataset.verdict = t('pourquoi')
      ex.textContent = t(`${k}.explication`)
    }
    ex.hidden = !e.fin

    // suite : salle suivante, ou bilan pour la dernière
    const i = ORDRE.indexOf(k)
    const suite = $(`cy-${k}-suite`)
    $(`cy-${k}-suite-p`).hidden = !e.fin
    suite.textContent = i === ORDRE.length - 1 ? t('voirBilan') : t('suivante')

    const r = $(`cy-${k}-retour`)
    const ret = retours[k] || (e.fin ? { cle: e.fin === 'revelee' ? 'revelee' : 'exact', ton: 'ok' } : null)
    r.textContent = ret ? t(ret.cle) : ''
    r.className = 'cy-retour' + (ret ? ` cy-retour--${ret.ton}` : '')

    const v = $(`cy-${k}-valider`)
    if (v) { v.textContent = t('valider'); v.disabled = !!e.fin }
    const champ = $(`cy-${k}-champ`)
    if (champ) champ.disabled = !!e.fin
  }

  function ligne(lib, txt, classe) {
    const li = document.createElement('li')
    li.className = 'cy-indice' + (classe ? ' ' + classe : '')
    const l = document.createElement('span')
    l.className = 'cy-indice-lib'
    l.textContent = lib
    const p = document.createElement('span')
    p.className = 'cy-indice-txt'
    p.textContent = txt
    li.append(l, p)
    return li
  }
  function solution(k) {
    if (k === 'e2') return E2_DOMAINE
    if (k === 'e4') return E4_AFFICHE
    if (k === 'e5') return E5_CHAMP
    if (k === 'e6') return E6_CODE
    return t(`${k}.solution`)
  }

  /* ---------- plan du musée ---------- */
  function rendrePlan() {
    for (const k of ORDRE) $(`cy-plan-${k}`).dataset.etat = statutDe(k)
  }

  /* ---------- chrono discret ---------- */
  let minuterie = null
  function rendreChrono() {
    $('cy-chrono').textContent = duree(ecoule())
  }
  function battre() {
    clearInterval(minuterie)
    minuterie = null
    if (etat.debut && !etat.finPartie) minuterie = setInterval(rendreChrono, 1000)
    rendreChrono()
  }

  /* ---------- énigmes à options : 01 mot de passe, 03 Wi-Fi ---------- */
  // 03 : les réseaux sont construits ici (SSID = données ; méta = texte traduit)
  const liste3 = $('cy-e3-options')
  E3_RESEAUX.forEach((r, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'cy-mdp-opt cy-reseau'
    b.dataset.opt = String(i)
    b.innerHTML = '<span class="cy-mdp-txt" translate="no"></span><span class="cy-reseau-meta"><span class="cy-reseau-secu"></span><span class="cy-barres" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="sr cy-reseau-signal"></span></span><span class="cy-mdp-motif" hidden></span>'
    b.querySelector('.cy-mdp-txt').textContent = r.ssid
    b.querySelector('.cy-barres').dataset.n = String(r.signal)
    b.classList.toggle('cy-reseau--ouvert', r.ouvert)
    liste3.append(b)
  })
  function rendreReseaux() {
    liste3.querySelectorAll('.cy-reseau').forEach((b) => {
      const r = E3_RESEAUX[Number(b.dataset.opt)]
      b.querySelector('.cy-reseau-secu').textContent = r.ouvert ? t('e3.ouvert') : t('e3.protege')
      b.querySelector('.cy-reseau-signal').textContent = ', ' + fmt(t('e3.signal'), { n: r.signal })
    })
  }

  const options = (k) => [...document.querySelectorAll(`#cy-${k}-options .cy-mdp-opt`)]
  function rendreChoix(k) {
    if (k === 'e3') rendreReseaux()
    const e = etat[k]
    const c = CHOIX[k]
    options(k).forEach((b) => {
      const n = Number(b.dataset.opt)
      const ko = e.essais.includes(n)
      const ok = n === c.bonne && !!e.fin
      b.classList.toggle('ko', ko)
      b.classList.toggle('ok', ok)
      b.classList.toggle('eteint', !!e.fin && !ok && !ko)   // un essai raté garde son motif lisible
      b.disabled = !!e.fin || ko
      b.setAttribute('aria-pressed', String(ok || ko))
      const motif = b.querySelector('.cy-mdp-motif')
      motif.hidden = !ko
      motif.textContent = ko ? t(`${k}.options.${n}.non`) : ''
    })
  }
  for (const k of Object.keys(CHOIX)) {
    options(k).forEach((b) => b.addEventListener('click', () => {
      const e = etat[k]
      if (e.fin || !ouverte(k)) return
      demarrer()
      const n = Number(b.dataset.opt)
      if (n === CHOIX[k].bonne) return reussir(k)
      if (!e.essais.includes(n)) { e.essais.push(n); e.erreurs++ }
      retours[k] = { cle: 'faux', ton: 'ko' }
      ecrireEtat(etat)
      rendre()
      secouer(b)
      // focus sur une option encore jouable (celle-ci vient d'être désactivée)
      const suivante = options(k).find((o) => !o.disabled)
      if (suivante) suivante.focus({ preventScroll: true })
    }))
  }

  /* ---------- 02 · hameçonnage ---------- */
  // Le bouton du mail est un VRAI lien vers la simulation (confirmation-don.html,
  // page interne au site, rien n'y est saisi ni envoyé). Survol / focus : la
  // barre d'état simulée montre l'adresse réelle. Au toucher (pas de survol
  // possible), le premier appui épingle l'adresse, le second suit le lien.
  const mail = $('cy-mail')
  const mailBtn = $('cy-mail-btn')
  const barreLib = $('cy-mail-barre-lib')
  const barreUrl = $('cy-mail-url')
  const barre = $('cy-mail-barre')
  const de = $('cy-mail-de')
  const entetes = $('cy-mail-entetes')
  const signaux = [...document.querySelectorAll('#cy-signaux .cy-signal')]
  let survol = false
  let epingle = false   // touché : l'adresse reste affichée
  let signal = ''       // signal surligné dans le mail ('' | urgence | expediteur | donnees | lien)
  let deSurvol = false, deOuvert = false
  function rendreE2() {
    const vue = survol || epingle || signal === 'lien' || !!etat.e2.fin
    barre.classList.toggle('est-visible', vue)
    barreLib.textContent = vue ? t('e2.mail.barre') : t('e2.mail.barreVide')
    barreUrl.textContent = vue ? E2_URL : ''
    $('cy-mail-btn-lib').textContent = t('e2.mail.bouton')
    // en-têtes complets de l'expéditeur
    const ouvert = deSurvol || deOuvert
    entetes.hidden = !ouvert
    de.setAttribute('aria-expanded', String(deOuvert))
    // signaux
    if (signal) mail.dataset.signal = signal
    else delete mail.dataset.signal
    signaux.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.signal === signal)))
    $('cy-signal-texte').textContent = signal ? t(`e2.signaux.${signal}.texte`) : ''
  }
  const montrer = (v) => { survol = v; rendreE2() }
  let tactile = false
  mailBtn.addEventListener('pointerdown', (e) => { tactile = e.pointerType === 'touch' || e.pointerType === 'pen' })
  mailBtn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') montrer(true) })
  mailBtn.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') montrer(false) })
  mailBtn.addEventListener('focus', () => montrer(true))
  mailBtn.addEventListener('blur', () => montrer(false))
  mailBtn.addEventListener('click', (e) => {
    if (tactile && !epingle) { e.preventDefault(); epingle = true; rendreE2() }
    tactile = false
  })
  // expéditeur : survol (souris) ou appui / Entrée (bascule)
  de.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { deSurvol = true; rendreE2() } })
  de.closest('dd').addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { deSurvol = false; rendreE2() } })
  de.addEventListener('click', () => { deOuvert = !deOuvert; deSurvol = false; rendreE2() })
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (deOuvert || deSurvol)) { deOuvert = deSurvol = false; rendreE2(); de.focus() } })
  document.addEventListener('pointerdown', (e) => { if (deOuvert && !de.closest('dd').contains(e.target)) { deOuvert = false; rendreE2() } })
  signaux.forEach((b) => b.addEventListener('click', () => {
    signal = signal === b.dataset.signal ? '' : b.dataset.signal
    rendreE2()
  }))

  /* ---------- saisies libres : 02, 04, 05, 06 ---------- */
  function formulaire(k, verifier) {
    $(`cy-${k}-form`).addEventListener('submit', (ev) => {
      ev.preventDefault()
      if (etat[k].fin || !ouverte(k)) return
      const champ = $(`cy-${k}-champ`)
      if (!champ.value.trim()) return refuser(k, 'vide', champ, 'ko', false)
      demarrer()
      const r = verifier(champ.value)
      if (r === true) return reussir(k)
      refuser(k, r.cle, champ, r.ton || 'ko', r.compte !== false)
    })
  }
  formulaire('e2', (brut) => {
    const v = domaine(brut)
    if (v === E2_DOMAINE) return true
    if (E2_PRESQUE.includes(v)) return { cle: 'e2.presque', ton: 'presque' }
    if (E2_LEURRE.includes(v)) return { cle: 'e2.leurre' }
    return { cle: 'faux' }
  })
  formulaire('e4', (brut) => {
    const v = telephone(brut)
    if (v === E4_NUMERO) return true
    if (v === E4_LEURRE) return { cle: 'e4.leurre' }
    if (E4_PRESQUE.includes(v)) return { cle: 'e4.presque', ton: 'presque' }
    return { cle: 'faux' }
  })
  formulaire('e5', (brut) => {
    const v = champJson(brut)
    if (v === E5_CHAMP || v === 'mdphash' || v === 'hash' || v === 'motdepasse' || v === 'password') return true
    if (E5_PRESQUE.includes(v)) return { cle: 'e5.presque', ton: 'presque' }
    return { cle: 'faux' }
  })

  /* ---------- 06 · code d'alarme ---------- */
  const champ6 = $('cy-e6-champ')
  const ecran = $('cy-ecran')
  const clavier = $('cy-clavier')
  const TOUCHES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'effacer', '0', 'ok']
  TOUCHES.forEach((k) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'cy-touche'
    b.dataset.touche = k
    if (E6_USEES.includes(k)) b.classList.add('cy-touche--usee')
    if (k === 'ok') b.classList.add('cy-touche--ok')
    if (k === 'effacer') b.classList.add('cy-touche--effacer')
    b.addEventListener('click', () => {
      if (etat.e6.fin) return
      if (k === 'ok') { $('cy-e6-form').requestSubmit(); return }
      champ6.value = k === 'effacer' ? '' : chiffres(champ6.value + k).slice(0, 4)
      majEcran()
    })
    clavier.append(b)
  })
  function majEcran() {
    const c = etat.e6.fin ? E6_CODE : chiffres(champ6.value).slice(0, 4)
    ecran.textContent = (c + '····').slice(0, 4)
    ecran.classList.toggle('est-saisi', c.length > 0)
  }
  champ6.addEventListener('input', () => {
    const c = chiffres(champ6.value).slice(0, 4)
    if (champ6.value !== c) champ6.value = c
    majEcran()
  })
  function rendreE6() {
    clavier.querySelectorAll('.cy-touche').forEach((b) => {
      const k = b.dataset.touche
      const lib = k === 'effacer' ? t('e6.effacer') : k === 'ok' ? t('valider') : k
      b.textContent = k === 'effacer' ? '⌫' : k === 'ok' ? 'OK' : k
      b.setAttribute('aria-label', E6_USEES.includes(k) ? `${lib}, ${t('e6.usee')}` : lib)
      b.disabled = !!etat.e6.fin
    })
    if (etat.e6.fin) champ6.value = E6_CODE
    majEcran()
    $('cy-boitier').classList.toggle('est-arme', !!etat.e6.fin)
  }
  formulaire('e6', (brut) => {
    const c = chiffres(brut)
    if (c.length !== 4) return { cle: 'e6.longueur', compte: false }
    if (c === E6_CODE) return true
    if ([...c].some((d) => !E6_USEES.includes(d))) return { cle: 'e6.horsTouches' }
    return { cle: 'e6.bonnesTouches', ton: 'presque' }
  })

  /* ---------- indices → solution ---------- */
  for (const k of ORDRE) {
    $(`cy-${k}-indice`).addEventListener('click', () => {
      const e = etat[k]
      if (e.fin || !ouverte(k)) return
      demarrer()
      if (e.indices < 2) {
        e.indices++
        retours[k] = null
        ecrireEtat(etat)
        rendre()
        entrer($(`cy-${k}-indices`).lastElementChild)
      } else {
        e.fin = 'revelee'
        retours[k] = { cle: 'revelee', ton: 'attente' }
        apresFin(k)
      }
    })
    $(`cy-${k}-suite`).addEventListener('click', () => {
      const suite = ORDRE[ORDRE.indexOf(k) + 1]
      const cible = suite ? $(`cy-${suite}`) : $('cy-fin')
      if (!cible || cible.hidden) return
      cible.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'start' })
      const focus = suite ? cible.querySelector('.cy-contenu button:not(:disabled), .cy-contenu input:not(:disabled)') : cible
      if (focus) focus.focus({ preventScroll: true })
    })
  }

  /* ---------- verdicts ---------- */
  function reussir(k) {
    etat[k].fin = 'resolue'
    retours[k] = { cle: 'exact', ton: 'ok' }
    apresFin(k)
  }
  function refuser(k, cle, cible, ton, compte) {
    if (compte) { etat[k].erreurs++; ecrireEtat(etat) }
    retours[k] = { cle, ton }
    rendreEnigme(k)
    secouer(cible)
    cible.focus({ preventScroll: true })
  }
  function apresFin(k) {
    if (fini() && !etat.finPartie) cloturer()
    ecrireEtat(etat)
    rendre()
    entrer($(`cy-${k}-expl`))
    entrer($(`cy-${k}-etoiles`))
    const suite = ORDRE[ORDRE.indexOf(k) + 1]
    if (suite && !etat[suite].fin) entrer($(`cy-${suite}`).querySelector('.cy-contenu'))
    else if (fini()) entrer($('cy-fin'))
  }
  /* fin de partie : temps figé, record comparé (meilleur score, puis meilleur temps) */
  function cloturer() {
    etat.finPartie = Date.now()
    if (!etat.debut) etat.debut = etat.finPartie
    battre()
    const score = scoreTotal()
    const ms = etat.finPartie - etat.debut
    const r = lireRecord()
    etat.nouveauRecord = !r || score > r.score || (score === r.score && ms < r.ms)
    if (etat.nouveauRecord) {
      try { localStorage.setItem(CLE_RECORD, JSON.stringify({ score, ms, etoiles: somme(etoilesDe), date: new Date(etat.finPartie).toISOString().slice(0, 10) })) } catch { /* stockage indisponible */ }
    }
  }

  function rendreFin() {
    const fin = $('cy-fin')
    fin.hidden = !fini()
    if (!fini()) return
    const ms = etat.finPartie && etat.debut ? etat.finPartie - etat.debut : 0
    $('cy-score').textContent = String(scoreTotal())
    $('cy-temps').textContent = duree(ms)
    $('cy-etoiles-total').textContent = String(somme(etoilesDe))
    const r = lireRecord()
    $('cy-record').textContent = r ? fmt(t('fin.recordDetail'), { score: r.score, temps: duree(r.ms) }) : '—'
    const nr = $('cy-record-nouveau')
    nr.hidden = !etat.nouveauRecord
    nr.textContent = etat.nouveauRecord ? t('fin.nouveauRecord') : ''

    const corps = $('cy-recap-corps')
    corps.textContent = ''
    for (const k of ORDRE) {
      const e = etat[k]
      const tr = document.createElement('tr')
      const salle = document.createElement('th')
      salle.scope = 'row'
      salle.innerHTML = '<span class="cy-recap-num"></span> <span class="cy-recap-nom"></span>'
      salle.querySelector('.cy-recap-num').textContent = t(`${k}.num`)
      salle.querySelector('.cy-recap-nom').textContent = t(`${k}.salle`)
      const n = etoilesDe(e)
      const cell = (txt, classe) => { const td = document.createElement('td'); td.textContent = txt; if (classe) td.className = classe; return td }
      const et = cell('★'.repeat(n) + '☆'.repeat(3 - n), 'cy-recap-etoiles')
      et.setAttribute('aria-label', e.fin === 'revelee' ? t('fin.recap.solution') : fmt(t('etoilesLib'), { n }))
      tr.dataset.etat = e.fin || ''
      tr.append(salle, et, cell(String(e.indices), 'cy-nb'), cell(String(e.erreurs), 'cy-nb'), cell(String(pointsDe(e)), 'cy-nb'))
      corps.append(tr)
    }
    const n = somme((e) => e.indices)
    const s = ORDRE.filter((k) => etat[k].fin === 'revelee').length
    const er = somme((e) => e.erreurs)
    $('cy-bilan').textContent = n === 0 && s === 0 && er === 0 ? t('fin.parfait') : fmt(t('fin.bilan'), { n, s, e: er })
  }

  /* ---------- mouvement (réduit → rien) ---------- */
  function secouer(el) {
    if (reduit || !el) return
    el.classList.remove('cy-refus'); void el.offsetWidth; el.classList.add('cy-refus')
  }
  function entrer(el) {
    if (reduit || !el) return
    el.classList.remove('cy-entre'); void el.offsetWidth; el.classList.add('cy-entre')
  }
  document.addEventListener('animationend', (e) => e.target.classList?.remove('cy-refus'))

  /* ---------- recommencer (le record reste) ---------- */
  function remettre() {
    etat = vierge()
    for (const k of ORDRE) retours[k] = null
    epingle = false
    signal = ''
    deOuvert = deSurvol = false
    for (const k of ['e2', 'e4', 'e5', 'e6']) $(`cy-${k}-champ`).value = ''
    try { sessionStorage.removeItem(CLE) } catch { /* rien */ }
    battre()
    rendre()
    $('cy-rancon').scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'start' })
  }
  $('cy-reset').addEventListener('click', () => {
    if (!etat.debut && !resolues()) return
    if (!fini() && !window.confirm(t('reinitConfirm'))) return
    remettre()
  })
  $('cy-rejouer').addEventListener('click', remettre)

  // iOS : :active ne s'applique qu'avec un écouteur tactile (appui instantané, skill §1)
  document.addEventListener('touchstart', () => {}, { passive: true })
  document.addEventListener('aube:langue', rendre)
  document.addEventListener('aube:contenu', rendre)
  battre()
  rendre()
})
