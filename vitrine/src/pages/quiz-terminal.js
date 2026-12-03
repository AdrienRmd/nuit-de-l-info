/* ============================================================
   QUIZ — compteur « depuis le terminal » (défi curl-moi ça).
   Les réponses envoyées par  curl -d reponse=b …/quiz/2  sont comptées
   par cli.php dans data/terminal.json (totaux publics, aucun identifiant) :
   la page web affiche le même état que le terminal.
   ============================================================ */
import { langueCourante } from '../lib/langue.js'

const T = {
  fr: {
    titre: 'Depuis un terminal',
    vide: 'Personne n’a encore répondu au quiz avec curl. Soyez le premier :',
    total: (n, b) => `${n} réponse${n > 1 ? 's' : ''} envoyée${n > 1 ? 's' : ''} avec curl, ${b} juste${b > 1 ? 's' : ''} (${n ? Math.round((100 * b) / n) : 0} %).`,
    derniere: (d) => `Dernière : question ${d.q}, réponse ${d.rep} — ${d.ok ? 'juste' : 'fausse'}.`,
    essai: 'Essayez :',
  },
  en: {
    titre: 'From a terminal',
    vide: 'Nobody has answered the quiz with curl yet. Be the first:',
    total: (n, b) => `${n} answer${n > 1 ? 's' : ''} sent with curl, ${b} correct (${n ? Math.round((100 * b) / n) : 0}%).`,
    derniere: (d) => `Latest: question ${d.q}, answer ${d.rep} — ${d.ok ? 'correct' : 'wrong'}.`,
    essai: 'Try it:',
  },
}

function monter() {
  const section = document.querySelector('section.quiz')
  if (!section) return
  const bloc = document.createElement('aside')
  bloc.className = 'quiz-terminal'
  bloc.setAttribute('aria-live', 'polite')
  section.append(bloc)
  const url = new URL('quiz/1', location.href.replace(/[^/]*$/, '')).href
  let etat = null

  const rendre = () => {
    const t = T[langueCourante()] || T.fr
    bloc.replaceChildren()
    const h = document.createElement('h2'); h.className = 'quiz-terminal-titre'; h.textContent = t.titre
    const p = document.createElement('p')
    const n = etat ? Number(etat.total) || 0 : 0
    p.textContent = n ? t.total(n, Number(etat.bonnes) || 0) : t.vide
    bloc.append(h, p)
    const d = etat && Array.isArray(etat.dernieres) && etat.dernieres[0]
    if (n && d) { const q = document.createElement('p'); q.textContent = t.derniere(d); bloc.append(q) }
    const c = document.createElement('code'); c.className = 'quiz-terminal-cmd'; c.textContent = `curl -s -d reponse=b ${url}`
    const e = document.createElement('p'); e.append(n ? t.essai + ' ' : '', c)
    bloc.append(e)
  }
  const charger = () => fetch('data/terminal.json', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) etat = d }).catch(() => {}).finally(rendre)

  rendre()
  charger()
  setInterval(() => { if (!document.hidden) charger() }, 15000)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) charger() })
  document.addEventListener('aube:langue', rendre)
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', monter)
else monter()
