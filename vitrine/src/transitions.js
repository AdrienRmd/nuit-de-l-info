/* ============================================================
   TRANSITIONS glitch RVB entre sections.
   Au changement de section (via les points), un voile se matérialise
   300-400 ms : décalage cyan/magenta des trois canaux, puis fondu.
   Purement décoratif → désactivé sous prefers-reduced-motion,
   et DÉSACTIVÉ PAR DÉFAUT (CONFIG.global.glitch = false, restraint).
   ============================================================ */
import { CONFIG } from './config.js'

export function initTransitions({ surSection }) {
  const voile = document.getElementById('glitch-voile')
  // Garde : glitch désactivé (CONFIG.global.glitch !== true, charte
  // Apple « restraint ») ou voile absent → API inerte, jamais undefined.
  if (!voile || CONFIG.global.glitch !== true) return { declencher() {} }
  const duree = CONFIG.global.glitchDuree || 340
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function declencher() {
    if (reduit) return                     // respect du reduced-motion : on saute le feu d'artifice
    voile.classList.add('actif')
    voile.style.transition = 'none'
    voile.style.opacity = '1'
    // les 3 canaux « se décalent » (translations opposées, la composante RVB simulée par les voiles colorés)
    const canaux = voile.querySelectorAll('.glitch-canal')
    canaux.forEach((c, i) => {
      c.animate(
        [
          { transform: 'translateX(0) skewX(0deg)' },
          { transform: `translateX(${(i - 1) * 26}px) skewX(${(i - 1) * 4}deg)`, offset: 0.35 },
          { transform: `translateX(${(1 - i) * 12}px) skewX(0deg)`, offset: 0.7 },
          { transform: 'translateX(0) skewX(0deg)' }
        ],
        { duration: duree, easing: 'steps(7)' }   // steps() = saccadé, très « glitch »
      )
    })
    // fondu de sortie du voile complet
    setTimeout(() => {
      voile.style.transition = `opacity ${Math.round(duree * 0.5)}ms ease`
      voile.style.opacity = '0'
      setTimeout(() => voile.classList.remove('actif'), duree)
    }, duree * 0.6)
  }

  // API : une section appelle transitionVers() quand elle veut changer d'écran
  return { declencher }
}
