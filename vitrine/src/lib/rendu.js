/* ============================================================
   RENDU — fragments HTML communs, produits AU BUILD par le
   plugin de vite.config.js à partir de CONFIG (premier écran
   lisible sans attendre le JS, aucun texte en dur dans les .html).
   ============================================================ */
import { typo, esc, lire } from './typo.js'

const t = (s) => esc(typo(s))

export function entete(cfg, cle) {
  const s = cfg.site
  const liens = s.nav.map((l) =>
    `<li><a href="${esc(l.href)}"${l.cle === cle ? ' aria-current="page"' : ''}>${t(l.libelle)}</a></li>`).join('')
  return `<header class="barre" id="barre">
  <div class="barre-in">
    <a class="barre-marque" href="${esc(s.accueil)}"${cle === 'accueil' ? ' aria-current="page"' : ''}>${t(s.marque)}</a>
    <nav class="barre-nav" aria-label="${esc(s.navLabel)}"><ul>${liens}</ul></nav>
    <p class="barre-temps">
      <span class="cd" id="countdown"><span class="cd-jours" hidden><span id="cd-j">0</span>${INSEC}j </span><span id="cd-h">--</span>:<span id="cd-m">--</span>:<span id="cd-s">--</span></span>
      <span class="cd-statut" id="topbar-status">${t(s.statut.avant)}</span>
    </p>
  </div>
</header>`
}
const INSEC = '\u00A0'

export function pied(cfg) {
  const p = cfg.site.pied
  return `<footer class="pied" data-ton="sombre">
  <div class="pied-in">
    <p class="pied-marque">${t(cfg.site.marque)}</p>
    <div class="pied-texte">
      <p>${t(p.signature)}</p>
      <p class="pied-edition">${t(p.edition)}</p>
    </div>
    <ul class="pied-liens">
      <li><a href="${esc(p.depot.href)}" rel="noopener">${t(p.depot.libelle)}</a></li>
      <li><a href="${esc(p.mentions.href)}">${t(p.mentions.libelle)}</a></li>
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

/* Remplace dans une page HTML :
   <!--aube:entete:CLE-->  <!--aube:pied-->  <!--aube:faits-->  <!--aube:mentions-->
   {{chemin.dans.config}}  (texte échappé + typo) */
export function rendrePage(html, cfg) {
  return html
    .replace(/<!--aube:entete:([a-z]+)-->/g, (_, cle) => entete(cfg, cle))
    .replace(/<!--aube:pied-->/g, () => pied(cfg))
    .replace(/<!--aube:faits-->/g, () => faits(cfg))
    .replace(/<!--aube:mentions-->/g, () => mentions(cfg))
    .replace(/\{\{([a-zA-Z0-9_.]+)\}\}/g, (m, chemin) => {
      const v = lire(cfg, chemin)
      if (v == null) throw new Error(`[aube] clé de config absente : ${chemin}`)
      return t(String(v))
    })
}
