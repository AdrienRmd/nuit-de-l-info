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
  // libellés dans un <span data-t> : la ré-application des textes (contenu
  // à chaud, FR | EN) ne doit pas effacer l'icône de la barre d'onglets mobile.
  // compte : le libellé vit dans un <span data-t> pour que le pseudo (posé par
  // src/lib/joueur.js) survive aux ré-applications de textes (contenu, bascule EN)
  const courant = (l) => l.cle === cle || (l.compte && cle === 'connexion')
  const liens = s.nav.map((l, i) => l.compte
    ? `<li><a class="barre-compte" href="${esc(l.href)}"${courant(l) ? ' aria-current="page"' : ''} data-compte>${icone(l.cle)}<span class="barre-compte-libelle" data-t="site.nav.${i}.libelle">${t(l.libelle)}</span><span class="barre-compte-pseudo" data-joueur-pseudo hidden></span></a></li>`
    : `<li><a href="${esc(l.href)}"${courant(l) ? ' aria-current="page"' : ''}>${icone(l.cle)}<span class="nav-lib" data-t="site.nav.${i}.libelle">${t(l.libelle)}</span></a></li>`).join('')
  return `<header class="barre" id="barre">
  <div class="barre-in">
    <a class="barre-marque" href="${esc(s.accueil)}"${cle === 'accueil' ? ' aria-current="page"' : ''}>${t(s.marque)}</a>
    <nav class="barre-nav" id="barre-nav" aria-label="${esc(s.navLabel)}" data-ta-aria-label="site.navLabel"><span class="menu-poignee" aria-hidden="true"></span><ul>${liens}</ul></nav>
    <p class="barre-temps">
      <span class="cd" id="countdown"><span class="cd-jours" hidden><span id="cd-j">0</span>${INSEC}j </span><span id="cd-h">--</span>:<span id="cd-m">--</span>:<span id="cd-s">--</span></span>
      <span class="cd-statut" id="topbar-status">${t(s.statut.avant)}</span>
    </p>
    ${bascule(s.langue)}
    ${boutonMenu(s.menu)}
  </div>
  <div class="menu-voile" aria-hidden="true"></div>
</header>`
}
const INSEC = '\u00A0'

/* Icônes de la barre d'onglets MOBILE (site.css, ≤ 900 px ; masquées sur
   desktop). SVG en ligne au trait (currentColor) : zéro fichier, zéro
   requête, le pré-cache du service worker est inchangé. Clé inconnue → rien. */
const ICONES = {
  jeu: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/>',
  quiz: '<path d="M12 4.5a7.5 7.5 0 1 1-4.1 13.8L4.5 19.5l1.2-3.3A7.5 7.5 0 0 1 12 4.5z"/><path d="M10 10.2a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2v.3M12 16.1h.01"/>',
  boutique: '<path d="M5.5 8.5h13l-1 11.5h-11z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
  equipe: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8M15.5 5.8a3 3 0 0 1 0 5.6M17 14.6c1.8.6 3 2.1 3.5 4.4"/>',
  asso: '<path d="M4.5 10.2 12 4.5l7.5 5.7v9.3h-15z"/><path d="M9.8 19.5v-4.8h4.4v4.8"/>',
  cyber: '<path d="M12 3.5l7 2.8v5.1c0 4.3-2.9 7.6-7 9.1-4.1-1.5-7-4.8-7-9.1V6.3z"/><path d="M9.2 12.2l2 2 3.8-4"/>',
  espace: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="10" r="2.8"/><path d="M6.7 18.2c1.2-2 3-3 5.3-3s4.1 1 5.3 3"/>'
}
function icone(cle) {
  const d = ICONES[cle]
  return d ? `<svg class="nav-ico" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>` : ''
}

/* Bouton menu MOBILE (≤ 900 px, lib/menu.js ; masqué sur desktop) : deux
   traits qui se croisent à l'ouverture. Libellé FR/EN via data-t-aria
   (la clé bascule ouvrir ↔ fermer avec aria-expanded). */
