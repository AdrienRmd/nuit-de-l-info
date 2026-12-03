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

/* Données embarquées = REPLI (réseau coupé, data/quiz.json invalide). */
const EMBARQUE = [
    {
      q: "Chaque année, le sujet national de la Nuit de l'Info est porté par…",
      opts: [
        "Une grande entreprise technologique",
        "Une structure associative ou une fondation à but non lucratif",
        "Le ministère de l'Enseignement supérieur"
      ],
      a: 1,
      expl: "Depuis 2007, le sujet est une vraie problématique d'association ou de fondation : océans (Race For Water 2024), climat (2023), sauvetages en mer (2021), précarité étudiante (2019)…"
    },
    {
      q: "Le plus grand danger pour la sécurité de vos comptes, c'est…",
      opts: [
        "Le piratage de votre box internet",
        "La réutilisation du même mot de passe partout",
        "Les réseaux sociaux"
      ],
      a: 1,
      expl: "Quand une base est divulguée, les attaquants testent vos identifiants partout : c'est le « credential stuffing ». Un mot de passe unique par service (gestionnaire de mots de passe) protège efficacement."
    },
    {
      q: "Que signifie le cadenas dans la barre d'adresse d'un navigateur ?",
      opts: [
        "Le site est sûr et ne peut pas être malveillant",
        "La connexion avec le site est chiffrée",
        "Le site a été validé par l'État"
      ],
      a: 1,
      expl: "HTTPS garantit le chiffrement entre vous et le serveur — pas l'honnêteté du serveur ! Un site de phishing peut parfaitement avoir un cadenas."
    },
    {
      q: "Une « arnaque au faux support technique » commence généralement par…",
      opts: [
        "Un appel ou un pop-up annonçant un virus à corriger d'urgence",
        "Un e-mail de votre banque avec votre vrai solde",
        "Un SMS du 118 712"
      ],
      a: 0,
      expl: "La pression d'urgence (« votre PC est infecté, appelez vite ») est la signature des arnaques : aucun support sérieux ne vous contacte ainsi. Raccrochez, fermez, vérifiez par vous-même."
    },
    {
      q: "Le principe « privacy by design » (RGPD) veut dire…",
      opts: [
        "Ajouter une politique de confidentialité à la fin du projet",
        "Penser la protection des données dès la conception de l'application",
        "Crypter tous les disques durs"
      ],
      a: 1,
      expl: "La protection des données se conçoit dès la première maquette : minimisation, sécurité par défaut…"
    }
  ]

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
  let i = 0, score = 0, locked = false
  let enAttente = null   // questions serveur arrivées en cours de partie : appliquées au « Recommencer »
  let reponses = []   // indices choisis : envoyés au serveur (qui corrige) si un joueur est connecté
  const $ = (id) => document.getElementById(id)
  const els = {
    bar: $('q-bar'), q: $('q-question'), opts: $('q-options'), expl: $('q-expl'), next: $('q-next'),
    root: $('quiz-root'), done: $('quiz-done'), doneMsg: $('quiz-done-msg'), doneTitle: $('quiz-done-title'),
    score: $('quiz-score'), restart: $('q-restart'), compteur: $('q-compteur')
  }
  const barre = els.bar.parentElement
  const pad = (n) => String(n).padStart(2, '0')

  function progression(n) {
    const pct = Math.round((n / QUESTIONS.length) * 100)
    els.bar.style.transform = `scaleX(${n / QUESTIONS.length})`
    barre.setAttribute('aria-valuenow', String(pct))
  }

  function show() {
    const item = QUESTIONS[i]
    locked = false
    els.q.textContent = typo(item.q)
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
    if (els.compteur) els.compteur.textContent = `${pad(i + 1)} / ${pad(QUESTIONS.length)}`
    progression(i)
    // nouvelle question : courte entrée (mouvement réduit → rien)
    if (!reduit) { els.root.classList.remove('entre'); void els.root.offsetWidth; els.root.classList.add('entre') }
  }

  function answer(idx, btn) {
    if (locked) return
    locked = true
    const item = QUESTIONS[i]
    const bon = idx === item.a
    reponses[i] = idx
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
    progression(QUESTIONS.length)
    const n = QUESTIONS.length
    const ratio = score / n
    els.score.innerHTML = ''
    const fort = document.createElement('span'); fort.textContent = String(score)
    const sur = document.createElement('span'); sur.className = 'quiz-score-sur'; sur.textContent = `/${n}`
    els.score.append(fort, sur)
    verdictIdx = (P.verdicts || []).findIndex((x) => ratio >= x.min)
    libelles()
    if (els.compteur) els.compteur.textContent = `${pad(n)} / ${pad(n)}`
    if (!reduit) { els.done.classList.remove('entre'); void els.done.offsetWidth; els.done.classList.add('entre') }
    crediter()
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
    if (reponses.length !== QUESTIONS.length) return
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
    if (!els.next.hidden) els.next.textContent = t(i === QUESTIONS.length - 1 ? 'resultat' : 'suivant')
    els.restart.textContent = t('rejouer')
    if (verdictIdx >= 0 && !els.done.hidden) {
      els.doneTitle.textContent = t(`verdicts.${verdictIdx}.titre`) || ''
      els.doneMsg.textContent = t(`verdicts.${verdictIdx}.texte`) || ''
    } else if (!els.done.hidden) { els.doneTitle.textContent = ''; els.doneMsg.textContent = '' }
  }
  document.addEventListener('aube:langue', () => { libelles(); rendreXp() })

  els.next.addEventListener('click', () => { i++; if (i < QUESTIONS.length) show(); else finish(); els.q.focus?.() })
  els.restart.addEventListener('click', () => {
    i = 0; score = 0; reponses = []; verdictIdx = -1; dernierBon = null
    if (enAttente) { QUESTIONS = enAttente; enAttente = null }
    els.done.hidden = true
    els.root.hidden = false
    show()
  })

  show()   // premier rendu immédiat (embarqué), puis data/quiz.json s'il diffère
  charger().then((q) => {
    if (q === EMBARQUE || JSON.stringify(q) === JSON.stringify(QUESTIONS)) return
    // partie entamée (i>0 ou réponse verrouillée) : on ne touche à rien,
    // sinon index/score/réponses pointeraient vers d'autres questions
    if (i === 0 && !locked) { QUESTIONS = q; show() } else enAttente = q
  })
})
