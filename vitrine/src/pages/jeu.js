/* ============================================================
   ESCAPE GAME — Opération Aube Rouge (port v2 de site/js/game.js)
   Défi Cyber Escape Challenge (Aman Technologies) · NDI 2026

   Modèle de confiance INCHANGÉ : le navigateur n'a AUCUNE réponse.
   Il affiche les énigmes (champs publics) et demande au serveur
   (api/verrou.php, session PHP) de valider, donner un indice, mesurer
   le temps et inscrire le score. Explications et indices n'arrivent
   qu'une fois mérités. Hors ligne : réponses gardées (localStorage)
   et envoyées au retour du réseau.
   Contrat DOM : #verrous, #panel, #p-*, #g-*.
   ============================================================ */
import { demarrerPage, reduit } from '../commun.js'
import { typo } from '../lib/typo.js'
import { texte } from '../lib/traversee.js'
import { localiser, paramLangue } from '../lib/langue.js'

/* ---------- données publiques ----------
   Embarquées = REPLI (réseau coupé) : le fichier servi data/enigmes.json
   lui-même, importé au build (FR + surcouche « en »). Ni réponses, ni
   indices, ni explications (data/.reponses.json, serveur). */
import ENIGMES_JSON from '../../../site/data/enigmes.json'
const EMBARQUE = ENIGMES_JSON