function boutonMenu(m) {
  if (!m) return ''
  return `<button type="button" class="barre-menu" aria-controls="barre-nav" aria-expanded="false" data-t-aria="site.menu.ouvrir" aria-label="${esc(m.ouvrir)}"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path class="menu-trait menu-trait--1" d="M5 9h14"/><path class="menu-trait menu-trait--2" d="M5 15h14"/></svg></button>`
}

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
      ${p.stats ? `<li><a href="${esc(p.stats.href)}" data-t="site.pied.stats.libelle">${t(p.stats.libelle)}</a></li>` : ''}
      ${p.audience ? `<li><button type="button" class="pied-bouton" id="aud-gerer" aria-controls="aud-bandeau" data-t="site.pied.audience.libelle">${t(p.audience.libelle)}</button></li>` : ''}
    </ul>
  </div>
</footer>`
}

export function faits(cfg) {
  return (cfg.pages.equipe.faits || []).map((f, i) => `<li class="fait revele">
      <p class="fait-chiffre">${t(f.chiffre)} <span data-t="pages.equipe.faits.${i}.unite">${t(f.unite)}</span></p>
      <p class="fait-texte" data-t="pages.equipe.faits.${i}.texte">${t(f.texte)}</p>
    </li>`).join('\n')
}

/* Mentions légales + politique de confidentialité. data-t → bascule FR | EN
   (le texte vit dans un <span data-t> : le contact posé par equipe.js survit). */
export function mentions(cfg) {
  const k = (i, c) => `pages.mentions.sections.${i}.${c}`
  const stats = cfg.site.pied.stats
  return (cfg.pages.mentions.sections || []).map((m, i) => `<section class="ml-bloc revele"${m.id ? ` id="${esc(m.id)}"` : ''}>
      <h2 data-t="${k(i, 'titre')}">${t(m.titre)}</h2>
      <p><span data-t="${k(i, 'texte')}">${t(m.texte)}</span>${m.contact ? ` <span class="ml-contact" hidden><span data-t="${k(i, 'contact')}">${t(m.contact)}</span><span data-equipe-contact></span></span>` : ''}${m.stats && stats ? ` <a href="${esc(stats.href)}" data-t="${k(i, 'stats')}">${t(m.stats)}</a>` : ''}</p>
    </section>`).join('\n')
}

/* Partage : liens sortants SIMPLES (aucun script, aucun widget, aucune requête
   vers un réseau avant le clic). URL absolue de la page (og.urlBase).
   <!--aube:partage:CLE--> ; CLE = page (accueil → racine du site). */
export function partage(cfg, cle) {
  const p = cfg.site.partage
  const og = cfg.meta && cfg.meta.og
  if (!p || !og) return ''
  const fichier = cle === 'accueil' ? '' : `${cle}.html`
  const url = encodeURIComponent(og.urlBase + fichier)
  const titre = cle === 'accueil' ? cfg.meta.titre : (cfg.pages[cle] && cfg.pages[cle].titreOnglet) || cfg.meta.titre
  const texte = encodeURIComponent(titre)
  const liens = p.reseaux.map((r) => {
    const href = r.url.replace('{url}', url).replace('{texte}', texte)
    return `<li><a class="btn btn--trait-clair btn--petit partage-lien" href="${esc(href)}" target="_blank" rel="noopener noreferrer"><span class="sr" data-t="site.partage.sur">${t(p.sur)}</span> ${esc(r.nom)} <span class="sr" data-t="site.partage.nouvelOnglet">${t(p.nouvelOnglet)}</span><span class="partage-fleche" aria-hidden="true">↗</span></a></li>`
  }).join('')
  return `<aside class="partage" data-ton="sombre" aria-labelledby="partage-titre">
  <div class="partage-in">
    <h2 class="kicker partage-titre" id="partage-titre" data-t="site.partage.titre">${t(p.titre)}</h2>
    <ul class="partage-liste">${liens}</ul>
    <p class="partage-note" data-t="site.partage.note">${t(p.note)}</p>
  </div>
