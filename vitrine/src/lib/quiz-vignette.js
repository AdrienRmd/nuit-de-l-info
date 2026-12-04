/* ============================================================
   QUIZ — vignette animée, thématique, à droite de l'énoncé.
   Décorative (aria-hidden) : aucune information n'y est portée seule
   (bonne/mauvaise réponse restent lisibles dans les options et #q-expl),
   et aucun motif ne trahit la bonne réponse.
   - thème : déduit de l'énoncé FR (données brutes, indépendant de la
     langue affichée) → repli par catégorie → motif « aube ».
   - mouvement : ressorts rAF interruptibles (réponse/amortissement à la
     Apple), toujours repartis de la valeur affichée ; tracés SVG en CSS.
   - mouvement réduit : motifs statiques (état final), fondu court.
   Zéro dépendance, zéro asset : SVG en ligne, couleurs = variables.css.
   ============================================================ */

/* ---------- ressort (Apple : amortissement + réponse, masse 1) ---------- */
const ressorts = new Set()
let rafId = 0
function boucle(t) {
  let dt = Math.min(0.032, (t - (boucle.t || t)) / 1000) || 1 / 60
  boucle.t = t
  for (const r of ressorts) {
    // sous-pas fixes : stable même pour les réponses courtes
    for (let n = 0; n < 4; n++) {
      const h = dt / 4
      const k = (2 * Math.PI / r.reponse) ** 2
      const c = 4 * Math.PI * r.amortissement / r.reponse
      r.v += (-k * (r.x - r.cible) - c * r.v) * h
      r.x += r.v * h
    }
    if (Math.abs(r.v) < 0.002 && Math.abs(r.x - r.cible) < 0.0005) { r.x = r.cible; r.v = 0; ressorts.delete(r) }
    r.maj(r.x)
    if (!ressorts.has(r) && r.fin) r.fin()
  }
  rafId = ressorts.size ? requestAnimationFrame(boucle) : 0
  if (!rafId) boucle.t = 0
}
function ressort(x, maj, amortissement = 1, reponse = 0.3) {
  const r = { x, v: 0, cible: x, amortissement, reponse, maj, fin: null }
  r.vers = (cible, fin) => {   // repart de la valeur et de la vitesse courantes
    r.cible = cible; r.fin = fin || null
    ressorts.add(r)
    if (!rafId) rafId = requestAnimationFrame(boucle)
  }
  r.impulsion = (v) => { r.v += v; r.vers(r.cible, r.fin) }   // additive : se cumule si interrompue
  r.fixer = (v) => { r.x = r.cible = v; r.v = 0; ressorts.delete(r); maj(v) }
  return r
}

/* ---------- motifs (viewBox 120) ----------
   classes courtes, préfixées « qv- » au rendu : t = tracé (pathLength 1),
   pop / fade = apparition, d1…d8 = décalage, lum = lumière (illuminée sur
   bonne réponse), c-* = couleur (variables.css), pl = rempli, fond = occultant.
   Les keyframes ne définissent QUE l'état de départ : sans animation
   (mouvement réduit), on voit directement l'état final. */
