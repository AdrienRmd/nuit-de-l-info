/* ============================================================
   CYBER ESCAPE — défi Aman Technologies, section dédiée (cyber.html).
   Trois énigmes de cybersécurité vécues dans le local de l'asso,
   la veille de l'intrusion de l'escape game (jeu.html) :
     01 · mot de passe (choix parmi quatre candidats)
     02 · hameçonnage (lire le vrai domaine d'un lien piégé)
     03 · code d'alarme (déduire le code : touches usées + post-it)
   • Logique 100 % front : les réponses sont vérifiées ici, le joueur
     peut tout contrôler (indices, puis solution expliquée).
   • État de session (sessionStorage « aube.cyber ») : survit au
     rechargement, s'efface avec l'onglet.
   • Textes : CONFIG.pages.cyber (FR) + CONFIG.i18n.en.pages.cyber (EN),
     relus à chaque changement de langue (événement aube:langue).
   • Contrat : identifiants #cy-* uniquement (aucun ID existant réutilisé).
   ============================================================ */
import { demarrerPage, reduit } from '../commun.js'
import { texte } from '../lib/langue.js'

const CLE = 'aube.cyber'
const ORDRE = ['e1', 'e2', 'e3']

/* Réponses attendues (données de jeu, pas du texte : identiques FR/EN). */
const E1_BONNE = 3
const E2_URL = 'https://aube-asso.fr.confirmation-don.co/connexion'
const E2_DOMAINE = 'confirmation-don.co'
const E2_PRESQUE = ['aube-asso.fr.confirmation-don.co']
const E2_LEURRE = ['aube-asso.fr']
const E3_CODE = '2026'
const E3_USEES = ['0', '2', '6']

