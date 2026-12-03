/* ============================================================
   TYPO — micro-typographie française, appliquée à TOUT texte
   venu de la config ou des données (build et runtime).
   • espace fine insécable (U+202F) avant ? ! ;
   • espace insécable (U+00A0) avant : et à l'intérieur des « »
   • apostrophe typographique ’ entre deux lettres
   On écrit la config avec des espaces normales ; « nature? »
   (donnée brute sans espace) reçoit aussi son espace fine.
   • aucun emoji n'arrive à l'écran, même s'il est dans un JSON
     (ex. data/quiz.json « le cadenas 🔒 ») : retiré ici.
   ============================================================ */
const FINE = '\u202F'
const INSEC = '\u00A0'

/* page affichée en anglais (lib/langue.js pose <html lang>) : pas d'espaces
   françaises avant ? ! ; : ni dans les guillemets — emoji et apostrophe seulement */
const enAnglais = () => typeof document !== 'undefined' && document.documentElement.lang === 'en'

export function typo(s) {
  if (typeof s !== 'string') return s
  s = s
    .replace(/\p{Extended_Pictographic}\uFE0F? ?/gu, '')
    .replace(/(\p{L})'(?=\p{L})/gu, '$1’')            // apostrophe typographique
  if (enAnglais()) return s
  return s
    .replace(/[ \u00A0]+([?!;])/g, FINE + '$1')
    .replace(/([\p{L}\p{N}»)])([?!])(?=\s|$|[»)])/gu, '$1' + FINE + '$2')
    .replace(/ +:(?=\s|$)/g, INSEC + ':')
    .replace(/« +/g, '«' + INSEC)
    .replace(/ +»/g, INSEC + '»')
}

/* texte source tronqué (ex. fiche vélo « sorties sur tous le ») :
   points de suspension à l'AFFICHAGE si la fin n'est pas ponctuée.
   Les données restent intactes. */
export function suspendu(s) {
  if (typeof s !== 'string') return s
  const t = s.replace(/\s+$/, '')
  return /[.!?…»)\]:;]$/.test(t) || !t ? t : t + '…'
}

/* échappement HTML (rendu au build ; au runtime on passe par textContent) */
export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}

/* lecture d'un chemin « pages.jeu.titre » dans un objet */
export function lire(obj, chemin) {
  return chemin.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj)
}
