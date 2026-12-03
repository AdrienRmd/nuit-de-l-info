/* ============================================================
   RENDU — fragments HTML communs, produits AU BUILD par le
   plugin de vite.config.js à partir de CONFIG (premier écran
   lisible sans attendre le JS, aucun texte en dur dans les .html).
   ============================================================ */
import { typo, esc, lire } from './typo.js'

const t = (s) => esc(typo(s))

export function entete(cfg, cle) {
  const s = cfg.site
  // data-t : textes ré-appliqués au runtime (contenu à chaud, bascule EN de la traversée)
  // compte : le libellé vit dans un <span data-t> pour que le pseudo (posé par
  // src/lib/joueur.js) survive aux ré-applications de textes (contenu, bascule EN)
  const courant = (l) => l.cle === cle || (l.compte && cle === 'connexion')
  const liens = s.nav.map((l, i) => l.compte
    ? `<li><a class="barre-compte" href="${esc(l.href)}"${courant(l) ? ' aria-current="page"' : ''} data-compte><span class="barre-compte-libelle" data-t="site.nav.${i}.libelle">${t(l.libelle)}</span><span class="barre-compte-pseudo" data-joueur-pseudo hidden></span></a></li>`
    : `<li><a href="${esc(l.href)}"${courant(l) ? ' aria-current="page"' : ''} data-t="site.nav.${i}.libelle">${t(l.libelle)}</a></li>`).join('')
  return `<header class="barre" id="barre">
  <div class="barre-in">
    <a class="barre-marque" href="${esc(s.accueil)}"${cle === 'accueil' ? ' aria-current="page"' : ''}>${t(s.marque)}</a>
    <nav class="barre-nav" aria-label="${esc(s.navLabel)}"><ul>${liens}</ul></nav>
    <p class="barre-temps">
      <span class="cd" id="countdown"><span class="cd-jours" hidden><span id="cd-j">0</span>${INSEC}j </span><span id="cd-h">--</span>:<span id="cd-m">--</span>:<span id="cd-s">--</span></span>
      <span class="cd-statut" id="topbar-status">${t(s.statut.avant)}</span>
    </p>
    ${bascule(s.langue)}
  </div>
</header>`
}
const INSEC = '\u00A0'

/* Bascule FR | EN (lib/langue.js) : deux boutons aria-pressed dans un
   groupe nommé ; le pouce glisse sous le choix (ressort CSS). Chaque
   bouton porte la langue qu'il propose (lang) : lu « Français »/« English ». */
function bascule(l) {
  if (!l) return ''
  const b = (code) => `<button type="button" class="langue-choix" data-langue-choix="${code}" lang="${code}" aria-pressed="${code === 'fr'}" data-t-aria="site.langue.noms.${code}" aria-label="${esc(l.noms[code])}"><span aria-hidden="true" data-t="site.langue.codes.${code}">${t(l.codes[code])}</span></button>`
  return `<div class="langue" role="group" data-langue="fr" data-t-aria="site.langue.libelle" aria-label="${esc(l.libelle)}"><span class="langue-pouce" aria-hidden="true"></span>${b('fr')}${b('en')}</div>`
}

export function pied(cfg) {
  const p = cfg.site.pied
  return `<footer class="pied" data-ton="sombre">
  <div class="pied-in">
    <p class="pied-marque">${t(cfg.site.marque)}</p>
    <div class="pied-texte">
      <p data-t="site.pied.signature">${t(p.signature)}</p>
      <p class="pied-edition" data-t="site.pied.edition">${t(p.edition)}</p>
    </div>
    <ul class="pied-liens">
      <li><a href="${esc(p.depot.href)}" rel="noopener" data-t="site.pied.depot.libelle">${t(p.depot.libelle)}</a></li>
      <li><a href="${esc(p.mentions.href)}" data-t="site.pied.mentions.libelle">${t(p.mentions.libelle)}</a></li>
      ${p.jury ? `<li><a href="${esc(p.jury.href)}" data-t="site.pied.jury.libelle">${t(p.jury.libelle)}</a></li>` : ''}
      ${p.traversee ? `<li><a href="${esc(p.traversee.href)}" data-t="site.pied.traversee.libelle">${t(p.traversee.libelle)}</a></li>` : ''}
    </ul>
  </div>
</footer>`
}

export function faits(cfg) {
  return (cfg.pages.equipe.faits || []).map((f) => `<li class="fait revele">
      <p class="fait-chiffre">${t(f.chiffre)} <span>${t(f.unite)}</span></p>
      <p class="fait-texte">${t(f.texte)}</p>
    </li>`).join('\n')
}