const MOTIFS = {
  // sujet national porté par… → une lampe qui s'allume
  lampe: `
    <circle class="pl c-o lum halo" cx="60" cy="50" r="31"/>
    <path class="t" d="M47 76c0-9-11-14-11-28a24 24 0 0 1 48 0c0 14-11 19-11 28z"/>
    <path class="t d2 c-m" d="M48 84h24M51 91h18M56 98h8"/>
    <path class="t c-o d3 fin" d="M54 68V57M66 68V57M54 57c2-5 4-5 6 0s4 5 6 0"/>
    <path class="lum c-o rayons" d="M60 10v7M30 21l5 5M90 21l-5 5M18 49h7M95 49h7"/>`,
  // année de la première édition → calendrier, les jours passent
  calendrier: `
    <rect class="t" x="22" y="28" width="76" height="70" rx="11"/>
    <path class="t d1 c-m" d="M22 46h76"/>
    <path class="t c-a d2" d="M42 20v15M78 20v15"/>
    <g class="pl c-m">
      <circle class="pop d2" cx="36" cy="60" r="2.6"/><circle class="pop d2" cx="48" cy="60" r="2.6"/><circle class="pop d3" cx="60" cy="60" r="2.6"/><circle class="pop d3" cx="72" cy="60" r="2.6"/><circle class="pop d4" cx="84" cy="60" r="2.6"/>
      <circle class="pop d4" cx="36" cy="72" r="2.6"/><circle class="pop d5" cx="48" cy="72" r="2.6"/><circle class="pop d5" cx="60" cy="72" r="2.6"/><circle class="pop d6" cx="84" cy="72" r="2.6"/>
      <circle class="pop d6" cx="36" cy="84" r="2.6"/><circle class="pop d7" cx="48" cy="84" r="2.6"/><circle class="pop d7" cx="60" cy="84" r="2.6"/><circle class="pop d8" cx="72" cy="84" r="2.6"/>
    </g>
    <circle class="pl c-a pop d7" cx="72" cy="72" r="3.4"/>
    <circle class="c-v pop d8 lum" cx="72" cy="72" r="8"/>`,
  // durée → horloge, l'aiguille fait le tour
  horloge: `
    <circle class="pl c-v lum halo" cx="60" cy="60" r="30"/>
    <circle class="t" cx="60" cy="60" r="38"/>
    <path class="fade d2 c-m" d="M60 27v6M60 87v6M27 60h6M87 60h6"/>
    <path class="aig-h c-a epais" d="M60 60V41"/>
    <path class="aig-m c-v" d="M60 60h25"/>
    <circle class="pl c-o pop d4" cx="60" cy="60" r="3.4"/>`,
  // web, CERN, Berners-Lee → globe qui tourne, nœuds reliés
  globe: `
    <circle class="t" cx="60" cy="60" r="36"/>
    <ellipse class="mer c-a" cx="60" cy="60" rx="18" ry="36"/>
    <ellipse class="mer mer2 c-a" cx="60" cy="60" rx="18" ry="36"/>
    <path class="t d2 c-m" d="M29 46h62M29 74h62"/>
    <path class="t d4 c-v fin" d="M24 34L96 46 66 100z"/>
    <g class="pl c-v"><circle class="pop d3" cx="24" cy="34" r="4"/><circle class="pop d4" cx="96" cy="46" r="4"/><circle class="pop d5" cx="66" cy="100" r="4"/></g>`,
  // standards du web → balises qui s'écrivent
  code: `
    <path class="t c-a epais" d="M42 38L22 58l20 20"/>
    <path class="t c-a d1 epais" d="M78 38l20 20-20 20"/>
    <path class="t c-v d2" d="M66 32L54 84"/>
    <path class="barre c-m d4" d="M28 98h30"/>
    <path class="barre c-m d5" d="M64 98h18"/>
    <path class="curseur c-o" d="M90 92v12"/>`,
  // mots de passe / comptes → cadenas, saisie masquée
  mdp: `
    <rect class="t" x="32" y="52" width="56" height="42" rx="9"/>
    <path class="t d1 anse" d="M43 52V41a17 17 0 0 1 34 0v11"/>
    <g class="pl c-a"><circle class="pop d3" cx="43" cy="73" r="3.4"/><circle class="pop d4" cx="53" cy="73" r="3.4"/><circle class="pop d5" cx="63" cy="73" r="3.4"/><circle class="pop d6" cx="73" cy="73" r="3.4"/></g>
    <path class="curseur c-o" d="M81 66v14"/>`,
  // cadenas du navigateur → la barre d'adresse se verrouille
  navigateur: `
    <rect class="t" x="14" y="26" width="92" height="68" rx="11"/>
    <path class="t d1 c-m" d="M14 42h92"/>
    <g class="pl c-m"><circle class="pop d1" cx="24" cy="34" r="2.4"/><circle class="pop d2" cx="31" cy="34" r="2.4"/><circle class="pop d2" cx="38" cy="34" r="2.4"/></g>
    <rect class="t d2 c-m" x="22" y="52" width="76" height="18" rx="9"/>
    <rect class="pl c-ok pop d4" x="30" y="60" width="10" height="7" rx="2"/>
    <path class="verrou c-ok fin" d="M32 60v-3a3 3 0 0 1 6 0v3"/>
    <path class="barre c-m d5" d="M47 61h40"/>
    <path class="barre c-m d6" d="M24 82h44"/>`,
  // code reçu sur le téléphone → bulle + chiffres masqués
  deuxfa: `
    <rect class="t" x="37" y="14" width="46" height="92" rx="11"/>
    <path class="t d1 c-m" d="M54 23h12"/>
    <path class="bulle c-a" d="M50 38h20a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H58l-6 6v-6h-2a6 6 0 0 1-6-6V44a6 6 0 0 1 6-6z"/>
    <g class="pl c-v"><circle class="pop d3" cx="44" cy="82" r="2.1"/><circle class="pop d4" cx="50.4" cy="82" r="2.1"/><circle class="pop d4" cx="56.8" cy="82" r="2.1"/><circle class="pop d5" cx="63.2" cy="82" r="2.1"/><circle class="pop d5" cx="69.6" cy="82" r="2.1"/><circle class="pop d6" cx="76" cy="82" r="2.1"/></g>`,
  // SMS « colis bloqué » → colis + notification
  colis: `
    <path class="t" d="M58 34l30 14v34L58 96 28 82V48z"/>
    <path class="t d1 c-m" d="M28 48l30 14 30-14M58 62v34"/>
    <path class="t c-o d2" d="M43 41l30 14v10"/>
    <rect class="bulle fond c-a" x="70" y="12" width="38" height="22" rx="11"/>
    <g class="pl c-a"><circle class="saut" cx="80" cy="23" r="2.6"/><circle class="saut s2" cx="89" cy="23" r="2.6"/><circle class="saut s3" cx="98" cy="23" r="2.6"/></g>`,
  // faux support technique → fenêtres surgissantes
  popup: `
    <g class="pop"><rect class="fond c-m" x="14" y="18" width="60" height="44" rx="8"/><path class="c-m" d="M14 29h60"/></g>
    <g class="pop d2"><rect class="fond c-m" x="28" y="34" width="60" height="44" rx="8"/><path class="c-m" d="M28 45h60"/></g>
    <g class="pop d4"><rect class="fond" x="42" y="50" width="64" height="50" rx="8"/><path d="M42 61h64"/>
      <path class="c-o" d="M74 68l12 22H62z"/><path class="c-o" d="M74 76v6M74 86v.5"/></g>`,
  // empreinte carbone → une empreinte qui se dépose
  empreinte: `
    <path class="t c-ok" d="M57 52c11-2 19 7 18 21-1 13-5 26-15 27-9 1-13-8-13-20 0-14 2-26 10-28z"/>
    <g class="pl c-ok"><circle class="pop d2" cx="53" cy="39" r="5.2"/><circle class="pop d3" cx="64" cy="35" r="4.2"/><circle class="pop d4" cx="73" cy="37" r="3.6"/><circle class="pop d5" cx="80" cy="43" r="3.1"/><circle class="pop d6" cx="84" cy="51" r="2.6"/></g>
    <g class="pl c-m"><circle class="monte d4" cx="30" cy="70" r="2.2"/><circle class="monte d6" cx="36" cy="54" r="1.8"/><circle class="monte d8" cx="94" cy="76" r="2"/></g>`,
  // smartphone, impact → une pousse qui grandit
  pousse: `
    <rect class="t" x="38" y="16" width="44" height="88" rx="11"/>
    <path class="t d1 c-m" d="M54 25h12"/>
    <path class="t c-ok d2" d="M60 92V62"/>
    <path class="feuille c-ok" d="M60 72c-13 0-17-8-17-17 11 0 17 6 17 17zM60 64c0-12 6-19 19-19 0 12-6 19-19 19z"/>`,
  // indice de réparabilité → clé et tournevis se croisent
  outils: `
    <g class="cle c-a epais"><path d="M70 50L32 88"/><path d="M85 47a13 13 0 1 1-12-16l-3 9 6 6 9-3"/></g>
    <g class="tournevis c-v"><path d="M28 30l12-12 14 14-12 12z"/><path class="epais" d="M48 38l34 34"/><path d="M82 72l8 8"/></g>`,
  // alléger une page → une plume se pose sur la page
  plume: `
    <path class="t c-m" d="M28 20h40l18 18v62H28zM68 20v18h18"/>
    <path class="barre c-m d2" d="M36 54h28"/>
    <path class="barre c-m d3" d="M36 64h36"/>
    <path class="barre c-m d4" d="M36 74h22"/>
    <g class="plume-g c-v"><path class="fond" d="M96 34c-20 4-36 22-40 48 24-4 40-22 40-48z"/><path d="M96 34L52 88"/></g>`,
  // reconditionné → le cycle se referme autour de l'appareil
  cycle: `
    <rect class="t" x="46" y="36" width="28" height="48" rx="7"/>
    <path class="t d1 c-m" d="M56 42h8"/>
    <g class="tour c-a"><path d="M60 22a38 38 0 0 1 36 26"/><path d="M98 38l-2 10-10-2"/><path d="M60 98a38 38 0 0 1-36-26"/><path d="M22 82l2-10 10 2"/></g>
    <path class="pop c-o d6 lum" d="M92 18v10M87 23h10"/>`,
  // fréquentation, participants → une foule qui se remplit
  foule: `
    <g class="pl c-m">
      <circle class="pop d1" cx="22" cy="44" r="4"/><circle class="pop d2" cx="38" cy="40" r="4"/><circle class="pop d3" cx="54" cy="42" r="4"/><circle class="pop d2" cx="70" cy="40" r="4"/><circle class="pop d3" cx="86" cy="42" r="4"/><circle class="pop d4" cx="100" cy="44" r="4"/>
    </g>
    <circle class="t c-a d3" cx="34" cy="62" r="8"/><path class="t c-a d4" d="M20 94a14 14 0 0 1 28 0"/>
    <circle class="t c-v d4" cx="60" cy="58" r="9"/><path class="t c-v d5" d="M44 94a16 16 0 0 1 32 0"/>
    <circle class="t c-a d5" cx="86" cy="62" r="8"/><path class="t c-a d6" d="M72 94a14 14 0 0 1 28 0"/>`,
  // défis → un panneau indicateur
  panneau: `
    <path class="t" d="M60 18v84"/>
    <path class="t d1 c-m" d="M46 102h28"/>
    <path class="fl-d c-a fond" d="M63 28h30l9 10-9 10H63z"/>
    <path class="fl-g c-v fond" d="M57 56H27l-9 10 9 10h30z"/>`,
  // lauréats, prix → trophée
  trophee: `
    <path class="t c-o" d="M42 24h36v18a18 18 0 0 1-36 0z"/>
    <path class="t c-o d1" d="M42 30H32a9 9 0 0 0 11 15M78 30h10a9 9 0 0 1-11 15"/>
    <path class="t d2" d="M60 60v12M52 72h16v16H52zM46 96h28"/>
    <path class="pl c-o pop d4" d="M60 30l2.4 5 5.4.6-4 3.7 1.1 5.3L60 42l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z"/>
    <path class="lum c-o fin" d="M24 18v8M20 22h8M96 14v8M92 18h8"/>`,
  // replis par catégorie
  sablier: `
    <path class="t" d="M36 20h48M36 100h48"/>
    <path class="t d1 c-m" d="M42 20c0 22 15 28 15 40S42 78 42 100M78 20c0 22-15 28-15 40s15 18 15 40"/>
    <path class="sable-h pl c-o" d="M51 38h18l-9 14z"/>
    <path class="filet c-o fin" d="M60 56v36"/>
    <path class="sable-b pl c-o" d="M47 98h26c-4-9-8-13-13-13s-9 4-13 13z"/>`,
  bouclier: `
    <path class="t c-a" d="M60 16l34 12v26c0 23-14 39-34 48-20-9-34-25-34-48V28z"/>
    <circle class="pl c-v pop d3" cx="60" cy="52" r="7"/>
    <path class="pl c-v pop d4" d="M56 56h8l3 18H53z"/>`,
  feuille: `
    <path class="t c-ok" d="M28 94C28 52 54 26 96 22c0 44-28 70-68 72z"/>
    <path class="t d2 c-ok" d="M28 94L80 40"/>
    <path class="t d3 c-ok fin" d="M48 74h18M60 62h16M44 78l-2-16M58 64l-2-16"/>`,
  aube: `
    <path class="lum c-o rayons" d="M60 34v8M36 46l5 5M84 46l-5 5"/>
    <path class="soleil c-o epais" d="M40 80a20 20 0 0 1 40 0"/>
    <path class="t c-m" d="M16 80h88"/>
    <path class="t d3 c-m fin" d="M30 92h60"/>
    <g class="pl c-v"><circle class="pop d4" cx="26" cy="28" r="2"/><circle class="pop d5" cx="92" cy="24" r="2.4"/><circle class="pop d6" cx="72" cy="36" r="1.6"/></g>`
}

