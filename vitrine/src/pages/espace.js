/* ============================================================
   ESPACE — tableau de bord du joueur connecté.
   Tout vient de GET api/joueur.php (XP, niveau, stats calculés par
   le serveur) ; ce module ne fait qu'afficher.
   • Barre d'XP : scaleX animé par ressort CSS (transform seul,
     compositeur) ; compteur d'XP en rAF ; mouvement réduit →
     valeurs finales posées d'un coup.
   • Non connecté : message, puis redirection douce vers la connexion.
   ============================================================ */
import { demarrerPage, reduit, observerRevelations } from '../commun.js'
import { typo } from '../lib/typo.js'
import { api, etat, suivreEtat, deconnecter } from '../lib/joueur.js'
import { texte, texteObjet, langueCourante } from '../lib/langue.js'

const fmtTemps = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
// formats dans la langue courante (FR | EN)
const loc = () => (langueCourante() === 'en' ? 'en-GB' : 'fr-FR')
const fmtNombre = (n) => new Intl.NumberFormat(loc()).format(n)
const fmtDate = (t) => new Intl.DateTimeFormat(loc(), { day: 'numeric', month: 'long' }).format(new Date(t * 1000))
// 1er, 2e… / 1st, 2nd, 3rd, 4th…
function ordinal(n) {
  if (langueCourante() !== 'en') return n === 1 ? '1er' : `${n}e`
  const d = n % 100
  return n + (d >= 11 && d <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th')
}
function fmtIlya(t) {
  const d = Math.round(t - Date.now() / 1000)
  const rtf = new Intl.RelativeTimeFormat(langueCourante(), { numeric: 'auto' })
  if (d > -60) return texte('pages.espace.instant')
  if (d > -3600) return rtf.format(Math.round(d / 60), 'minute')
  if (d > -86400) return rtf.format(Math.round(d / 3600), 'hour')
  return rtf.format(Math.round(d / 86400), 'day')
}

demarrerPage(() => {
  // textes dans la langue courante ; relus (et la page re-rendue) à chaque bascule FR | EN
  let P = texteObjet('pages.espace')
  let derniereDonnee = null
  let dernierStatut = null   // clé de pages.espace du message de statut affiché
  const $ = (id) => document.getElementById(id)
  const main = $('es')
  const statut = $('es-statut')

  function dire(msg) { statut.textContent = typo(msg); statut.hidden = !msg }
  function direCle(cle) { dernierStatut = cle; dire(cle ? P[cle] : '') }

  /* compteur d'XP : part de la valeur affichée (interruptible), décélère */
  let rafXp = 0
  function compterXp(el, cible) {
    cancelAnimationFrame(rafXp)
    const depart = Number(el.dataset.v || 0)
    if (reduit || depart === cible) { el.dataset.v = cible; el.textContent = fmtNombre(cible); return }
    const t0 = performance.now(), duree = 900
    const pas = (t) => {
      const k = Math.min(1, (t - t0) / duree)
      const v = Math.round(depart + (cible - depart) * (1 - Math.pow(1 - k, 3)))
      el.dataset.v = v
      el.textContent = fmtNombre(v)
      if (k < 1) rafXp = requestAnimationFrame(pas)
    }
    rafXp = requestAnimationFrame(pas)
  }

  function rendre(data) {
    derniereDonnee = data
    const j = data.joueur
    const n = j.niveau
    const niveaux = data.niveaux || []
    document.title = typo(`${j.pseudo} · ${P.titreOnglet}`)
    $('es-titre').textContent = typo(P.bonjour.replace('{pseudo}', j.pseudo))
    $('es-initiale').textContent = [...j.pseudo][0].toUpperCase()
    $('es-pseudo').textContent = j.pseudo
    $('es-rang').textContent = n.nom
    $('es-place').textContent = String(P.profil.place).replace('{rang}', ordinal(j.classement.position)).replace('{sur}', j.classement.sur)
    $('es-depuis').textContent = fmtDate(j.cree)
    $('es-classement').textContent = `${n.nom} · ${n.n}/${niveaux.length}`

    // progression
    compterXp($('es-xp'), j.xp)
    $('es-niveau-n').textContent = `${P.xp.niveau} ${n.n}`
    $('es-niveau-nom').textContent = n.nom
    const pct = Math.round(n.progression * 100)
    const barre = $('es-barre')
    barre.setAttribute('aria-valuenow', String(pct))
    barre.setAttribute('aria-valuetext', n.suivant ? String(P.xp.vers).replace('{pct}', pct).replace('{nom}', n.suivant.nom) : P.xp.max)
    // une frame après l'affichage : la transition part de la valeur courante
    requestAnimationFrame(() => requestAnimationFrame(() => { $('es-barre-remplie').style.transform = `scaleX(${n.progression})` }))
    $('es-suivant').textContent = typo(n.suivant
      ? P.xp.encore.replace('{n}', fmtNombre(n.suivant.seuil - j.xp)).replace('{nom}', n.suivant.nom)
      : P.xp.max)

    const ol = $('es-paliers')
    ol.textContent = ''
    niveaux.forEach((x) => {
      const li = document.createElement('li')
      li.className = 'es-palier' + (x.n < n.n ? ' est-atteint' : x.n === n.n ? ' est-courant' : '')
      if (x.n === n.n) li.setAttribute('aria-current', 'step')
      const nom = document.createElement('span'); nom.className = 'es-palier-nom'; nom.textContent = x.nom
      const s = document.createElement('span'); s.className = 'es-palier-seuil'; s.textContent = `${fmtNombre(x.seuil)} XP`
      li.append(nom, s)
      ol.appendChild(li)
    })

    // chiffres
    const st = j.stats
    const aucun = P.stats.aucun
    $('es-s-parties').textContent = fmtNombre(st.parties + st.quiz_parties)
    $('es-s-temps').textContent = st.meilleur_jeu ? fmtTemps(st.meilleur_jeu) : aucun
    $('es-s-quiz').textContent = st.quiz_total ? `${st.quiz_bonnes}/${st.quiz_total}` : aucun
    $('es-s-acquises').textContent = `${st.questions_acquises}/${st.questions_total}`

    // historique
    const h = $('es-histo')
    h.textContent = ''
    j.historique.forEach((x) => {
      const li = document.createElement('li')
      li.className = 'es-ligne'
      const type = document.createElement('span'); type.className = 'es-ligne-type'; type.dataset.type = x.type; type.textContent = (P.types && P.types[x.type]) || x.type
      const det = document.createElement('span'); det.className = 'es-ligne-detail'; det.textContent = typo(x.detail)
      const quand = document.createElement('time'); quand.className = 'es-ligne-quand'; quand.dateTime = new Date(x.t * 1000).toISOString(); quand.textContent = fmtIlya(x.t)
      const xp = document.createElement('span'); xp.className = 'es-ligne-xp' + (x.xp ? '' : ' est-nul'); xp.textContent = x.xp ? `+${fmtNombre(x.xp)} XP` : (x.type === 'compte' ? '' : '0 XP')
      li.append(type, det, quand, xp)
      h.appendChild(li)
    })
    $('es-histo-vide').hidden = j.historique.some((x) => x.type !== 'compte')

    direCle(null)
    $('es-contenu').hidden = false
    main.dataset.etat = 'pret'
    main.removeAttribute('aria-busy')
    observerRevelations($('es-contenu'))
  }

  function nonConnecte() {
    main.dataset.etat = 'anonyme'
    main.removeAttribute('aria-busy')
    $('es-contenu').hidden = true
    direCle('redirection')
    const a = document.createElement('a')
    a.href = './connexion.html?retour=espace'
    a.className = 'es-statut-lien'
    a.textContent = typo(P.versConnexion)
    statut.append(' ', a)
    setTimeout(() => location.replace('./connexion.html?retour=espace'), reduit ? 1500 : 1100)
  }

  function charger() {
    etat().then(({ status, data }) => {
      if (status !== 200 || !data.ok) { direCle('erreur'); return }
      if (!data.connecte) { nonConnecte(); return }
      rendre(data)
    }).catch(() => { direCle(navigator.onLine === false ? 'horsLigne' : 'erreur'); main.removeAttribute('aria-busy') })
  }

  /* ---------- actions ---------- */
  $('es-deconnexion').addEventListener('click', (e) => {
    const b = e.currentTarget
    b.disabled = true
    deconnecter().then(() => location.assign('./connexion.html'), () => { b.disabled = false; direCle('erreur') })
  })

  const suppr = $('es-suppr')
  const supprRetour = $('es-suppr-retour')
  suppr.addEventListener('submit', (e) => {
    e.preventDefault()
    const mdp = $('es-suppr-mdp')
    if (!mdp.value) { mdp.focus(); return }
    const b = suppr.querySelector('button')
    b.disabled = true
    api({ action: 'suppression', mdp: mdp.value }).then(({ data }) => {
      if (data.ok && data.supprime) {
        suivreEtat(data)
        supprRetour.textContent = typo(P.suppression.ok)
        supprRetour.className = 'cx-retour cx-retour--ok'
        setTimeout(() => location.assign('./index.html'), 900)
        return
      }
      supprRetour.textContent = typo(data.error || P.erreur)
      supprRetour.className = 'cx-retour cx-retour--ko'
      mdp.value = ''
      mdp.focus()
      b.disabled = false
    }).catch(() => { supprRetour.textContent = typo(P.erreur); supprRetour.className = 'cx-retour cx-retour--ko'; b.disabled = false })
  })

  /* bascule FR | EN : statut et tableau de bord relus (les noms de niveaux et
     l'historique viennent du serveur : rechargés dans la nouvelle langue) */
  document.addEventListener('aube:langue', () => {
    P = texteObjet('pages.espace')
    if (dernierStatut) { direCle(dernierStatut); if (dernierStatut === 'redirection') { const a = document.createElement('a'); a.href = './connexion.html?retour=espace'; a.className = 'es-statut-lien'; a.textContent = typo(P.versConnexion); statut.append(' ', a) } }
    if (derniereDonnee) { rendre(derniereDonnee); charger() }
  })

  charger()
  // retour arrière (bfcache) après une partie : l'XP doit être à jour
  addEventListener('pageshow', (e) => { if (e.persisted) charger() })
})