</aside>`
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

/* Cyber Escape, énigme 01 : les mots de passe candidats sont des DONNÉES,
   rendus tels quels (échappés, SANS typo : « Aube2026! » ne doit pas
   recevoir d'espace fine). Même valeur en FR et en EN. */
export function motsDePasse(cfg) {
  return (cfg.pages.cyber.e1.options || []).map((o, i) =>
    `<button class="cy-mdp-opt" type="button" data-opt="${i}"><span class="cy-mdp-txt" translate="no">${esc(o.texte)}</span><span class="cy-mdp-motif" hidden></span></button>`).join('\n')
}

/* Visite guidée (CONFIG.visite) : indicateur « Salle n / N » + lien vers la
   salle suivante, rendu au build (lisible sans JS), data-t → FR | EN.
   • <!--aube:visite:CLE-->     : en-tête de la salle (dans .tete-grille) ;
   • <!--aube:visite-fin:CLE--> : fin de salle, lien plus visible.
   Fin de salle : + lien « Salle précédente » (rel=prev) à gauche, absent
   en salle 1. Dernière salle → retour au hall ; page hors tableau → « Hors parcours »
   + entrée en salle 1. Navigation = simples liens <a> (aucun JS). */
export function visite(cfg, cle, fin = false) {
  const v = cfg.visite
  if (!v || !Array.isArray(v.salles) || !v.salles.length) return ''
  const i = v.salles.findIndex((s) => s.cle === cle)
  const n = v.salles.length
  const fleche = '<span class="visite-fleche" aria-hidden="true">→</span>'
  const nom = (k) => `<span class="visite-nom" data-t="visite.salles.${k}.nom">${t(v.salles[k].nom)}</span>`
  let etat, lien, prec = ''
  if (i < 0) {
    etat = `<span data-t="visite.horsParcours">${t(v.horsParcours)}</span>`
    lien = `<a class="visite-lien" href="${esc(v.salles[0].href)}"><span class="visite-k" data-t="visite.commencer">${t(v.commencer)}</span> ${nom(0)}${fleche}</a>`
  } else {
    etat = `<span data-t="visite.salle">${t(v.salle)}</span> ${i + 1}${INSEC}/${INSEC}${n}`
    lien = i + 1 < n
      ? `<a class="visite-lien" href="${esc(v.salles[i + 1].href)}" rel="next"><span class="visite-k" data-t="visite.suivante">${t(v.suivante)}</span> ${nom(i + 1)}${fleche}</a>`
      : `<a class="visite-lien" href="${esc(cfg.site.accueil)}"><span class="visite-k" data-t="visite.fin">${t(v.fin)}</span> <span class="visite-nom" data-t="visite.retour">${t(v.retour)}</span>${fleche}</a>`
    /* fin de salle : la salle précédente, en miroir à gauche (rien avant la 1re) */
    if (fin && i > 0) {
      prec = `<a class="visite-lien visite-lien--prec" href="${esc(v.salles[i - 1].href)}" rel="prev"><span class="visite-k" data-t="visite.precedente">${t(v.precedente)}</span> <span class="visite-fleche" aria-hidden="true">←</span>${nom(i - 1)}</a>\n  `
    }
  }
  const label = fin ? 'labelFin' : 'label'
  return `<nav class="visite${fin ? ' visite--fin cadre' : ''}" aria-label="${esc(typo(v[label]))}" data-ta-aria-label="visite.${label}">
  <p class="visite-etat"><span>${etat}</span></p>
  ${prec}${lien}
