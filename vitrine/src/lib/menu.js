/* ============================================================
   MENU MOBILE (≤ 900 px, même seuil que site.css) — bouton en haut
   à droite de la barre, panneau qui descend de sous la barre.
   • Le panneau EST la nav existante (nav.barre-nav, mêmes liens,
     même aria-current, même badge « connecté ») : seul son habit
     change sur mobile. Desktop : rien ne change, ce module se tait.
   • Interruptible : l'état est porté par une classe (.menu-ouvert)
     et des transitions CSS à ressort → un nouvel appui repart de la
     position courante. Le panneau se tire vers le haut au doigt
     (suivi 1:1, élastique vers le bas), lâché avec élan : position
     projetée = position + vitesse × 200 ms → ferme ou revient.
   • Fermeture : bouton, toucher hors panneau (voile), Échap, focus
     qui sort, retour en desktop.
   • Mouvement réduit : site.css coupe les transitions (apparition
     directe) ; le glisser reste possible, sans élan animé.
   Zéro dépendance.
   ============================================================ */
import { texte } from './langue.js'

export function initMenu() {
  const barre = document.getElementById('barre')
  const btn = barre && barre.querySelector('.barre-menu')
  const nav = barre && barre.querySelector('.barre-nav')
  const voile = barre && barre.querySelector('.menu-voile')
  if (!btn || !nav || !voile) return
  const mobile = window.matchMedia('(max-width: 900px)')
  let ouvert = false

  const etiqueter = () => {
    const cle = ouvert ? 'site.menu.fermer' : 'site.menu.ouvrir'
    btn.dataset.tAria = cle              // lib/langue.js ré-applique à la bascule FR | EN
    btn.setAttribute('aria-label', texte(cle))
  }
  const rendreInerte = () => { nav.inert = mobile.matches && !ouvert }

  function poser(o, { focusLien = false, focusBouton = false } = {}) {
    ouvert = o
    libererGeste()
    barre.classList.toggle('menu-ouvert', o)
    btn.setAttribute('aria-expanded', String(o))
    etiqueter()
    rendreInerte()
    if (o && focusLien) (nav.querySelector('[aria-current="page"]') || nav.querySelector('a'))?.focus()
    if (!o && focusBouton) btn.focus()
  }

  // e.detail === 0 : activé au clavier → le focus entre dans le panneau
  btn.addEventListener('click', (e) => poser(!ouvert, { focusLien: e.detail === 0 }))
  voile.addEventListener('click', () => poser(false))
  // le voile ne fait pas défiler la page dessous
  voile.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ouvert) { e.preventDefault(); poser(false, { focusBouton: true }) }
  })
  // focus qui quitte bouton + panneau (Tab) → on referme sans voler le focus
  barre.addEventListener('focusout', (e) => {
    if (!ouvert || !mobile.matches) return
    const vers = e.relatedTarget
    if (vers && !nav.contains(vers) && vers !== btn) poser(false)
  })
  // un lien choisi : le panneau se range pendant que la page part
  nav.addEventListener('click', (e) => {
    if (performance.now() < suppr) { e.preventDefault(); e.stopPropagation(); return }
    if (ouvert && e.target.closest('a')) poser(false)
  }, true)
  mobile.addEventListener('change', () => { if (!mobile.matches && ouvert) poser(false); rendreInerte() })
  document.addEventListener('aube:langue', etiqueter)

  /* ---------- geste : tirer le panneau vers le haut ---------- */
  let geste = null      // { id, y0, dy, h, echantillons, actif }
  let suppr = 0         // jusqu'à cet instant, un clic = fin d'un glisser → ignoré
  function libererGeste() {
    geste = null
    nav.style.transform = ''
    nav.style.transition = ''
    voile.style.opacity = ''
    voile.style.transition = ''
  }
  nav.addEventListener('pointerdown', (e) => {
    if (!ouvert || !mobile.matches || (e.pointerType === 'mouse' && e.button !== 0)) return
    geste = { id: e.pointerId, y0: e.clientY, dy: 0, h: nav.offsetHeight + nav.offsetTop, echantillons: [[e.timeStamp, e.clientY]], actif: false }
  })
  nav.addEventListener('pointermove', (e) => {
    if (!geste || e.pointerId !== geste.id) return
    const dy = e.clientY - geste.y0
    if (!geste.actif) {
      if (Math.abs(dy) < 8) return           // en dessous : c'est un toucher, pas un glisser
      geste.actif = true
      try { nav.setPointerCapture(e.pointerId) } catch { /* pointeur déjà relâché */ }
      nav.style.transition = 'none'
      voile.style.transition = 'none'
      document.querySelectorAll('.est-presse').forEach((n) => n.classList.remove('est-presse'))
    }
    // vers le haut 1:1 ; vers le bas, élastique (résistance croissante)
    geste.dy = dy < 0 ? dy : 28 * (1 - 1 / (1 + dy / 90))
    nav.style.transform = `translateY(${geste.dy}px)`
    voile.style.opacity = String(Math.max(0, 1 + geste.dy / geste.h))
    geste.echantillons.push([e.timeStamp, e.clientY])
    if (geste.echantillons.length > 6) geste.echantillons.shift()
  })
  const relacher = (e) => {
    if (!geste || e.pointerId !== geste.id) return
    const g = geste
    if (!g.actif) { geste = null; return }
    suppr = performance.now() + 400         // le clic éventuel arrive juste après pointerup
    const [t0, y0] = g.echantillons[0]
    const [t1, y1] = g.echantillons[g.echantillons.length - 1]
    const vitesse = t1 > t0 ? (y1 - y0) / (t1 - t0) : 0        // px/ms, négatif = vers le haut
    const projete = g.dy + vitesse * 200
    // on rend la main au CSS : la transition repart de la position courante
    nav.style.transition = ''
    voile.style.transition = ''
    requestAnimationFrame(() => {
      if (projete < -g.h * 0.3) poser(false)
      else libererGeste()
    })
  }
  nav.addEventListener('pointerup', relacher)
  nav.addEventListener('pointercancel', relacher)

  etiqueter()
  rendreInerte()
}