demarrerPage((CONFIG) => {
  const P = CONFIG.pages.jeu
  // libellés posés par JS : lus via texte() (anglais pendant « Contrôle britannique »)
  const t = (cle) => texte(`pages.jeu.${cle}`)
  const m = (cle, v) => String(t(`msg.${cle}`) || '').replace(/\{(\w+)\}/g, (_, k) =>
    String(typeof v === 'object' && v ? v[k] : v))

  let BRUT = EMBARQUE                  // données telles que servies (FR + « en »)
  let ENIGMES = localiser(BRUT)        // dans la langue courante
  const API = 'api/verrou.php'
  const API_SCORE = 'api/score.php'
  const PENALTY_MIN = 2

  /* ---------- réseau ---------- */
  function minuteur(ms) {
    const ctrl = new AbortController()
    return { signal: ctrl.signal, t: setTimeout(() => ctrl.abort(), ms) }
  }
  function getJSON(url, opts = {}, ms = 3000) {
    const to = minuteur(ms)
    return fetch(url, { ...opts, signal: to.signal })
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() })
      .finally(() => clearTimeout(to.t))
  }
  /* Résout {status, data} ; rejette si le réseau manque (ou 5xx / non-JSON :
     traité comme une coupure, la réponse est gardée). */
  function api(body, ms = 5000) {
    const to = minuteur(ms)
    const opts = { method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store', signal: to.signal }
    if (body) { opts.headers = { 'Content-Type': 'application/json' }; opts.body = JSON.stringify(body) }
    return fetch(API + paramLangue(), opts).then((r) =>   // ?lang=en : indices, explications, erreurs en anglais
      r.json().catch(() => null).then((d) => {
        clearTimeout(to.t)
        if (r.status >= 500 || d === null) throw new Error('serveur indisponible')
        return { status: r.status, data: d }
      }), (e) => { clearTimeout(to.t); throw e })
  }
  const valideEnigmes = (d) => Array.isArray(d) && d.length > 0 &&
    d.every((x) => x && typeof x.id === 'string' && typeof x.titre === 'string' && typeof x.question === 'string')
  const charger = () => getJSON('data/enigmes.json', { cache: 'no-cache' }, 3000)
    .then((d) => (valideEnigmes(d) ? d : EMBARQUE)).catch(() => EMBARQUE)

  /* Tableau partagé (GET api/score.php). null = indisponible → tableau local. */
  let shared = null
  function lignesValides(d) {
    const rows = Array.isArray(d) ? d : (d && Array.isArray(d.scores) ? d.scores : null)
    if (!rows) return null
    return rows.filter((r) => r && typeof r.pseudo === 'string' && typeof r.time === 'number' && isFinite(r.time))
      .sort((a, b) => a.time - b.time)
  }
  function refreshShared() {
    return getJSON(API_SCORE, { cache: 'no-store' }, 2500)
      .then((d) => { shared = lignesValides(d) })
      .catch(() => { shared = null })
      .then(() => { if (!el.win.hidden) renderBoard() })
  }

  /* ---------- état (miroir de la session serveur + file d'attente) ----------
     Même clé que v1 : une partie commencée sur l'ancien front continue. */
  const KEY = 'aube_jeu_v2'
  try { localStorage.removeItem('aube_jeu_v1') } catch (e) { /* ancien format */ }
  function vide() {
    return {
      started: null, frozen: null, solved: [], hintsUsed: {}, hintTexts: {}, expls: {}, totaux: {},
      queue: [], rejets: {}, needStart: false, pendingFin: null, saved: false, officialMs: null, board: []
    }
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY))
      if (s && Array.isArray(s.solved)) {
        const base = vide()
        Object.keys(base).forEach((k) => { if (s[k] === undefined) s[k] = base[k] })
        return s
      }
    } catch (e) { /* corrompu : repart de zéro */ }
    return vide()
  }
  let state = load()
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e) {} }

  /* Recopie l'état de session renvoyé par le serveur (source de vérité). */
  function sync(s) {
    if (!s || !s.actif) return
    state.solved = Array.isArray(s.resolus) ? s.resolus.slice() : []
    state.hintsUsed = s.vus || {}
    state.totaux = s.totaux || state.totaux
    const textes = s.textes || {}
    state.hintTexts = {}
    state.expls = {}
    Object.keys(textes).forEach((id) => {
      if (Array.isArray(textes[id].hints)) state.hintTexts[id] = textes[id].hints
      if (typeof textes[id].expl === 'string') state.expls[id] = textes[id].expl
    })
    if (typeof s.ecoule === 'number') {
      state.started = Date.now() - s.ecoule * 1000
      state.frozen = s.termine ? s.ecoule * 1000 : null
    }
    state.saved = !!s.fini
    state.needStart = false
    state.queue = state.queue.filter((q) => state.solved.indexOf(q.id) < 0)
    save()
  }

  /* ---------- utilitaires ---------- */
  const norm = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[\s'"#;,_\-.]/g, '').trim()
  function fmt(ms) {
    let s = Math.floor(ms / 1000)
    let mn = Math.floor(s / 60); s %= 60
    const h = Math.floor(mn / 60); mn %= 60
    return (h > 0 ? h + 'h ' : '') + (h > 0 || mn >= 10 ? '' : '0') + mn + ':' + (s < 10 ? '0' : '') + s
  }
  const totalHints = () => Object.keys(state.hintsUsed).reduce((n, k) => n + (state.hintsUsed[k] || 0), 0)
  const penalty = () => totalHints() * PENALTY_MIN * 60000
  const elapsed = () => (state.frozen !== null ? state.frozen : state.started ? Date.now() - state.started : 0)
  const scoreMs = () => (state.officialMs !== null ? state.officialMs : elapsed() + penalty())
  const isSolved = (id) => state.solved.indexOf(id) >= 0
  const inQueue = (id) => state.queue.some((q) => q.id === id)
  const byId = (id) => ENIGMES.find((x) => x.id === id)
  const numero = (e) => (String(e.num || '').match(/\d+/) || [''])[0] || String(ENIGMES.indexOf(e) + 1).padStart(2, '0')
  /* défile seulement si la cible n'est pas déjà sous les yeux (deux colonnes sur desktop) */
  function amener(node) {
    const r = node.getBoundingClientRect()
    const haut = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--barre-h')) || 56
    if (r.top < haut + 8 || r.top > innerHeight * 0.55) {
      scrollTo({ top: scrollY + r.top - haut - 24, behavior: reduit ? 'auto' : 'smooth' })
    }
  }

  /* ---------- éléments ---------- */
  const $ = (id) => document.getElementById(id)
  const el = {
    verrous: $('verrous'), panel: $('panel'), title: $('p-title'), story: $('p-story'), content: $('p-content'),
    question: $('p-question'), answer: $('p-answer'), submit: $('p-submit'), hint: $('p-hint'),
    feedback: $('p-feedback'), hints: $('p-hints'), expl: $('p-expl'),
    open: $('g-open'), total: $('g-total'), chrono: $('g-chrono'), hintsN: $('g-hints'),
    start: $('g-start'), reset: $('g-reset'), win: $('g-win'), winMsg: $('g-win-msg'), winStats: $('g-win-stats'),
    pseudo: $('g-pseudo'), saveBtn: $('g-save'), board: $('g-board')
  }

  /* message sous le formulaire de score (créé à la volée, dans #g-win) */
  const saveMsg = document.createElement('p')
  saveMsg.className = 'victoire-note'
  saveMsg.setAttribute('aria-live', 'polite')
  saveMsg.hidden = true
  el.board.parentNode.insertBefore(saveMsg, el.board)
  let saveCle = null   // message de score : clé ou fonction de rendu (relu au changement de langue)
  const setSaveMsg = (x, cle) => { saveMsg.textContent = x || ''; saveMsg.hidden = !x; saveCle = cle || null }

  let current = null
  let busy = false

  let dernierRetour = null   // { ton, cle, v } si le retour vient d'une clé msg
  function feedback(ton, x) {
    el.feedback.className = 'retour' + (ton ? ' retour--' + ton : '')
    el.feedback.textContent = x || ''
    dernierRetour = null
  }
  function retour(ton, cle, v) { feedback(ton, m(cle, v)); dernierRetour = { ton, cle, v } }
  function libelleStart(enCours) {
    el.start.textContent = t(enCours ? 'enCours' : 'lancer')
    el.start.classList.toggle('btn--trait', !!enCours)
  }

  /* ---------- rendu ---------- */
  function renderVerrous() {
    el.verrous.textContent = ''
    ENIGMES.forEach((e) => {
      const ok = isSolved(e.id)
      const wait = !ok && inQueue(e.id)
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'verrou' + (ok ? ' open' : '') + (wait ? ' attente' : '') + (current && current.id === e.id ? ' actif' : '')
      if (current && current.id === e.id) b.setAttribute('aria-current', 'true')
      const num = document.createElement('span'); num.className = 'v-num'; num.textContent = numero(e)
      const corps = document.createElement('span'); corps.className = 'v-corps'
      const titre = document.createElement('span'); titre.className = 'v-titre'; titre.textContent = typo(e.titre)
      const cat = document.createElement('span'); cat.className = 'v-cat'; cat.textContent = e.cat || ''
      corps.append(titre, cat)
      const etat = document.createElement('span'); etat.className = 'v-etat'
      etat.textContent = ok ? m('etatOuvert') : wait ? m('etatAttente') : m('etatFerme')
      b.append(num, corps, etat)
      b.addEventListener('click', () => openEnigma(e.id))
      el.verrous.appendChild(b)
    })
    el.open.textContent = state.solved.length
    el.total.textContent = ENIGMES.length
    el.hintsN.textContent = totalHints()
  }

  function lockPanel(locked) { el.answer.disabled = locked; el.submit.disabled = locked }

  function openEnigma(id) {
    const e = byId(id)
    if (!e) return
    current = e
    const ok = isSolved(e.id)
    el.panel.hidden = false
    el.title.textContent = ''
    const k = document.createElement('span'); k.className = 'panneau-kicker'
    k.textContent = `${numero(e)} · ${e.cat || ''}`
    el.title.append(k, document.createTextNode(typo(e.titre)))
    el.story.textContent = typo(e.story || '')
    el.content.innerHTML = e.content || ''   // données publiques du serveur (balisage terminal)
    el.question.textContent = typo(e.question)
    el.answer.value = ''
    lockPanel(ok)
    feedback('', '')
    el.expl.hidden = true
    renderHints(e)
    renderVerrous()
    if (ok) { retour('ok', 'dejaOuvert'); showExpl(e.id) }
    else if (inQueue(e.id)) {
      el.answer.value = state.queue.find((x) => x.id === e.id).reponse
      retour('attente', 'horsLigne')
    } else if (state.rejets[e.id]) {
      retour('ko', 'rejetDiffere')
      delete state.rejets[e.id]
      save()
    }
    // matérialisation du panneau (interruptible : la classe est reposée à chaque ouverture)
    if (!reduit) { el.panel.classList.remove('arrive'); void el.panel.offsetWidth; el.panel.classList.add('arrive') }
    amener(el.panel)
    if (!ok) el.answer.focus({ preventScroll: true })
  }

  function showExpl(id) {
    if (state.expls[id]) { el.expl.hidden = false; el.expl.textContent = typo(state.expls[id]) }
  }

  function renderHints(e) {
    el.hints.textContent = ''
    const used = state.hintsUsed[e.id] || 0
    const texts = state.hintTexts[e.id] || []
    for (let i = 0; i < used && i < texts.length; i++) {
      const d = document.createElement('p')
      d.className = 'indice'
      const n = document.createElement('span'); n.className = 'indice-n'; n.textContent = `${m('indiceLibelle')} ${i + 1}`
      d.append(n, document.createTextNode(typo(texts[i] || '')))
      el.hints.appendChild(d)
    }
    const total = state.totaux[e.id]
    if (isSolved(e.id) || (typeof total === 'number' && used >= total)) {
      el.hint.disabled = true
      el.hint.textContent = t('indice')
    } else {
      el.hint.disabled = false
      el.hint.textContent = typeof total === 'number' ? `${t('indice')} ${used}/${total} · +2 min` : `${t('indice')} · +2 min`
    }
  }

  /* ---------- actions ---------- */
  function onSolved(id, expl, termine, silencieux) {
    if (!isSolved(id)) state.solved.push(id)
    if (typeof expl === 'string') state.expls[id] = expl
    state.queue = state.queue.filter((q) => q.id !== id)
    delete state.rejets[id]
    save()
    if (current && current.id === id) {
      retour('ok', silencieux ? 'exactDiffere' : 'exact')
      showExpl(id)
      lockPanel(true)
      el.hint.disabled = true
    }
    renderVerrous()
    if (termine || state.solved.length === ENIGMES.length) {
      // le serveur a figé le chrono : temps officiel avant la victoire
      api(null, 3000).then((r) => { if (r.status === 200) sync(r.data) }, () => {}).then(finish)
    }
  }

  function enAttente(id, reponse) {
    state.queue = state.queue.filter((q) => q.id !== id)
    state.queue.push({ id, reponse })
    save()
    if (current && current.id === id) retour('attente', 'horsLigne')
    renderVerrous()
  }

  function check() {
    if (!current || isSolved(current.id) || busy) return
    const id = current.id
    const reponse = el.answer.value
    if (norm(reponse) === '') { retour('ko', 'vide'); return }
    busy = true
    el.submit.disabled = true
    retour('', 'verification')
    const envoi = state.needStart ? demarrerSession() : Promise.resolve()
    envoi.then(() => api({ action: 'check', id, reponse })).then((r) => {
      busy = false
      el.submit.disabled = false
      if (r.status === 200 && r.data.ok) onSolved(id, r.data.expl, r.data.termine, false)
      else if (r.status === 200) {
        if (current && current.id === id) {
          retour('ko', 'faux')
          el.answer.select()
          if (!reduit) { el.answer.classList.remove('refus'); void el.answer.offsetWidth; el.answer.classList.add('refus') }
        }
      } else if (r.status === 429) retour('ko', 'limite', r.data.attente || 60)
      else feedback('ko', (r.data.error ? typo(r.data.error) : m('refuse')))
    }, () => {
      busy = false
      el.submit.disabled = false
      enAttente(id, reponse)
    })
  }

  function useHint() {
    if (!current || busy) return
    const e = current
    const used = state.hintsUsed[e.id] || 0
    busy = true
    el.hint.disabled = true
    const envoi = state.needStart ? demarrerSession() : Promise.resolve()
    envoi.then(() => api({ action: 'indice', id: e.id, n: used + 1 })).then((r) => {
      busy = false
      if (r.status === 200 && r.data.ok) {
        state.hintsUsed[e.id] = r.data.n
        if (!state.hintTexts[e.id]) state.hintTexts[e.id] = []
        state.hintTexts[e.id][r.data.n - 1] = r.data.texte
        state.totaux[e.id] = r.data.total
        save()
      } else if (current === e) feedback('ko', (r.data && r.data.error ? typo(r.data.error) : m('indiceIndispo')))
      if (current === e) renderHints(e)
      el.hintsN.textContent = totalHints()
    }, () => {
      busy = false
      if (current === e) { renderHints(e); retour('attente', 'horsLigneIndice') }
    })
  }

  /* Nouvelle session serveur (le chrono serveur part maintenant). */
  function demarrerSession() {
    return api({ action: 'start' }).then((r) => {
      if (r.status === 200) {
        const garde = state.queue.slice()
        sync(r.data)
        state.queue = garde
        save()
      }
    })
  }

  function start() {
    if (!state.started) {
      state.started = Date.now()
      state.needStart = true
      save()
      demarrerSession().then(renderVerrous, () => { /* hors ligne : démarrera au retour du réseau */ })
    }
    openEnigma((ENIGMES.find((e) => !isSolved(e.id)) || ENIGMES[0]).id)
    libelleStart(true)
  }

  function finish() {
    el.panel.hidden = true
    el.win.hidden = false
    texteVictoire()
    if (state.saved) el.saveBtn.disabled = true
    else if (state.pendingFin) setSaveMsg(m('horsLigneScore'), 'horsLigneScore')
    libelleSave()
    renderBoard()
    refreshShared()
    amener(el.win)
  }
  function texteVictoire() {
    const officiel = state.frozen !== null
    el.winStats.textContent = m('temps', { t: fmt(elapsed()) }) +
      (totalHints() > 0 ? m('penalite', totalHints() * PENALTY_MIN) : '') +
      m('score', { t: fmt(scoreMs()) }) + m(officiel ? 'officiel' : 'estimation')
    el.winMsg.textContent = `${m('victoire', { t: fmt(scoreMs()) })} ${m('motIntrus')}`
  }
  function libelleSave() {
    el.saveBtn.textContent = t(state.saved ? 'msg.enregistre' : state.pendingFin ? 'msg.garde' : 'inscrire')
  }

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

  function renderBoard() {
    const local = !shared
    const rows = (local ? (state.board || []) : shared).slice(0, 5)
    if (!rows.length) { el.board.innerHTML = `<p class="tableau-vide">${escapeHtml(m('tableauVide'))}</p>`; return }
    let html = local ? `<p class="tableau-vide">${escapeHtml(m('tableauLocal'))}</p>` : ''
    html += `<table><thead><tr><th scope="col">${escapeHtml(m('colRang'))}</th><th scope="col">${escapeHtml(m('colPseudo'))}</th><th scope="col">${escapeHtml(m('colScore'))}</th></tr></thead><tbody>`
    rows.forEach((r, i) => {
      html += `<tr><td>${i + 1}</td><td>${escapeHtml(r.pseudo)}${local ? ` <small>${escapeHtml(m('local'))}</small>` : ''}</td><td>${fmt(r.time)}</td></tr>`
    })
    el.board.innerHTML = html + '</tbody></table>'
  }

  function ajouterLocal(p) {
    if (!state.board) state.board = []
    state.board = state.board.filter((r) => r.pseudo !== p)
    state.board.push({ pseudo: p, time: scoreMs(), date: Date.now() })
    state.board.sort((a, b) => a.time - b.time)
    state.board = state.board.slice(0, 5)
    save()
  }

  /* Espace joueur : XP créditée par le serveur (verrou.php → lib/joueur.php)
     si un compte est connecté ; null sinon. */
  function xpTexte(xp) {
    if (!xp) return ''
    return xp.gagne ? m('xpGagne', { n: xp.gagne, niveau: xp.niveau }) : m('xpDeja')
  }

  /* Inscription du score : le SERVEUR calcule le temps (action « fin »). */
  function envoyerFin(p) {
    return api({ action: 'fin', pseudo: p }).then((r) => {
      if (r.status === 201 && r.data.ok) {
        state.saved = true
        state.pendingFin = null
        state.officialMs = r.data.time
        ajouterLocal(p)
        shared = lignesValides(r.data.scores) || shared
        el.saveBtn.disabled = true
        libelleSave()
        // message relu au changement de langue (saveCle = fonction de rendu)
        const d = r.data
        const rendu = () => (d.meilleur
          ? m('scoreOfficiel', { t: fmt(d.time), rang: d.rang ? m('rang', { n: d.rang }) : '' })
          : m('meilleurReste', { t: fmt(d.time) })) + xpTexte(d.xp)
        setSaveMsg(rendu(), rendu)
        refreshShared()
      } else if (r.status === 409 && /déjà/.test(r.data.error || '')) {
        state.saved = true
        state.pendingFin = null
        el.saveBtn.disabled = true
        libelleSave()
        setSaveMsg(typo(r.data.error))
      } else {
        state.pendingFin = null
        el.saveBtn.disabled = false
        setSaveMsg((r.data.error ? typo(r.data.error) : m('refusInscription')))
      }
      save()
      renderBoard()
    })
  }

  function saveScore() {
    if (state.saved || busy) return
    const p = (el.pseudo.value || '').trim() || 'anonyme'
    el.saveBtn.disabled = true
    busy = true
    envoyerFin(p).then(() => { busy = false }, () => {
      busy = false
      state.pendingFin = p
      ajouterLocal(p)
      libelleSave()
      setSaveMsg(m('horsLigneScore'), 'horsLigneScore')
      renderBoard()
    })
  }

  /* ---------- file d'attente : renvoi au retour du réseau ---------- */
  let flushing = false
  function flushQueue() {
    if (flushing || (!state.queue.length && !state.pendingFin && !state.needStart)) return
    if (!state.started) return
    flushing = true
    const p = state.needStart ? demarrerSession() : Promise.resolve()
    function suivant() {
      if (!state.queue.length) return null
      const q = state.queue[0]
      return api({ action: 'check', id: q.id, reponse: q.reponse }).then((r) => {
        if (r.status === 200 && r.data.ok) onSolved(q.id, r.data.expl, r.data.termine, true)
        else if (r.status === 429) throw new Error('limite')   // on réessaiera plus tard
        else {
          state.queue.shift()
          state.rejets[q.id] = true
          save()
          renderVerrous()
          if (current && current.id === q.id) {
            retour('ko', 'rejetDiffere')
            delete state.rejets[q.id]
            save()
          }
        }
        return suivant()
      })
    }
    p.then(suivant).then(() => {
      if (state.pendingFin && !state.saved && state.solved.length === ENIGMES.length) return envoyerFin(state.pendingFin)
    }).then(() => { flushing = false }, () => { flushing = false })
  }
  addEventListener('online', flushQueue)
  setInterval(() => { if (state.queue.length || state.pendingFin || state.needStart) flushQueue() }, 20000)

  /* ---------- chrono ---------- */
  setInterval(() => { if (state.started) el.chrono.textContent = fmt(elapsed()) }, 1000)

  /* ---------- init ---------- */
  el.submit.addEventListener('click', check)
  el.answer.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') check() })
  el.hint.addEventListener('click', useHint)
  el.start.addEventListener('click', start)
  el.saveBtn.addEventListener('click', saveScore)
  el.reset.addEventListener('click', () => {
    if (!confirm(m('reinitConfirm'))) return
    const board = state.board
    try { localStorage.removeItem(KEY) } catch (e) {}
    state = vide()
    state.board = board                       // le tableau local survit
    save()
    api({ action: 'reset' }).catch(() => {})
    current = null
    renderVerrous()
    el.panel.hidden = true
    el.win.hidden = true
    el.chrono.textContent = '00:00'
    libelleStart(false)
    el.saveBtn.disabled = false
    libelleSave()
    setSaveMsg('')
  })

  /* changement de langue : tous les libellés posés par JS sont relus */
  /* panneau ouvert : textes relus dans la langue courante (sans focus, sans
     défilement, la saisie en cours est gardée) */
  function retraduirePanneau() {
    const e = current && byId(current.id)
    if (!e || el.panel.hidden) return
    current = e
    const k = el.title.querySelector('.panneau-kicker')
    el.title.textContent = ''
    if (k) { k.textContent = `${numero(e)} · ${e.cat || ''}`; el.title.append(k) }
    el.title.append(document.createTextNode(typo(e.titre)))
    el.story.textContent = typo(e.story || '')
    el.content.innerHTML = e.content || ''
    el.question.textContent = typo(e.question)
    renderHints(e)
    if (!el.expl.hidden) showExpl(e.id)
  }
  document.addEventListener('aube:langue', () => {
    ENIGMES = localiser(BRUT)
    libelleStart(!!state.started)
    renderVerrous()
    retraduirePanneau()
    // indices et explications déjà obtenus : relus auprès du serveur dans la nouvelle langue
    if (state.started && (Object.keys(state.hintTexts).length || Object.keys(state.expls).length)) {
      api(null, 3000).then((r) => {
        if (r.status !== 200 || !r.data.actif) return
        sync(r.data)
        retraduirePanneau()
      }, () => { /* hors ligne : textes gardés tels quels */ })
    }
    if (dernierRetour) retour(dernierRetour.ton, dernierRetour.cle, dernierRetour.v)
    libelleSave()
    if (!el.win.hidden) { texteVictoire(); renderBoard() }
    if (saveCle) setSaveMsg(typeof saveCle === 'function' ? saveCle() : m(saveCle), saveCle)
  })

  if (state.started) { libelleStart(true); el.chrono.textContent = fmt(elapsed()) }
  renderVerrous()   // premier rendu immédiat (données embarquées) : jamais de liste vide
  Promise.all([
    charger(),
    api(null, 3000).then((r) => (r.status === 200 ? r.data : null), () => null)
  ]).then(([enigmes, s]) => {
    BRUT = enigmes
    ENIGMES = localiser(BRUT)
    if (s && s.actif) sync(s)
    else if (s && !s.actif && state.started && !state.needStart && !state.queue.length) {
      // session serveur expirée : la progression locale n'est plus garantie
      const board = state.board
      state = vide()
      state.board = board
      save()
      libelleStart(false)
    } else if (s && s.totaux) state.totaux = s.totaux
    renderVerrous()
    if (state.started && state.solved.length === ENIGMES.length) finish()
    flushQueue()
  })
})
