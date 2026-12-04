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
   • l'écran de code de l'outil : le curseur ne clignote que visible.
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

demarrerPage(initAnimations)
