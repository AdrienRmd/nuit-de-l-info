/* ============================================================
   JOUEUR — client de l'espace joueur (api/joueur.php).
   • api() : POST/GET JSON same-origin, sans cache, délai borné.
   • Indice local « connecté » (localStorage, pseudo SEUL, rien de
     secret : la session reste dans un cookie HttpOnly). Il évite un
     appel réseau sur chaque page pour les visiteurs anonymes, et
     affiche le pseudo dans la barre sans clignotement. Le serveur
     fait foi : l'indice est vérifié en arrière-plan.
   • Aucune XP n'est calculée ici : on affiche ce que le serveur dit.
   ============================================================ */
import { texte, paramLangue } from './langue.js'

const API = 'api/joueur.php'
const CLE = 'aube.joueur'

export function indice() {
  try { return localStorage.getItem(CLE) || '' } catch { return '' }
}
function poserIndice(pseudo) {
  try { pseudo ? localStorage.setItem(CLE, pseudo) : localStorage.removeItem(CLE) } catch { /* stockage indisponible */ }
}

/* Résout { status, data } ; rejette si le réseau manque ou si la réponse n'est pas du JSON. */
export function api(body, ms = 8000) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), ms)
  const opts = { method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store', signal: ctrl.signal }
  if (body) { opts.headers = { 'Content-Type': 'application/json' }; opts.body = JSON.stringify(body) }
  return fetch(API + paramLangue(), opts)   // ?lang=en : messages serveur en anglais
    .then((r) => r.json().then((data) => {
      if (!data || typeof data !== 'object') throw new Error('réponse invalide')
      return { status: r.status, data }
    }))
    .finally(() => clearTimeout(t))
}

/* À appeler avec toute réponse d'état du serveur : met à jour indice + barre. */
export function suivreEtat(data) {
  if (!data || typeof data !== 'object' || !('connecte' in data)) return
  const p = data.connecte && data.joueur ? data.joueur.pseudo : ''
  poserIndice(p)
  majBarre(p)
}

export function etat() {
  return api(null).then((r) => { if (r.status === 200) suivreEtat(r.data); return r })
}

/* Barre du haut : « Espace » → pseudo une fois connecté. */
function majBarre(pseudo) {
  document.querySelectorAll('[data-compte]').forEach((a) => {
    const lib = a.querySelector('.barre-compte-libelle')
    const ps = a.querySelector('[data-joueur-pseudo]')
    if (!lib || !ps) return
    ps.textContent = pseudo
    ps.hidden = !pseudo
    lib.hidden = !!pseudo
    a.classList.toggle('est-connecte', !!pseudo)
    if (pseudo) {
      const lib = String(texte('site.compteDe') || '').replace('{pseudo}', pseudo)
      a.setAttribute('aria-label', lib)
      a.setAttribute('title', lib)
    } else {
      a.removeAttribute('aria-label')
      a.removeAttribute('title')
      // connexion.html si personne n'est connecté : un clic de moins
      a.setAttribute('href', './connexion.html')
    }
    if (pseudo) a.setAttribute('href', './espace.html')
  })
}

/* Toutes les pages (commun.js) : pseudo affiché tout de suite depuis l'indice,
   puis vérifié auprès du serveur (seulement si un indice existe : les
   visiteurs anonymes ne paient aucun appel). Les pages connexion/espace
   appellent etat() elles-mêmes. */
export function initBarreJoueur() {
  const p = indice()
  majBarre(p)
  // bascule FR | EN : « Espace de … » relu dans la langue courante
  document.addEventListener('aube:langue', () => majBarre(indice()))
  const page = document.body.dataset.page
  if (p && page !== 'espace' && page !== 'connexion') etat().catch(() => { /* hors ligne : on garde l'indice */ })
}

export function deconnecter() {
  return api({ action: 'deconnexion' }).then((r) => { suivreEtat(r.data); return r })
}