/* ---------- état ---------- */
const vierge = () => ({
  e1: { fin: null, indices: 0, essais: [] },   // fin : null | 'resolue' | 'revelee'
  e2: { fin: null, indices: 0 },
  e3: { fin: null, indices: 0 }
})
function lireEtat() {
  try {
    const v = JSON.parse(sessionStorage.getItem(CLE) || 'null')
    if (!v || typeof v !== 'object') return vierge()
    const e = vierge()
    for (const k of ORDRE) {
      const s = v[k] || {}
      e[k].fin = s.fin === 'resolue' || s.fin === 'revelee' ? s.fin : null
      e[k].indices = Math.max(0, Math.min(2, Number(s.indices) || 0))
      if (k === 'e1') e[k].essais = Array.isArray(s.essais) ? s.essais.filter((n) => Number.isInteger(n) && n >= 0 && n < 4 && n !== E1_BONNE) : []
    }
    return e
  } catch { return vierge() }
}
function ecrireEtat(e) {
  try { sessionStorage.setItem(CLE, JSON.stringify(e)) } catch { /* stockage indisponible : partie le temps de la page */ }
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

demarrerPage(() => {
  const $ = (id) => document.getElementById(id)
  const t = (cle) => texte(`pages.cyber.${cle}`)
  const fmt = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? String(v[k]) : ''))

  let etat = lireEtat()
  const retours = { e1: null, e2: null, e3: null }   // dernier retour affiché : { cle, ton } (relu au changement de langue)

  const ouverte = (k) => { const i = ORDRE.indexOf(k); return i === 0 || !!etat[ORDRE[i - 1]].fin }
  const resolues = () => ORDRE.filter((k) => etat[k].fin).length

  /* ---------- rendu (idempotent : rappelé à chaque changement) ---------- */
  function rendre() {
    for (const k of ORDRE) rendreEnigme(k)
    rendreE1()
    rendreE2()
    rendreE3()
    const n = resolues()
    $('cy-resolues').textContent = String(n)
    $('cy-indices').textContent = String(ORDRE.reduce((s, k) => s + etat[k].indices, 0))
    $('cy-piste').style.transform = `scaleX(${n / ORDRE.length})`
    $('cy-reset').textContent = t('reinitialiser')
    rendreFin()
  }

  function rendreEnigme(k) {
    const li = $(`cy-${k}`)
    const e = etat[k]
    const statut = e.fin === 'resolue' ? 'resolue' : e.fin === 'revelee' ? 'revelee' : ouverte(k) ? 'ouverte' : 'verrouillee'
    li.dataset.etat = statut
    const contenu = li.querySelector('.cy-contenu')
    contenu.inert = statut === 'verrouillee'
    $(`cy-${k}-statut`).textContent = t(`statut.${statut}`)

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
    if (k === 'e1') return t('e1.solution')
    if (k === 'e2') return E2_DOMAINE
    return E3_CODE
  }

  /* ---------- 01 · mot de passe ---------- */
  const opts = [...document.querySelectorAll('#cy-e1-options .cy-mdp-opt')]
  function rendreE1() {
    const e = etat.e1
    opts.forEach((b) => {
      const n = Number(b.dataset.opt)
      const ko = e.essais.includes(n)
      const ok = n === E1_BONNE && !!e.fin
      b.classList.toggle('ko', ko)
      b.classList.toggle('ok', ok)
      b.classList.toggle('eteint', !!e.fin && !ok && !ko)   // un essai raté garde son motif lisible
      b.disabled = !!e.fin || ko
      b.setAttribute('aria-pressed', String(ok || ko))
      const motif = b.querySelector('.cy-mdp-motif')
      motif.hidden = !ko
      motif.textContent = ko ? t(`e1.options.${n}.non`) : ''
    })
  }
  opts.forEach((b) => b.addEventListener('click', () => {
    const e = etat.e1
    if (e.fin || !ouverte('e1')) return
    const n = Number(b.dataset.opt)
    if (n === E1_BONNE) return reussir('e1')
    if (!e.essais.includes(n)) e.essais.push(n)
    retours.e1 = { cle: 'faux', ton: 'ko' }
    ecrireEtat(etat)
    rendre()
    secouer(b)
    // focus sur une option encore jouable (celle-ci vient d'être désactivée)
    const suivante = opts.find((o) => !o.disabled)
    if (suivante) suivante.focus({ preventScroll: true })
  }))

  /* ---------- 02 · hameçonnage ---------- */
  const mailBtn = $('cy-mail-btn')
  const barreLib = $('cy-mail-barre-lib')
  const barreUrl = $('cy-mail-url')
  const barre = $('cy-mail-barre')
  let survol = false
  let epingle = false   // touché / cliqué : l'adresse reste affichée
  function rendreE2() {
    const vue = survol || epingle || !!etat.e2.fin
    barre.classList.toggle('est-visible', vue)
    barreLib.textContent = vue ? t('e2.mail.barre') : t('e2.mail.barreVide')
    barreUrl.textContent = vue ? E2_URL : ''
    $('cy-e2-champ').placeholder = t('e2.placeholder')
    mailBtn.textContent = t('e2.mail.bouton')
  }
  const montrer = (v) => { survol = v; rendreE2() }
  mailBtn.addEventListener('pointerenter', () => montrer(true))
  mailBtn.addEventListener('pointerleave', () => montrer(false))
  mailBtn.addEventListener('focus', () => montrer(true))
  mailBtn.addEventListener('blur', () => montrer(false))
  // le bouton ne mène nulle part : on montre la destination, sans jamais y aller
  mailBtn.addEventListener('click', () => { epingle = true; rendreE2() })

  $('cy-e2-form').addEventListener('submit', (ev) => {
    ev.preventDefault()
    if (etat.e2.fin || !ouverte('e2')) return
    const champ = $('cy-e2-champ')
    const v = domaine(champ.value)
    if (!v) return refuser('e2', 'vide', champ)
    if (v === E2_DOMAINE) return reussir('e2')
    if (E2_PRESQUE.includes(v)) return refuser('e2', 'e2.presque', champ, 'presque')
    if (E2_LEURRE.includes(v)) return refuser('e2', 'e2.leurre', champ)
    refuser('e2', 'faux', champ)
  })

  /* ---------- 03 · code d'alarme ---------- */
  const champ3 = $('cy-e3-champ')
  const ecran = $('cy-ecran')
  const clavier = $('cy-clavier')
  const TOUCHES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'effacer', '0', 'ok']
  TOUCHES.forEach((k) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'cy-touche'
    b.dataset.touche = k
    if (E3_USEES.includes(k)) b.classList.add('cy-touche--usee')
    if (k === 'ok') b.classList.add('cy-touche--ok')
    if (k === 'effacer') b.classList.add('cy-touche--effacer')
    b.addEventListener('click', () => {
      if (etat.e3.fin) return
      if (k === 'ok') { $('cy-e3-form').requestSubmit(); return }
      champ3.value = k === 'effacer' ? '' : chiffres(champ3.value + k).slice(0, 4)
      majEcran()
    })
    clavier.append(b)
  })
  function majEcran() {
    const c = etat.e3.fin ? E3_CODE : chiffres(champ3.value).slice(0, 4)
    ecran.textContent = (c + '····').slice(0, 4)
    ecran.classList.toggle('est-saisi', c.length > 0)
  }
  champ3.addEventListener('input', () => {
    const c = chiffres(champ3.value).slice(0, 4)
    if (champ3.value !== c) champ3.value = c
    majEcran()
  })
  function rendreE3() {
    clavier.querySelectorAll('.cy-touche').forEach((b) => {
      const k = b.dataset.touche
      const lib = k === 'effacer' ? t('e3.effacer') : k === 'ok' ? t('valider') : k
      b.textContent = k === 'effacer' ? '⌫' : k === 'ok' ? 'OK' : k
      const usee = E3_USEES.includes(k)
      b.setAttribute('aria-label', usee ? `${lib}, ${t('e3.usee')}` : lib)
      b.disabled = !!etat.e3.fin
    })
    if (etat.e3.fin) champ3.value = E3_CODE
    majEcran()
    $('cy-boitier').classList.toggle('est-arme', !!etat.e3.fin)
  }
  $('cy-e3-form').addEventListener('submit', (ev) => {
    ev.preventDefault()
    if (etat.e3.fin || !ouverte('e3')) return
    const c = chiffres(champ3.value)
    if (!c) return refuser('e3', 'vide', champ3)
    if (c.length !== 4) return refuser('e3', 'e3.longueur', champ3)
    if (c === E3_CODE) return reussir('e3')
    if ([...c].some((d) => !E3_USEES.includes(d))) return refuser('e3', 'e3.horsTouches', champ3)
    refuser('e3', 'e3.bonnesTouches', champ3, 'presque')
  })

  /* ---------- indices → solution ---------- */
  for (const k of ORDRE) {
    $(`cy-${k}-indice`).addEventListener('click', () => {
      const e = etat[k]
      if (e.fin || !ouverte(k)) return
      if (e.indices < 2) {
        e.indices++
        retours[k] = null
      } else {
        e.fin = 'revelee'
        retours[k] = { cle: 'revelee', ton: 'attente' }
        apresFin(k)
      }
      ecrireEtat(etat)
      rendre()
      if (!e.fin) entrer($(`cy-${k}-indices`).lastElementChild)
    })
  }

  /* ---------- verdicts ---------- */
  function reussir(k) {
    etat[k].fin = 'resolue'
    retours[k] = { cle: 'exact', ton: 'ok' }
    ecrireEtat(etat)
    rendre()
    apresFin(k)
  }
  function refuser(k, cle, cible, ton = 'ko') {
    retours[k] = { cle, ton }
    rendreEnigme(k)
    secouer(cible)
    cible.focus({ preventScroll: true })
  }
  function apresFin(k) {
    // la suite s'ouvre (révélation douce), ou la fin si tout est refermé
    rendre()
    entrer($(`cy-${k}-expl`))
    const i = ORDRE.indexOf(k)
    const suite = ORDRE[i + 1]
    if (suite && !etat[suite].fin) entrer($(`cy-${suite}`).querySelector('.cy-contenu'))
    else if (resolues() === ORDRE.length) {
      const fin = $('cy-fin')
      entrer(fin)
      fin.focus({ preventScroll: reduit })
    }
  }

  function rendreFin() {
    const fin = $('cy-fin')
    const fini = resolues() === ORDRE.length
    fin.hidden = !fini
    if (!fini) return
    const n = ORDRE.reduce((s, k) => s + etat[k].indices, 0)
    const s = ORDRE.filter((k) => etat[k].fin === 'revelee').length
    $('cy-bilan').textContent = n === 0 && s === 0 ? t('fin.parfait') : fmt(t('fin.bilan'), { n, s })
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

  /* ---------- recommencer ---------- */
  $('cy-reset').addEventListener('click', () => {
    if (!resolues() && !ORDRE.some((k) => etat[k].indices) && !etat.e1.essais.length) return
    if (!window.confirm(t('reinitConfirm'))) return
    etat = vierge()
    for (const k of ORDRE) retours[k] = null
    epingle = false
    $('cy-e2-champ').value = ''
    champ3.value = ''
    try { sessionStorage.removeItem(CLE) } catch { /* rien */ }
    rendre()
    $('cy-e1').scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'start' })
  })

  // iOS : :active ne s'applique qu'avec un écouteur tactile (appui instantané, skill §1)
  document.addEventListener('touchstart', () => {}, { passive: true })
  document.addEventListener('aube:langue', rendre)
  document.addEventListener('aube:contenu', rendre)
  // autre onglet de la même session : rien à suivre (sessionStorage est par onglet)
  rendre()
})