</nav>`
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
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1]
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

/* Bascule FR | EN sans data-t écrit à la main : chaque {{chemin}} d'une page
   est ANNOTÉ au build pour que lib/langue.js le retraduise au runtime.
   • attribut traduisible (aria-label, title, placeholder, alt, content,
     data-aide) entièrement = {{chemin}} → data-ta-<attr>="chemin" ;
   • élément dont TOUT le contenu est {{chemin}} → data-t="chemin" (sauf
     data-t déjà posé, <title>, ou data-t-js : texte piloté par le module JS
     de la page, qui le relit lui-même sur « aube:langue ») ;
   • {{chemin}} au milieu d'un texte → <span data-t="chemin">.
   {{=chemin}} = déjà annoté (substitution seule). */
const ATTRS_T = ['aria-label', 'title', 'placeholder', 'alt', 'content', 'data-aide']
export function annoter(html) {
  // 1. attributs
  html = html.replace(/<([a-zA-Z][\w-]*)(\s[^<>]*?)?(\/?)>/g, (m, tag, attrs = '', fin) => {
    if (!attrs || !attrs.includes('{{')) return m
    let ajout = ''
    const a2 = attrs.replace(/\s([\w-]+)="\{\{([\w.]+)\}\}"/g, (mm, nom, chemin) => {
      if (!ATTRS_T.includes(nom)) return mm
      ajout += ` data-ta-${nom}="${chemin}"`
      return ` ${nom}="{{=${chemin}}}"`
    })
    return `<${tag}${a2}${ajout}${fin}>`
  })
  // 2. éléments au contenu entièrement {{chemin}}
  html = html.replace(/<([a-zA-Z][\w-]*)(\s[^<>]*)?>\{\{([\w.]+)\}\}<\/\1>/g, (m, tag, attrs = '', chemin) => {
    const deja = /\sdata-t(=|\s|$)/.test(attrs) || /\sdata-t-js\b/.test(attrs) || tag === 'title'
    return `<${tag}${attrs}${deja ? '' : ` data-t="${chemin}"`}>{{=${chemin}}}</${tag}>`
  })
  // 3. {{chemin}} dans un texte mêlé (hors balises) ; pas dans <title>
  html = html.replace(/>([^<]*\{\{[\w.]+\}\}[^<]*)</g, (m, txt) =>
    '>' + txt.replace(/\{\{([\w.]+)\}\}/g, (mm, chemin) => `<span data-t="${chemin}">{{=${chemin}}}</span>`) + '<')
  return html
}

function rendreFragments(html, cfg) {
  return annoter(html)
    .replace(/<!--aube:entete:([a-z]+)-->/g, (_, cle) => entete(cfg, cle))
    .replace(/<!--aube:pied-->/g, () => pied(cfg))
    .replace(/<!--aube:visite:([a-z]+)-->/g, (_, cle) => cartel(cfg, cle) + visite(cfg, cle))
    .replace(/<!--aube:musee-hall-->/g, () => hall(cfg))
    .replace(/<!--aube:visite-fin:([a-z]+)-->/g, (_, cle) => visite(cfg, cle, true))
    .replace(/<!--aube:partage:([a-z]+)-->/g, (_, cle) => partage(cfg, cle))
    .replace(/<!--aube:faits-->/g, () => faits(cfg))
    .replace(/<!--aube:mentions-->/g, () => mentions(cfg))
    .replace(/<!--aube:etapes-->/g, () => etapes(cfg))
    .replace(/<!--aube:horsligne-->/g, () => horsLigne(cfg))
    .replace(/<!--aube:gains-->/g, () => gains(cfg))
    .replace(/<!--aube:mdp-->/g, () => motsDePasse(cfg))
    .replace(/\{\{=?([a-zA-Z0-9_.]+)\}\}/g, (m, chemin) => {
      const v = lire(cfg, chemin)
      if (v == null) throw new Error(`[aube] clé de config absente : ${chemin}`)
      return t(String(v))
    })
}

/* ============================================================
   MUSÉE — signalétique (CONFIG.musee), rendue AU BUILD, data-t → FR | EN.
   • cartel(cfg, CLE) : cartel de salle devant <!--aube:visite:CLE-->
     (numéro, pictogramme, titre, période, nature, notice, plan « vous
     êtes ici », exposition éphémère dont l'état vit dans lib/musee.js).
   • hall(cfg) : <!--aube:musee-hall--> (accueil) : enseigne, récit du
     retour, grande horloge 2006 → 2046, pièces de collection, plan.
   Pictogrammes : SVG au trait (currentColor), zéro fichier.
   ============================================================ */
const PICTOS = {
  ...ICONES,
  accueil: '<path d="M3.5 9.5 12 4.5l8.5 5"/><path d="M5.5 10.5v7.5M9.5 10.5v7.5M14.5 10.5v7.5M18.5 10.5v7.5M3.5 19.5h17"/>',
  traversee: '<path d="M3.5 15.5h17l-2.4 4H5.9z"/><path d="M6.5 15.5V11h8l3 4.5M9.5 11V7.5h3.5V11"/>',
  stats: '<path d="M5 19.5v-6M10 19.5V8.5M15 19.5v-9M19.5 19.5V5"/>',
  jury: '<circle cx="12" cy="9.5" r="5"/><path d="M9.2 13.8 8 20l4-2 4 2-1.2-6.2"/>',
  mentions: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M9.5 12h6M9.5 15.5h6"/>'
}
function picto(cle, classe = 'mu-picto') {
  const d = PICTOS[cle]
  return d ? `<svg class="${classe}" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>` : ''
}
const deux = (n) => String(n).padStart(2, '0')
const NATURES = ['reel', 'futur', 'tout', 'nuit', 'retour', 'fiction']
const nature = (m, n) => NATURES.includes(n)
  ? `<span class="mu-nature mu-nature--${n}" data-t="musee.natures.${n}">${t(m.natures[n])}</span>` : ''

/* plan « vous êtes ici » : hall + salles de la visite (simples liens) */
function planMusee(cfg, cle) {
  const m = cfg.musee
  const salles = (cfg.visite && cfg.visite.salles) || []
  const items = [{ cle: 'accueil', href: cfg.site.accueil, court: 'H', chemin: 'musee.libelles.hall', nom: m.libelles.hall }]
    .concat(salles.map((s, k) => ({ cle: s.cle, href: s.href, court: String(k + 1), chemin: `visite.salles.${k}.nom`, nom: s.nom })))
  const li = items.map((it) => {
    const ici = it.cle === cle
    return `<li><a class="mu-plan-pt${ici ? ' mu-plan-pt--ici' : ''}" href="${esc(it.href)}"${ici ? ' aria-current="location"' : ''} title="${esc(typo(it.nom))}" data-ta-title="${it.chemin}"><span aria-hidden="true">${it.court}</span><span class="sr" data-t="${it.chemin}">${t(it.nom)}</span></a></li>`
  }).join('')
  return `<nav class="mu-plan" aria-label="${esc(typo(m.libelles.plan))}" data-ta-aria-label="musee.libelles.plan"><ol>${li}</ol></nav>`
}

function ephemere(m) {
  return `<p class="mu-ephemere" data-mu-ephemere><span class="mu-ephemere-pastille" aria-hidden="true"></span><span class="mu-ephemere-titre" data-t="musee.ephemere.titre">${t(m.ephemere.titre)}</span><span class="mu-ephemere-etat" data-mu-etat>${t(m.ephemere.quand)}</span></p>`
}

export function cartel(cfg, cle) {
  const m = cfg.musee
  const c = m && m.cartels && m.cartels[cle]
  if (!c) return ''
  const salles = (cfg.visite && cfg.visite.salles) || []
  const i = salles.findIndex((s) => s.cle === cle)
  const k = (x) => `musee.cartels.${cle}.${x}`
  const numero = i >= 0
    ? `<span class="mu-cartel-salle" data-t="musee.libelles.salle">${t(m.libelles.salle)}</span><span class="mu-cartel-n">${deux(i + 1)}</span>`
    : `<span class="mu-cartel-salle">&nbsp;</span><span class="mu-cartel-n mu-cartel-n--mot" data-t="${k('numero')}">${t(c.numero || '')}</span>`
  return `<aside class="mu-cartel" aria-label="${esc(typo(m.libelles.cartel))}" data-ta-aria-label="musee.libelles.cartel" data-nature="${esc(c.nature)}">
  <div class="mu-cartel-num">${picto(cle)}<p class="mu-cartel-id">${numero}</p></div>
  <div class="mu-cartel-corps">
    <p class="mu-cartel-titre" data-t="${k('titre')}">${t(c.titre)}</p>
    <p class="mu-cartel-meta"><span class="mu-periode" translate="no">${t(c.periode)}</span>${nature(m, c.nature)}</p>
    <p class="mu-cartel-notice" data-t="${k('notice')}">${t(c.notice)}</p>
  </div>
  <div class="mu-cartel-cote">
    ${planMusee(cfg, cle)}
    ${ephemere(m)}
  </div>
