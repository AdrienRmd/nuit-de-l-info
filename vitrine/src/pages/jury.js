/* ============================================================
   JURY — boutons « Copier » des commandes de vérification.
   Presse-papiers natif (contexte sécurisé) ; repli : sélection
   du texte de la commande pour un Ctrl+C manuel. Zéro dépendance.
   ============================================================ */
import { demarrerPage } from '../commun.js'
import { CONFIG } from '../config.js'
import { typo } from '../lib/typo.js'

function selectionner(n) {
  const r = document.createRange()
  r.selectNodeContents(n)
  const s = getSelection()
  s.removeAllRanges()
  s.addRange(r)
}

async function copier(texte) {
  if (!navigator.clipboard || !window.isSecureContext) return false
  try { await navigator.clipboard.writeText(texte); return true } catch { return false }
}

demarrerPage(() => {
  const j = CONFIG.pages.jury
  const statut = document.querySelector('[data-copie-statut]')
  document.querySelectorAll('[data-copier]').forEach((b) => {
    const code = b.parentElement.querySelector('code')
    if (!code) return
    let minuteur = 0
    b.addEventListener('click', async () => {
      const ok = await copier(code.textContent)
      if (!ok) selectionner(code)
      const msg = typo(ok ? j.copie : j.copieKo)
      b.textContent = msg
      b.classList.toggle('est-copie', ok)
      if (statut) statut.textContent = msg
      clearTimeout(minuteur)
      minuteur = setTimeout(() => {
        b.textContent = typo(j.copier)
        b.classList.remove('est-copie')
        if (statut) statut.textContent = ''
      }, 1800)
    })
  })
})
