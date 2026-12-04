/* ============================================================
   L'ASSOCIATION (asso.html) — page de lecture : tout le texte est
   rendu au build (CONFIG.pages.asso, bascule FR | EN par data-t).
   Barre, langue, révélations, audience viennent de commun.js.
   IDs réservés : #asso-*.

   Animations d'accompagnement (décoratives, aria-hidden, retenue) :
   • titres : les mots montent un à un (ressort critique CSS) ;
   • paragraphes : balayage de lecture (masque qui descend) ;
   • [data-anim] : pictos et tracés qui se dessinent à l'entrée
     dans la vue (IntersectionObserver, une seule fois) ;
   • l'écran de code de l'outil : le curseur ne clignote que visible ;
   • le compilateur (bloc « qui ») : trois lignes se tapent (rAF), le
     build compile, la constellation s'allume — horloge en pause hors
     de l'écran, reprise exacte au retour (rien n'est rejoué ni sauté).
   Le découpage en mots garde le textContent identique (espaces en
   nœuds texte) : la bascule FR | EN le remplace, on redécoupe alors.
   prefers-reduced-motion → rien n'est masqué ni découpé : état final.
   ============================================================ */
import { demarrerPage, reduit } from '../commun.js'

const TITRES = '.tete-titre, .bloc-titre, .asso-outil-titre'
const LECTURES = '.tete-chapo, .bloc-texte, .asso-outil-texte'

/* mots en <span class="mot"> ; espaces (U+0020) gardés en texte,
   espaces insécables (typo) laissés DANS les mots : mêmes césures */
function decouper(el) {
  if (el.querySelector('.mot')) return
  const parts = el.textContent.split(/( +)/)
  const frag = document.createDocumentFragment()
  let i = 0
  for (const part of parts) {
    if (!part) continue
    if (/^ +$/.test(part)) { frag.append(part); continue }
    const s = document.createElement('span')
    s.className = 'mot'
    s.style.setProperty('--i', String(Math.min(i++, 14)))
    s.textContent = part
    frag.append(s)
  }
  el.replaceChildren(frag)
  el.classList.add('decoupe')
}

function initAnimations() {
  if (reduit || !('IntersectionObserver' in window)) return
  const racine = document.documentElement
  const titres = [...document.querySelectorAll(TITRES)]
  titres.forEach(decouper)
  document.querySelectorAll(LECTURES).forEach((n) => n.classList.add('lecture'))
  racine.classList.add('asso-anim')

  const cibles = [...titres, ...document.querySelectorAll(`${LECTURES}, [data-anim]`)]
  const io = new IntersectionObserver((entrees) => {
    for (const en of entrees) {
      if (!en.isIntersecting) continue
      io.unobserve(en.target)
      en.target.classList.add('vu')
    }
  }, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' })
  // un frame : l'état initial est peint avant la transition (en-tête déjà visible)
  requestAnimationFrame(() => requestAnimationFrame(() => cibles.forEach((c) => io.observe(c))))

  // boucle (curseur) : en pause hors de l'écran
  const ecran = document.querySelector('.asso-ecran')
  if (ecran) new IntersectionObserver(([en]) => ecran.classList.toggle('en-vue', en.isIntersecting)).observe(ecran)

  // la bascule FR | EN (ou le contenu à chaud) remplace le texte : on redécoupe
  const redecouper = () => titres.forEach(decouper)
  document.addEventListener('aube:langue', redecouper)
  document.addEventListener('aube:contenu', redecouper)
}

/* Compilateur : une file d'étapes (délai → action) jouée sur une
   horloge rAF qui n'avance QUE si le bloc est à l'écran. Frappe à
   cadence humaine (≈ 46 ms ± 18 ms par caractère, pause aux fins de
   ligne), puis les classes compile → fini → allume passent la main aux
   transitions CSS (ressort critique), interruptibles par nature. */
function initCompilateur() {
  const boite = document.querySelector('.asso-compil')
  if (!boite) return
  const code = boite.querySelector('.asso-compil-code')
  const lignes = [...boite.querySelectorAll('.cl')]
  const tapees = lignes.filter((l) => !l.classList.contains('cl--ok'))
  const sortie = lignes.find((l) => l.classList.contains('cl--ok'))
  const curseur = (x, y) => { code.style.setProperty('--cx', String(x)); code.style.setProperty('--cy', String(y)) }

  // file : [délai en ms, action]
  const file = [[520, () => {}]]
  tapees.forEach((l, y) => {
    const n = [...l.textContent].length
    file.push([y ? 300 : 0, () => curseur(0, y)])
    for (let c = 1; c <= n; c++) {
      const car = l.textContent[c - 1]
      const d = 46 + Math.round((Math.random() - 0.5) * 36) + (car === '(' || car === '.' ? 40 : 0)
      file.push([d, () => { l.style.setProperty('--c', String(c)); curseur(c, y) }])
    }
  })
  file.push([520, () => boite.classList.add('compile')])
  file.push([620, () => {
    if (sortie) sortie.style.setProperty('--c', String([...sortie.textContent].length + 1))
    boite.classList.remove('compile')
    boite.classList.add('fini')
    curseur(sortie ? [...sortie.textContent].length + 1 : 0, lignes.length - 1)
  }])
  file.push([260, () => boite.classList.add('allume')])

  let enVue = false, lance = false, i = 0, attente = 0, avant = 0, raf = 0
  const pas = (t) => {
    raf = 0
    if (!enVue) return
    attente -= Math.min(t - avant, 64)   // onglet en veille : pas de rattrapage brutal
    avant = t
    while (i < file.length && attente <= 0) {
      file[i][1]()
      i++
      if (i < file.length) attente += file[i][0]
    }
    if (i < file.length) raf = requestAnimationFrame(pas)
  }
  const reprendre = () => { if (!raf && i < file.length) { avant = performance.now(); raf = requestAnimationFrame(pas) } }

  new IntersectionObserver(([en]) => {
    enVue = en.isIntersecting
    boite.classList.toggle('en-vue', enVue)
    if (enVue && !lance) { lance = true; boite.classList.add('vu'); attente = file[0][0] }
    if (enVue) reprendre()
  }, { threshold: 0.35 }).observe(boite)
}

/* Coordonnées : repli sur contactAttente si le courriel manque au runtime
   (contenu à chaud vide, champ retiré) — jamais de lien mailto: vide. */
function verifierContact() {
  const lien = document.querySelector('#asso-email a')
  const adresse = lien ? lien.textContent.trim() : ''
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse)
  document.querySelectorAll('#asso-coordonnees a[href^="mailto:"]').forEach((a) => { if (ok) a.href = 'mailto:' + adresse })
  for (const id of ['asso-email', 'asso-ecrire']) {
    const n = document.getElementById(id)
    if (n) n.hidden = !ok
  }
  const attente = document.getElementById('asso-attente')
  if (attente) attente.hidden = ok
}

demarrerPage(() => {
  verifierContact()
  document.addEventListener('aube:contenu', verifierContact)
  initAnimations()
  if (document.documentElement.classList.contains('asso-anim')) initCompilateur()
})
