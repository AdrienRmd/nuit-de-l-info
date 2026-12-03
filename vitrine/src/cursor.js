/* ============================================================
   CURSEUR personnalisé — discret, réactif aux cliquables.
   Activé UNIQUEMENT : pointeur fin + pas de reduced-motion.
   ============================================================ */
import { CONFIG } from './config.js'

export function initCurseur() {
  if (!CONFIG.global.curseurPersonnalise) return
  if (!window.matchMedia('(pointer: fine)').matches) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const el = document.getElementById('curseur')
  if (!el) return
  document.documentElement.classList.add('curseur-actif')

  const point = el.querySelector('.curseur-point')
  const anneau = el.querySelector('.curseur-anneau')
  let x = innerWidth / 2, y = innerHeight / 2      // position anneau (lissée)
  let cibleX = x, cibleY = y                       // position pointeur (instantanée)

  // l'anneau traîne avec un léger retard élastique (donne la « vie ») ;
  // la boucle rAF s'arrête à convergence et repart au prochain pointermove
  let raf = 0
  function boucle() {
    x += (cibleX - x) * 0.18
    y += (cibleY - y) * 0.18
    if (Math.abs(cibleX - x) < 0.1 && Math.abs(cibleY - y) < 0.1) { x = cibleX; y = cibleY; raf = 0 }
    else raf = requestAnimationFrame(boucle)
    anneau.style.left = x + 'px'
    anneau.style.top = y + 'px'
  }
  const relancer = () => { if (!raf) raf = requestAnimationFrame(boucle) }

  // 1:1 : le point suit exactement le pointeur (réponse immédiate, skill §1)
  window.addEventListener('pointermove', (e) => {
    cibleX = e.clientX; cibleY = e.clientY
    point.style.left = cibleX + 'px'
    point.style.top = cibleY + 'px'
    relancer()
  }, { passive: true })
  relancer()

  // grossit sur les cliquables (délégation : marche pour tout le DOM, y compris construit plus tard)
  document.addEventListener('pointerover', (e) => {
    if (e.target.closest('a, button, [role="button"], .curseur-cible')) el.classList.add('sur-lien')
  })
  document.addEventListener('pointerout', (e) => {
    if (e.target.closest('a, button, [role="button"], .curseur-cible')) el.classList.remove('sur-lien')
  })
  // disparait quand le pointeur sort de la fenêtre
  document.addEventListener('pointerleave', () => { el.style.opacity = '0' })
  document.addEventListener('pointerenter', () => { el.style.opacity = '1' })
}
