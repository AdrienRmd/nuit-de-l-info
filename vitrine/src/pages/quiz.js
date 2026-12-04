/* ============================================================
   QUIZ — port v2 de site/js/quiz.js (même moteur, même contrat :
   #q-*, .quiz-opt, #quiz-root, #quiz-done…).
   Source de vérité : data/quiz.json (admin) ; repli embarqué.
   ============================================================ */
import { demarrerPage, reduit } from '../commun.js'
import { typo } from '../lib/typo.js'
import './quiz-terminal.js'   // compteur des réponses envoyées par curl (data/terminal.json)
import { api, indice, suivreEtat } from '../lib/joueur.js'
import { texte } from '../lib/traversee.js'
import { localiser } from '../lib/langue.js'
import { creerVignette } from '../lib/quiz-vignette.js'

/* Données embarquées = REPLI (réseau coupé, data/quiz.json invalide) :
   le fichier servi lui-même, importé au build (une seule source, FR + surcouche « en »). */
import QUIZ_JSON from '../../../site/data/quiz.json'
const EMBARQUE = QUIZ_JSON.questions

const valide = (d) => d && Array.isArray(d.questions) && d.questions.length > 0 &&
  d.questions.every((x) => x && typeof x.q === 'string' && Array.isArray(x.opts) &&
    typeof x.a === 'number' && x.a >= 0 && x.a < x.opts.length)

function charger() {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 3000)
  return fetch('data/quiz.json', { signal: ctrl.signal, cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => (valide(d) ? d.questions : EMBARQUE))
    .catch(() => EMBARQUE)
    .finally(() => clearTimeout(t))
}