/* énoncé FR normalisé (minuscules, sans accents) → motif ; l'ordre compte */
const REGLES = [
  [/sujet national|porte par/, 'lampe'],
  [/premiere|quelle annee|en quelle annee/, 'calendrier'],
  [/\bdure\b|duree|combien de temps/, 'horloge'],
  [/berners|world wide web|\bcern\b/, 'globe'],
  [/w3c|standards?|\bhtml\b|\bcss\b/, 'code'],
  [/code recu|double auth|2fa|en plus du mot de passe/, 'deuxfa'],
  [/cadenas|https|barre d.adresse/, 'navigateur'],
  [/mot de passe|comptes?\b|identifiant/, 'mdp'],
  [/\bsms\b|colis/, 'colis'],
  [/support technique|pop-?up|arnaque/, 'popup'],
  [/empreinte|carbone/, 'empreinte'],
  [/reparabilite|reparer/, 'outils'],
  [/reconditionn/, 'cycle'],
  [/smartphone|telephone/, 'pousse'],
  [/alleger|page web|poids/, 'plume'],
  [/participants?|etudiants?|inscrits?|frequentation|combien de/, 'foule'],
  [/defis?\b/, 'panneau'],
  [/laureats?|gagnants?|vainqueurs?|\bprix\b|recompens|podium/, 'trophee']
]
const PAR_CAT = { histoire: 'sablier', cyber: 'bouclier', green: 'feuille' }
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export function motifDe(item) {
  const q = norm(item && item.q)
  for (const [re, m] of REGLES) if (re.test(q)) return m
  return PAR_CAT[item && item.cat] || 'aube'
}