</aside>`
}

export function hall(cfg) {
  const m = cfg.musee
  if (!m || !m.hall) return ''
  const h = m.hall
  const MIN = 2006, MAX = 2046
  const pos = (a) => ((a - MIN) / (MAX - MIN)).toFixed(4)
  const pieces = m.pieces || []
  const p0 = Math.max(0, pieces.findIndex((p) => p.annee === 2026))
  const kp = (i, x) => `musee.pieces.${i}.${x}`
  const recit = h.recit.paragraphes.map((p, i) => `<p class="revele" data-t="musee.hall.recit.paragraphes.${i}">${t(p)}</p>`).join('\n        ')
  const points = pieces.map((p, i) => `<span class="mu-frise-pt mu-frise-pt--${esc(p.nature)}" style="--x:${pos(p.annee)}" data-i="${i}"></span>`).join('')
  const reperes = [2006, 2016, 2026, 2036, 2046].map((a) => `<span class="mu-frise-repere${a === 2026 ? ' mu-frise-repere--auj' : ''}" style="--x:${pos(a)}">${a}</span>`).join('')
  // bandeau animé (PC) : sous l'horloge, la vitrine de la pièce affichée,
  // relayée à chaque changement de pièce (lib/musee-anim.js → initBandeau) ;
  // place réservée dès le HTML (aucun décalage), décor pur (aria-hidden)
  // zigzag : chaque pièce = un cartel (texte) + une vitrine animée en face
  // (décor pur, aria-hidden, dessiné par lib/musee-anim.js ; place réservée
  // dès le HTML → aucun décalage de mise en page à l'arrivée du module)
  const cartes = pieces.map((p, i) => `<li class="mu-piece revele" data-annee="${Number(p.annee)}" data-nature="${esc(p.nature)}" data-i="${i}">
          <div class="mu-vignette" aria-hidden="true"></div>
          <article class="mu-piece-in" tabindex="0" aria-labelledby="mu-piece-${i}">
            <p class="mu-piece-tete"><span class="mu-piece-annee">${Number(p.annee)}</span>${p.nature === 'fiction' ? nature(m, 'fiction') : nature(m, p.nature)}</p>
            <p class="mu-piece-chiffre"><span data-t="${kp(i, 'chiffre')}">${t(p.chiffre)}</span> <span class="mu-piece-unite" data-t="${kp(i, 'unite')}">${t(p.unite)}</span></p>
            <h3 class="mu-piece-titre" id="mu-piece-${i}" data-t="${kp(i, 'titre')}">${t(p.titre)}</h3>
            <p class="mu-piece-texte" data-t="${kp(i, 'texte')}">${t(p.texte)}</p>
            ${p.source ? `<p class="mu-piece-source"><span data-t="musee.hall.collections.source">${t(h.collections.source)}</span> · <span data-t="${kp(i, 'source')}">${t(p.source)}</span></p>` : ''}
          </article>
        </li>`).join('\n        ')
  const salles = (cfg.visite && cfg.visite.salles) || []
  const plan = salles.map((s, i) => {
    const c = (m.cartels && m.cartels[s.cle]) || {}
    return `<li class="revele"><a class="mu-salle" href="${esc(s.href)}">
            <span class="mu-salle-n">${deux(i + 1)}</span>${picto(s.cle)}
            <span class="mu-salle-nom" data-t="visite.salles.${i}.nom">${t(s.nom)}</span>
            <span class="mu-salle-meta"><span class="mu-periode" translate="no">${t(c.periode || '')}</span>${nature(m, c.nature)}</span>
            <span class="mu-salle-fleche" aria-hidden="true">→</span>
          </a></li>`
  }).join('\n          ')
  const p = pieces[p0] || { annee: 2026, titre: '', nature: 'nuit' }
  return `<section class="mu-hall" id="mu-hall" data-ton="clair" aria-label="${esc(typo(h.label))}" data-ta-aria-label="musee.hall.label">
  <div class="mu-hall-in">
    ${cartel(cfg, 'accueil')}
    <header class="mu-enseigne">
      <p class="mu-enseigne-sur kicker" data-t="musee.hall.enseigne.sur">${t(h.enseigne.sur)}</p>
      <h2 class="mu-enseigne-nom" data-t="musee.hall.enseigne.nom">${t(h.enseigne.nom)}</h2>
      <p class="mu-enseigne-dates" translate="no"><span>2006</span><span class="mu-enseigne-trait" aria-hidden="true"></span><span>2046</span></p>
      <p class="mu-enseigne-ouverture" data-t="musee.hall.enseigne.ouverture">${t(h.enseigne.ouverture)}</p>
    </header>

    <div class="mu-recit">
      <p class="kicker mu-recit-kicker" data-t="musee.hall.recit.kicker">${t(h.recit.kicker)}</p>
      <blockquote class="mu-recit-texte">
        ${recit}
      </blockquote>
      <p class="mu-recit-signature revele" data-t="musee.hall.recit.signature">${t(h.recit.signature)}</p>
    </div>

    <div class="mu-galerie">
      <div class="mu-horloge" id="mu-horloge" data-futur="false">
        <p class="kicker" data-t="musee.hall.horloge.kicker">${t(h.horloge.kicker)}</p>
        <p class="mu-horloge-titre" data-t="musee.hall.horloge.titre">${t(h.horloge.titre)}</p>
        <p class="mu-annee" id="mu-annee" aria-hidden="true">2026</p>
        <div class="mu-frise" id="mu-frise">
          <div class="mu-frise-piste"><span class="mu-frise-rempli" id="mu-frise-rempli"></span></div>
          ${points}
          ${reperes}
          <div class="mu-poignee" id="mu-poignee" role="slider" tabindex="0" aria-valuemin="${MIN}" aria-valuemax="${MAX}" aria-valuenow="2026" aria-valuetext="${esc(typo(h.horloge.valeur.replace('{annee}', '2026').replace('{titre}', p.titre)))}" aria-label="${esc(typo(h.horloge.label))}" data-ta-aria-label="musee.hall.horloge.label"><span class="mu-poignee-in"></span></div>
        </div>
        <p class="mu-frise-legende"><span class="mu-leg mu-leg--reel" data-t="musee.hall.horloge.reel">${t(h.horloge.reel)}</span><span class="mu-leg mu-leg--futur" data-t="musee.hall.horloge.futur">${t(h.horloge.futur)}</span></p>
        <div class="mu-legende" id="mu-legende" data-nature="${esc(p.nature)}">
          <p class="mu-legende-tete"><span class="mu-legende-annee" id="mu-legende-annee">${Number(p.annee)}</span><span class="mu-nature mu-nature--${esc(p.nature)}" id="mu-legende-nature" data-t="musee.natures.${esc(p.nature)}">${t(m.natures[p.nature])}</span></p>
          <p class="mu-legende-titre" id="mu-legende-titre" data-t="musee.pieces.${p0}.titre">${t(p.titre)}</p>
        </div>
        <p class="mu-horloge-aide" data-t="musee.hall.horloge.aide">${t(h.horloge.aide)}</p>
        <div class="mu-bandeau" id="mu-bandeau" data-nature="${esc(p.nature)}" aria-hidden="true"></div>
      </div>

      <div class="mu-collections">
        <p class="kicker" data-t="musee.hall.collections.kicker">${t(h.collections.kicker)}</p>
        <h3 class="mu-collections-titre" data-t="musee.hall.collections.titre">${t(h.collections.titre)}</h3>
        <p class="mu-collections-intro" data-t="musee.hall.collections.intro">${t(h.collections.intro)}</p>
        <ol class="mu-pieces" id="mu-pieces">
        ${cartes}
        </ol>
      </div>
    </div>

    <nav class="mu-plan-hall" aria-label="${esc(typo(h.plan.kicker))}" data-ta-aria-label="musee.hall.plan.kicker">
      <p class="kicker" data-t="musee.hall.plan.kicker">${t(h.plan.kicker)}</p>
      <h3 class="mu-plan-titre" data-t="musee.hall.plan.titre">${t(h.plan.titre)}</h3>
      <p class="mu-plan-ici"><span class="mu-plan-ici-pt" aria-hidden="true"></span><span data-t="musee.hall.plan.ici">${t(h.plan.ici)}</span></p>
      <ol class="mu-salles">
          ${plan}
      </ol>
    </nav>
  </div>
</section>`
}