demarrerPage((CONFIG) => {
  const P = CONFIG.pages.quiz
  // libellés posés par JS : lus via texte() (anglais pendant « Contrôle britannique »)
  const t = (cle) => texte(`pages.quiz.${cle}`)
  let verdictIdx = -1   // verdict affiché (relu au changement de langue)
  let dernierBon = null // pastille de l'explication courante
  let QUESTIONS = EMBARQUE
  // parcours : 'tout' ou un id de catégorie ; serie = indices (dans QUESTIONS) joués, dans l'ordre
  let mode = 'tout'
  let serie = []
  let resultats = []   // resultats[indice global] = true/false (réponse juste ?)
  // i = position dans la série (pas dans QUESTIONS)
  let i = 0, score = 0, locked = false
  let enAttente = null   // questions serveur arrivées en cours de partie : appliquées au « Recommencer »
  let reponses = []   // indices choisis (null hors parcours) : envoyés au serveur (qui corrige) si un joueur est connecté
  const $ = (id) => document.getElementById(id)
  const els = {
    bar: $('q-bar'), q: $('q-question'), opts: $('q-options'), expl: $('q-expl'), next: $('q-next'),
    root: $('quiz-root'), done: $('quiz-done'), doneMsg: $('quiz-done-msg'), doneTitle: $('quiz-done-title'),
    score: $('quiz-score'), restart: $('q-restart'), compteur: $('q-compteur'),
    parcours: $('q-parcours'), pas: $('q-pas'), cat: $('q-cat'),
    meilleur: $('q-meilleur'), recap: $('q-recap'), recapListe: $('q-recap-liste')
  }
  const barre = els.bar.parentElement
  // vignette animée décorative à droite de l'énoncé (créée si le gabarit HTML est ancien)
  let hoteVignette = $('q-vignette')
  if (!hoteVignette) { hoteVignette = document.createElement('div'); hoteVignette.className = 'quiz-vignette'; hoteVignette.id = 'q-vignette'; els.q.before(hoteVignette) }
  const vignette = creerVignette(hoteVignette, reduit)
  const pad = (n) => String(n).padStart(2, '0')

  /* ---------- catégories ---------- */
  const catDe = (g) => { const c = QUESTIONS[g] && QUESTIONS[g].cat; return typeof c === 'string' && c ? c : 'autre' }
  // catégories présentes, dans l'ordre d'apparition des données
  const categories = () => [...new Set(QUESTIONS.map((_, g) => catDe(g)))]
  const nomCat = (c, court) => t(`categories.${c}.${court ? 'court' : 'nom'}`) || c
  function preparer() {
    if (mode !== 'tout' && !categories().includes(mode)) mode = 'tout'
    serie = QUESTIONS.map((_, g) => g).filter((g) => mode === 'tout' || catDe(g) === mode)
    reponses = QUESTIONS.map(() => null)
    resultats = []
  }

  /* ---------- meilleur score (ce navigateur, par parcours) ---------- */
  const CLE_MEILLEUR = 'aube.quiz.meilleur'
  function meilleurs() {
    try { const v = JSON.parse(localStorage.getItem(CLE_MEILLEUR) || '{}'); return v && typeof v === 'object' ? v : {} } catch { return {} }
  }
  // record = meilleur ratio sur ce parcours, pour le même nombre de questions (données changées → nouveau record)
  function enregistrer(s, n) {
    const m = meilleurs()
    const ancien = m[mode]
    const record = !ancien || ancien.n !== n || s > ancien.s
    if (record) { m[mode] = { s, n }; try { localStorage.setItem(CLE_MEILLEUR, JSON.stringify(m)) } catch { /* stockage refusé : tant pis */ } }
    return { record, s: record ? s : ancien.s, n }
  }
  let dernierMeilleur = null

  /* ---------- sélecteur de parcours ---------- */
  function rendreParcours() {
    if (!els.parcours) return
    const m = meilleurs()
    const choix = ['tout', ...categories()]
    els.parcours.textContent = ''
    choix.forEach((c) => {
      const n = c === 'tout' ? QUESTIONS.length : QUESTIONS.filter((_, g) => catDe(g) === c).length
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'quiz-choix'
      b.dataset.mode = c
      b.setAttribute('aria-pressed', String(c === mode))
      const nom = document.createElement('span')
      nom.className = 'quiz-choix-nom'
      nom.textContent = c === 'tout' ? t('tout') : nomCat(c, true)
      const info = document.createElement('span')
      info.className = 'quiz-choix-info'
      const best = m[c] && m[c].n === n ? ` · ★ ${m[c].s}/${n}` : ''
      info.textContent = `${n} Q${best}`
      b.append(nom, info)
      b.addEventListener('click', () => { if (c !== mode || i > 0 || locked || els.root.hidden) demarrer(c) })
      els.parcours.appendChild(b)
    })
  }

  /* ---------- progression : barre + un pas par question (groupés par catégorie) ---------- */
  function rendrePas() {
    if (!els.pas) return
    els.pas.textContent = ''
    serie.forEach((g, k) => {
      const li = document.createElement('li')
      li.className = 'quiz-pas-item'
      if (k > 0 && catDe(serie[k - 1]) !== catDe(g)) li.classList.add('nouvelle-cat')
      if (g in resultats) li.classList.add(resultats[g] ? 'ok' : 'ko')
      else if (k === i && !els.root.hidden) li.classList.add('courant')
      els.pas.appendChild(li)
    })
  }

  function progression(n) {
    const total = serie.length || 1
    const pct = Math.round((n / total) * 100)
    els.bar.style.transform = `scaleX(${n / total})`
    barre.setAttribute('aria-valuenow', String(pct))
    rendrePas()
  }

  function indicateurCat() {
    if (!els.cat || i >= serie.length) return
    const c = catDe(serie[i])
    const dansCat = serie.filter((g) => catDe(g) === c)
    els.cat.textContent = `${nomCat(c)} · ${dansCat.indexOf(serie[i]) + 1}/${dansCat.length}`
  }

  // question dans la langue courante (surcouche « en » des données, lib/langue.js)
  const question = (k) => localiser(QUESTIONS[serie[k]])
  function show() {
    const item = question(i)
    locked = false
    els.q.textContent = typo(item.q)
    vignette.montrer(QUESTIONS[serie[i]])   // thème = données FR brutes (stable en EN)
    els.expl.hidden = true
    els.expl.textContent = ''
    els.next.hidden = true
    els.opts.textContent = ''
    item.opts.forEach((texte, idx) => {
      const b = document.createElement('button')
      b.className = 'quiz-opt'
      b.type = 'button'
      const lettre = document.createElement('span')
      lettre.className = 'quiz-lettre'
      lettre.setAttribute('aria-hidden', 'true')
      lettre.textContent = String.fromCharCode(65 + idx)
      const t = document.createElement('span')
      t.className = 'quiz-texte'
      t.textContent = typo(texte)
      b.append(lettre, t)
      b.addEventListener('click', () => answer(idx, b))
      els.opts.appendChild(b)
    })
    if (els.compteur) els.compteur.textContent = `${pad(i + 1)} / ${pad(serie.length)}`
    indicateurCat()
    progression(i)
    // nouvelle question : courte entrée (mouvement réduit → rien)
    if (!reduit) { els.root.classList.remove('entre'); void els.root.offsetWidth; els.root.classList.add('entre') }
  }

  function answer(idx, btn) {
    if (locked) return
    locked = true
    const item = question(i)
    const bon = idx === item.a
    reponses[serie[i]] = idx
    resultats[serie[i]] = bon
    vignette.reponse(bon)
    if (bon) { score++; btn.classList.add('ok') }
    else { btn.classList.add('ko'); els.opts.children[item.a].classList.add('ok') }
    Array.prototype.forEach.call(els.opts.children, (b) => { b.disabled = true; if (b !== btn && !b.classList.contains('ok')) b.classList.add('eteint') })
    els.expl.textContent = typo(item.expl || '')
    dernierBon = bon
    els.expl.hidden = !item.expl
    els.next.hidden = false
    libelles()
    progression(i + 1)
    els.next.focus({ preventScroll: true })
  }

  function finish() {
    els.root.hidden = true
    els.done.hidden = false
    progression(serie.length)
    const n = serie.length
    const ratio = score / n
    els.score.innerHTML = ''
    const fort = document.createElement('span'); fort.textContent = String(score)
    const sur = document.createElement('span'); sur.className = 'quiz-score-sur'; sur.textContent = `/${n}`
    els.score.append(fort, sur)
    verdictIdx = (P.verdicts || []).findIndex((x) => ratio >= x.min)
    dernierMeilleur = enregistrer(score, n)
    rendreRecap()
    rendreParcours()
    libelles()
    if (els.compteur) els.compteur.textContent = `${pad(n)} / ${pad(n)}`
    if (!reduit) { els.done.classList.remove('entre'); void els.done.offsetWidth; els.done.classList.add('entre') }
    crediter()
  }

  /* récap final : bonnes réponses par catégorie (barres de même échelle) */
  function rendreRecap() {
    if (!els.recap) return
    const cats = [...new Set(serie.map(catDe))]
    els.recapListe.textContent = ''
    cats.forEach((c) => {
      const gs = serie.filter((g) => catDe(g) === c)
      const bonnes = gs.filter((g) => resultats[g]).length
      const li = document.createElement('li')
      li.className = 'quiz-recap-ligne'
      li.dataset.cat = c
      const nom = document.createElement('span')
      nom.className = 'quiz-recap-nom'
      nom.textContent = nomCat(c)
      const val = document.createElement('span')
      val.className = 'quiz-recap-val'
      val.textContent = `${bonnes}/${gs.length}`
      const jauge = document.createElement('span')
      jauge.className = 'quiz-recap-jauge'
      const plein = document.createElement('span')
      plein.style.transform = `scaleX(${gs.length ? bonnes / gs.length : 0})`
      jauge.appendChild(plein)
      li.append(nom, val, jauge)
      els.recapListe.appendChild(li)
    })
    els.recap.hidden = cats.length === 0
  }

  /* Espace joueur : le SERVEUR corrige les réponses (data/quiz.json) et
     crédite l'XP ; le navigateur n'annonce jamais de points. */
  const xpEl = $('quiz-xp')
  // dernier message XP (clés i18n) : relu au changement de langue
  let xpDernier = null
  const xpT = (cle, v) => String(t(`xp.${cle}`) || '').replace(/\{(\w+)\}/g, (_, k) => String(v && v[k] != null ? v[k] : ''))
  function direXp(texte, lien) {
    if (!xpEl) return
    xpEl.textContent = texte
    if (lien) {
      const a = document.createElement('a')
      a.href = lien.href
      a.textContent = lien.texte
      xpEl.append(' ', a)
    }
    xpEl.hidden = !texte
  }
  /* cle = clé de pages.quiz.xp (ou null + brut = message serveur) */
  function direXpCle(cle, v, lien, brut) {
    xpDernier = { cle, v, lien, brut }
    rendreXp()
  }
  function rendreXp() {
    if (!xpDernier) return
    const { cle, v, lien, brut } = xpDernier
    direXp(cle ? xpT(cle, v) : typo(brut || ''), lien && { href: lien.href, texte: xpT(lien.cle) })
  }
  function crediter() {
    if (!xpEl) return
    xpDernier = null
    direXp('')
    if (!indice()) { direXpCle('invite', null, { href: './connexion.html?retour=quiz', cle: 'creer' }); return }
    if (reponses.length !== QUESTIONS.length || !reponses.some((x) => x !== null)) return
    api({ action: 'quiz', reponses }).then(({ status, data }) => {
      if (data && 'connecte' in data) suivreEtat(data)
      if (status === 200 && data.quiz) {
        const q = data.quiz, j = data.joueur
        direXpCle(q.gagne ? 'gagne' : 'rien', { n: q.gagne, total: j.xp, niveau: j.niveau.nom }, { href: './espace.html', cle: 'voir' })
      } else if (status === 401) {
        direXpCle('expiree', null, { href: './connexion.html?retour=quiz', cle: 'seConnecter' })
      } else if (data && data.error) {
        direXpCle(null, null, null, data.error)
      }
    }).catch(() => direXpCle('horsLigne'))
  }

  /* textes dépendant de la langue : bouton suivant, pastille, verdict */
  function libelles() {
    if (dernierBon !== null) els.expl.dataset.verdict = t(dernierBon ? 'exact' : 'non')
    if (!els.next.hidden) els.next.textContent = t(i === serie.length - 1 ? 'resultat' : 'suivant')
    if (els.meilleur) {
      els.meilleur.hidden = !dernierMeilleur || els.done.hidden
      if (dernierMeilleur) els.meilleur.textContent = dernierMeilleur.record ? t('record') : String(t('meilleur') || '').replace('{s}', dernierMeilleur.s).replace('{n}', dernierMeilleur.n)
    }
    els.restart.textContent = t('rejouer')
    if (verdictIdx >= 0 && !els.done.hidden) {
      els.doneTitle.textContent = t(`verdicts.${verdictIdx}.titre`) || ''
      els.doneMsg.textContent = t(`verdicts.${verdictIdx}.texte`) || ''
    } else if (!els.done.hidden) { els.doneTitle.textContent = ''; els.doneMsg.textContent = '' }
  }
  /* bascule FR | EN : la question courante est relue sans toucher à la partie */
  function retraduire() {
    if (i >= serie.length || els.root.hidden) return
    indicateurCat()
    const item = question(i)
    els.q.textContent = typo(item.q)
    els.opts.querySelectorAll('.quiz-texte').forEach((n, k) => { n.textContent = typo(item.opts[k] || '') })
    if (locked) els.expl.textContent = typo(item.expl || '')
  }
  document.addEventListener('aube:langue', () => {
    retraduire(); libelles(); rendreXp(); rendreParcours()
    if (!els.done.hidden) rendreRecap()
  })

  els.next.addEventListener('click', () => { i++; if (i < serie.length) show(); else finish(); els.q.focus?.() })
  /* (re)commencer : même parcours (Rejouer) ou un autre (sélecteur) */
  function demarrer(m) {
    i = 0; score = 0; verdictIdx = -1; dernierBon = null; dernierMeilleur = null
    if (m) mode = m
    if (enAttente) { QUESTIONS = enAttente; enAttente = null }
    preparer()
    els.done.hidden = true
    els.root.hidden = false
    if (els.meilleur) els.meilleur.hidden = true
    rendreParcours()
    show()
  }
  els.restart.addEventListener('click', () => demarrer())

  preparer()
  rendreParcours()
  show()   // premier rendu immédiat (embarqué), puis data/quiz.json s'il diffère
  charger().then((q) => {
    if (q === EMBARQUE || JSON.stringify(q) === JSON.stringify(QUESTIONS)) return
    // partie entamée (i>0 ou réponse verrouillée) : on ne touche à rien,
    // sinon index/score/réponses pointeraient vers d'autres questions
    if (i === 0 && !locked) { QUESTIONS = q; preparer(); rendreParcours(); show() } else enAttente = q
  })
})