const prefixer = (s) => s.replace(/class="([^"]*)"/g, (_, c) => {
  const toks = c.split(/\s+/).filter(Boolean)
  return `class="${toks.map((x) => 'qv-' + x).join(' ')}"${toks.includes('t') ? ' pathLength="1"' : ''}`
})
const SVG = Object.fromEntries(Object.entries(MOTIFS).map(([k, v]) =>
  [k, `<svg class="qv-svg qv-m-${k}" viewBox="0 0 120 120" focusable="false" aria-hidden="true">${prefixer(v)}</svg>`]))

/* ---------- vignette ---------- */
export function creerVignette(hote, reduit) {
  if (!hote) return { montrer() {}, reponse() {} }
  hote.setAttribute('aria-hidden', 'true')
  let courante = null   // { cle, el, p }
  // lumière (bonne réponse) et tremblement (mauvaise) : ressorts sur l'hôte
  const lum = ressort(0, (v) => hote.style.setProperty('--lit', v.toFixed(3)), 1, 0.45)
  const dx = ressort(0, (v) => { hote.style.transform = Math.abs(v) < 0.01 ? '' : `translateX(${v.toFixed(2)}px)` }, 0.32, 0.16)

  function couche(cle) {
    const el = document.createElement('div')
    el.className = 'quiz-vignette-couche'
    el.innerHTML = SVG[cle] || SVG.aube
    hote.appendChild(el)
    // présence p ∈ [0,1] : matérialisation (opacité + échelle + flou), pas un simple fondu
    const peindre = (p) => {
      el.style.opacity = p.toFixed(3)
      if (!reduit) {
        const q = Math.max(0, 1 - p)
        el.style.transform = q < 0.001 ? '' : `translateY(${(q * 6).toFixed(2)}px) scale(${(1 - q * 0.08).toFixed(4)})`
        el.style.filter = q < 0.01 ? '' : `blur(${(q * 4).toFixed(2)}px)`
      }
    }
    return { cle, el, p: ressort(0, peindre, 1, reduit ? 0.2 : 0.3) }
  }

  return {
    montrer(item) {
      const cle = motifDe(item)
      reduit ? lum.fixer(0) : lum.vers(0)
      if (courante && courante.cle === cle) return
      const ancienne = courante
      if (ancienne) ancienne.p.vers(0, () => ancienne.el.remove())   // part de sa valeur actuelle (interruptible)
      courante = couche(cle)
      if (!ancienne) { courante.p.fixer(1); return }   // premier rendu : pas de saut, pas de CLS
      courante.p.vers(1)
    },
    reponse(bon) {
      if (bon) { reduit ? lum.fixer(1) : lum.vers(1) }
      else if (!reduit) dx.impulsion(dx.x > 0 ? -230 : 230)
    }
  }
}