export function mentions(cfg) {
  return (cfg.pages.mentions.sections || []).map((m) => `<section class="ml-bloc revele">
      <h2>${t(m.titre)}</h2>
      <p>${t(m.texte)}${m.contact ? ` <span class="ml-contact" hidden>${t(m.contact)}<span data-equipe-contact></span></span>` : ''}</p>
    </section>`).join('\n')
}

/* Mode traversée : les 5 événements (boutons « aller à ») et ce qui marche
   hors ligne. data-t → bascule EN au runtime (lib/traversee.js). */
export function etapes(cfg) {
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  return (cfg.traversee.evenements || []).map((e, i) => `<li class="trv-etape">
      <button type="button" class="trv-etape-btn" data-aller="${Number(e.a) || 0}" data-cle="${esc(e.cle)}">
        <span class="trv-etape-temps" aria-hidden="true">${mmss(Number(e.a) || 0)}</span>
        <span class="trv-etape-titre" data-t="traversee.evenements.${i}.titre">${t(e.titre)}</span>
        <span class="trv-etape-texte" data-t="traversee.evenements.${i}.texte">${t(e.texte)}</span>
      </button>
    </li>`).join('\n')
}
export function horsLigne(cfg) {
  return (cfg.pages.traversee.horsLigne || []).map((h, i) =>
    `<li data-t="pages.traversee.horsLigne.${i}">${t(h)}</li>`).join('\n')
}

/* Espace joueur : barème d'XP affiché sur connexion.html (les valeurs
   réelles sont celles du serveur, lib/joueur.php ; ce texte les décrit). */
export function gains(cfg) {
  return (cfg.pages.connexion.gains || []).map((g, i) => `<li class="cx-gain">
          <span class="cx-gain-v">${t(g.valeur)}<span class="cx-gain-u"> XP</span></span>
          <span class="cx-gain-t" data-t="pages.connexion.gains.${i}.texte">${t(g.texte)}</span>
        </li>`).join('\n')
}

/* Remplace dans une page HTML :
   <!--aube:entete:CLE-->  <!--aube:pied-->  <!--aube:faits-->  <!--aube:mentions-->
   {{chemin.dans.config}}  (texte échappé + typo) */
/* Aperçu de partage (Open Graph + Twitter) injecté avant </head>.
   Titre et description = ceux déjà rendus dans la page (<title>, <meta
   description>) → une seule source par page, aucun doublon à maintenir.
   URL et image ABSOLUES (les robots de partage ignorent les URL relatives). */
export function metaOg(html, cfg, fichier) {
  const og = cfg.meta && cfg.meta.og
  if (!og) return html
  const titre = (html.match(/<title>([^<]*)<\/title>/) || [])[1]
  const desc = (html.match(/<meta name="description" content="([^"]*)">/) || [])[1]
  if (!titre || !desc) throw new Error(`[aube] og : <title> ou <meta description> absent (${fichier})`)
  const page = !fichier || fichier === 'index.html' ? '' : fichier
  const image = og.urlBase + og.image
  const balises = [
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', esc(og.nomSite)],
    ['property', 'og:locale', esc(og.locale)],
    ['property', 'og:url', esc(og.urlBase + page)],
    ['property', 'og:title', titre],
    ['property', 'og:description', desc],
    ['property', 'og:image', esc(image)],
    ['property', 'og:image:type', 'image/png'],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['property', 'og:image:alt', t(og.imageAlt)],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', titre],
    ['name', 'twitter:description', desc],
    ['name', 'twitter:image', esc(image)]
  ].map(([a, k, v]) => `  <meta ${a}="${k}" content="${v}">`).join('\n')
  return html.replace('</head>', `${balises}\n</head>`)
}

export function rendrePage(html, cfg, fichier) {
  return metaOg(rendreFragments(html, cfg), cfg, fichier)
}

function rendreFragments(html, cfg) {
  return html
    .replace(/<!--aube:entete:([a-z]+)-->/g, (_, cle) => entete(cfg, cle))
    .replace(/<!--aube:pied-->/g, () => pied(cfg))
    .replace(/<!--aube:faits-->/g, () => faits(cfg))
    .replace(/<!--aube:mentions-->/g, () => mentions(cfg))
    .replace(/<!--aube:etapes-->/g, () => etapes(cfg))
    .replace(/<!--aube:horsligne-->/g, () => horsLigne(cfg))
    .replace(/<!--aube:gains-->/g, () => gains(cfg))
    .replace(/\{\{([a-zA-Z0-9_.]+)\}\}/g, (m, chemin) => {
      const v = lire(cfg, chemin)
      if (v == null) throw new Error(`[aube] clé de config absente : ${chemin}`)
      return t(String(v))
    })
}
