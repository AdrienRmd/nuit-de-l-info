/* ============================================================
   CAMÉLÉON — page produit qui se métamorphose selon l'article
   (port v2 de site/js/produits.js). Défi Decathlon Digital.
   Même analyse de signaux, mêmes ids produits (chaussettes / velo),
   deux peaux : chaleureuse (papier) / technique (nuit).
   Données : data/produits.json (admin) ; repli embarqué.
   ============================================================ */
import { demarrerPage, reduit, rafraichirTon } from '../commun.js'
import { typo, esc, suspendu, lire } from '../lib/typo.js'
import { texte, texteObjet, localiser, langueCourante } from '../lib/langue.js'
import { analyser, trier, compterThemes } from '../lib/moteur-avis.js'
import { CONFIG } from '../config.js'
import { PRODUITS as EMBARQUE } from '../data/produits-embarques.js'
import { imageLocale } from '../data/produits-images.js'

/* visionneuse 3D (couche progressive) : la photo reste poster et repli ;
   three + modèles chargés en dynamique à l'entrée dans le viewport */
const webgl = (() => { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))) } catch { return false } })()
let module3d = null
const charger3d = () => (module3d ||= import('../lib/produit-3d.js').catch((e) => { module3d = null; throw e }))

/* ---------- Caméléon N3 : lecture épurée (anti-surcharge cognitive) ----------
   Bascule #lecture-epuree (aria-pressed) : pas de 3D ni d'animation, typo
   agrandie et aérée, contrastes renforcés (CSS : :root[data-lecture="epuree"]).
   Choix gardé dans CE navigateur (localStorage, clé dédiée), suivi entre
   onglets. Posé dès l'évaluation du module : pas de flash animé au rechargement. */
const CLE_LECTURE = 'aube.lecture-epuree'
const lireLecture = () => { try { return localStorage.getItem(CLE_LECTURE) === '1' } catch { return false } }
let epuree = lireLecture()
const marquerLecture = () => { if (epuree) document.documentElement.dataset.lecture = 'epuree'; else delete document.documentElement.dataset.lecture }
marquerLecture()

/* ---------- Caméléon N4 : lecture adaptée au niveau (moteur déterministe) ----------
   Deux registres rédigés par produit (config pages.boutique.fiche.<id>.{debutant,expert}).
   Sans choix du visiteur, le moteur propose le registre d'après le produit
   (peau technique → expert) ; dès qu'il choisit (#niv-debutant / #niv-expert),
   ce choix vaut pour tous les produits, gardé dans CE navigateur. */
const CLE_NIVEAU = 'aube.niveau'
const NIVEAUX = ['debutant', 'expert']
const lireNiveau = () => { try { const v = localStorage.getItem(CLE_NIVEAU); return NIVEAUX.includes(v) ? v : null } catch { return null } }
let choixNiveau = lireNiveau()

const SCORE_MAX = 20, SEUIL_TECH = 12   // chaussettes ≈ 6,3 · vélo = 20 (plafonné)

function charger() {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 3000)
  return fetch('data/produits.json', { signal: ctrl.signal, cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => (Array.isArray(d) && ['chaussettes', 'velo'].every((id) => d.some((x) => x && x.id === id)) ? d.map(completerEn) : EMBARQUE))
    .catch(() => EMBARQUE)
    .finally(() => clearTimeout(t))
}

/* ---------- surcouche « en » des données servies ----------
   Le data/produits.json servi (admin, ou fichier déployé avant l'i18n) peut
   ne pas porter le bloc « en » : sans lui, localiser() rend le FR même en
   mode EN. On greffe alors, champ par champ, la traduction embarquée — mais
   SEULEMENT si le champ FR servi est identique à l'embarqué : un texte
   modifié par l'admin reste affiché tel quel plutôt qu'une traduction périmée.
   Un champ déjà traduit dans les données servies a toujours priorité. */
const memeValeur = (a, b) => JSON.stringify(a) === JSON.stringify(b)
function completerEn(p) {
  const ref = p && EMBARQUE.find((x) => x.id === p.id)
  if (!ref || !ref.en || typeof ref.en !== 'object') return p
  const servi = p.en && typeof p.en === 'object' && !Array.isArray(p.en) ? p.en : {}
  const en = {}
  for (const k of Object.keys(ref.en)) if (memeValeur(p[k], ref[k])) en[k] = ref.en[k]
  Object.assign(en, servi)
  return Object.keys(en).length ? { ...p, en } : p
}

/* ---------- analyse des signaux (identique à v1) ---------- */
function analyse(p) {
  const texte = p.description === p.designedFor ? (p.description || '') : (p.description || '') + ' ' + (p.designedFor || '')
  const s = {
    benefices: (p.benefices || []).length,
    fonctionnalites: (p.fonctionnalites || []).length,
    niveau: (p.niveau || []).join(' / '),
    poids: p.poids,
    variantes: p.nbVariantes,
    sports: (p.sports || []).length,
    mots: texte.split(/\s+/).filter(Boolean).length
  }
  let score = s.benefices * 2 + s.fonctionnalites * 2 + s.mots / 40
  if (/confirmé|expert|avancé/i.test(s.niveau)) score += 3
  if (/débutant|occasionnel/i.test(s.niveau)) score -= 2
  if (parseFloat(String(s.poids).replace(',', '.')) > 5) score += 2
  score = Math.max(0, Math.min(SCORE_MAX, score))
  s.score = Math.round(score * 10) / 10
  s.peau = score >= SEUIL_TECH ? 'technique' : 'chaleureuse'
  return s
}

/* ---------- nettoyage des libellés Decathlon bruts ----------
   casse (MAJUSCULES, « rs 100 »), virgules collées, décimales à la
   française, majuscule initiale, puis typo (espaces insécables). */
function propre(s, { initiale = false } = {}) {
  if (typeof s !== 'string') return s
  s = s.replace(/\s+,/g, ',').replace(/,\s*$/, '').replace(/[ \t]{2,}/g, ' ')
  const en = langueCourante() === 'en'
  if (!en) s = s.replace(/\bDEBUTANT\b/gi, 'débutant').replace(/\bCONFIRME\b/gi, 'confirmé')
  s = s.replace(/\brs (\d+)\b/gi, (m, d) => 'RS ' + d)
  if (s === s.toUpperCase() && s.length > 3) s = s.toLowerCase()
  // décimales : virgule + espace insécable en français, point en anglais
  if (en) s = s.replace(/(\d+)\.0%/g, '$1%')
  else {
    s = s.replace(/(\d+)\.0%/g, '$1\u00A0%').replace(/(\d+)\.(\d+)%/g, '$1,$2\u00A0%')
    s = s.replace(/(\d)\.(\d+)\s?kg\b/g, '$1,$2\u00A0kg')
  }
  s = s.trim()
  if (initiale && s) s = s.charAt(0).toUpperCase() + s.slice(1)
  return en ? s : typo(s)
}
const t = (s, o) => esc(propre(s, o))
const marque = (s) => (s && s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s || '')
const virgule = (v) => (langueCourante() === 'en' ? String(v) : String(v).replace('.', ','))
const note = (n) => virgule(Math.round(n * 10) / 10)
const fleche = '<svg class="btn-fleche" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7h9M7.5 3.5 11 7l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
/* coloris : boutons-bascules (aria-pressed), 1er actif par défaut ; un clic
   recolore le modèle 3D (vue.teindre). La teinte vient des données produit
   (Decathlon), pas de la palette du site. Libellé du coloris choisi annoncé
   (aria-live poli) et affiché à côté de l'étiquette. */
const hexSur = (h) => (typeof h === 'string' && /^#[0-9a-f]{3,8}$/i.test(h) ? h : '')
const coloris = (p) => (Array.isArray(p.couleurs) ? p.couleurs : []).filter((c) => c && typeof c === 'object')
function couleursHtml(p, etiquette) {
  const cs = coloris(p)
  const boutons = cs.map((c, i) =>
    `<button type="button" class="pastille" aria-pressed="${i === 0}" data-teinte="${esc(hexSur(c.hex))}" data-label="${esc(propre(c.label || ''))}" title="${esc(propre(c.label || ''))}">` +
    `<span class="pastille-disque" style="background:${esc(hexSur(c.hex) || 'var(--muted)')}" aria-hidden="true"></span><span class="sr">${esc(propre(c.label || ''))}</span></button>`).join('')
  const choisi = cs[0] ? esc(propre(cs[0].label || '')) : ''
  return `<div class="prod-ligne prod-couleurs" role="group" aria-label="${esc(typo(etiquette))}">` +
    `<span class="prod-etiquette">${esc(typo(etiquette))} <span class="prod-teinte" aria-live="polite">${choisi}</span></span>${boutons}</div>`
}
/* visuel local (public/produits/) si connu ; data-distant = repli si le fichier manque */
const distant = (url, loc) => (loc !== url ? ` data-distant="${esc(url)}"` : '')
const image = (url, alt, eager) => {
  if (typeof url !== 'string' || !url) return ''
  const loc = imageLocale(url)
  return `<img src="${esc(loc)}"${distant(url, loc)} alt="${esc(propre(alt || ''))}" width="640" height="640" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
}
/* repli local → distant, une seule fois (pas de boucle si le distant échoue aussi) ;
   écouteur en capture : 'error' ne remonte pas, et la CSP interdit onerror inline */
function repliDistant(e) {
  const img = e.target
  if (!(img instanceof HTMLImageElement) || !img.dataset.distant) return
  const url = img.dataset.distant
  delete img.dataset.distant
  img.src = url
}

/* ---------- robustesse données admin (data/produits.json) ----------
   avis / images / note peuvent manquer ou être mal typés : défauts sûrs.
   Lien produit : uniquement http(s) (bloque javascript:, data:…). */
const premiereImage = (p) => (Array.isArray(p.images) ? p.images.find((u) => typeof u === 'string' && u) : '') || ''
const lienSur = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u.trim()) ? u.trim() : '')
function avisHtml(p, T) {
  const n = Number(p.note), a = Number(p.avis)
  if (!Number.isFinite(n)) return ''
  const compte = Number.isFinite(a) && a > 0 ? ` · ${Math.round(a).toLocaleString(langueCourante() === 'en' ? 'en-GB' : 'fr-FR')} ${esc(typo(T.avis))}` : ''
  return `<p class="prod-avis"><strong>${note(Math.min(5, Math.max(0, n)))}</strong>/5${compte}</p>`
}
const ctaHtml = (p, T, cls) => {
  const u = lienSur(p.url)
  return u ? `<p class="prod-cta"><a class="${cls}" href="${esc(u)}" rel="noopener">${esc(typo(T.cta))} ${fleche}</a></p>` : ''
}

/* ---------- Caméléon N2 : guide des tailles + seconde vie ----------
   Textes : pages.boutique.tailles / secondeVie (config.js, FR + i18n.en).
   Libellés statiques en [data-t] (langue.js les retraduit) ; la réponse
   du guide est recalculée à chaque saisie et à chaque « aube:langue ».
   Interaction native : <input type=number>, radios, <output> poli. */
const TX = (k) => texte(k)
const lib = (k, balise = 'span', cls = '') =>
  `<${balise}${cls ? ` class="${cls}"` : ''} data-t="${k}">${esc(TX(k))}</${balise}>`
const remplir = (tpl, v) => String(tpl || '').replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m))

function guideHtml(id) {
  const B = 'pages.boutique.tailles'
  const G = lire(CONFIG, `${B}.${id}`)
  if (!G) return ''
  let champs = ''
  if (id === 'chaussettes') {
    const choix = (G.choix || []).map((c, i) =>
      `<label class="guide-pilule"><input type="radio" name="guide-seances" value="${i}"${i === 1 ? ' checked' : ''}>${lib(`${B}.chaussettes.choix.${i}`)}</label>`).join('')
    champs = `<label class="guide-champ">${lib(`${B}.chaussettes.pointure`, 'span', 'guide-libelle')}
        <input class="guide-saisie" type="number" name="guide-valeur" inputmode="decimal" min="20" max="50" step="0.5" placeholder="42" autocomplete="off"></label>
      <fieldset class="guide-choix"><legend class="guide-libelle" data-t="${B}.chaussettes.seances">${esc(TX(`${B}.chaussettes.seances`))}</legend><div class="guide-pilules">${choix}</div></fieldset>`
  } else if (id === 'velo') {
    champs = `<label class="guide-champ">${lib(`${B}.velo.hauteur`, 'span', 'guide-libelle')}
        <input class="guide-saisie" type="number" name="guide-valeur" inputmode="numeric" min="120" max="220" step="1" placeholder="175" autocomplete="off"></label>`
  } else return ''
  return `<div class="guide" data-guide="${id}" role="group" aria-labelledby="guide-titre-${id}">
    <span class="prod-etiquette" id="guide-titre-${id}" data-t="${B}.etiquette">${esc(TX(`${B}.etiquette`))}</span>
    <div class="guide-champs">${champs}</div>
    <output class="guide-reponse" aria-live="polite"></output>
  </div>`
}

/* calcul pur : { taille, lignes[] } ou { lignes } (invite / hors grille) */
function recommander(id, valeur, seances) {
  const B = `pages.boutique.tailles.${id}`
  const G = lire(CONFIG, B) || {}
  const grille = Array.isArray(G.grille) ? G.grille : []
  if (!Number.isFinite(valeur)) return { lignes: [TX(`${B}.invite`)] }
  if (id === 'chaussettes') {
    const v = Math.ceil(valeur)               // demi-pointure → taille au-dessus
    const i = grille.findIndex((g) => v >= g.min && v <= g.max)
    if (i < 0) return { lignes: [TX(`${B}.hors`)] }
    const g = grille[i]
    const lignes = []
    if (v === g.max && i < grille.length - 1) lignes.push(TX(`${B}.limite`))
    lignes.push(TX(`${B}.lots.${Math.min(2, Math.max(0, seances | 0))}`), TX(`${B}.resistance`))
    return { taille: remplir(TX(`${B}.taille`), { t: `${g.min}–${g.max}` }), lignes }
  }
  if (id === 'velo') {
    const i = grille.findIndex((g, k) => valeur >= g.min && (valeur < g.max || (k === grille.length - 1 && valeur <= g.max)))
    if (i < 0) return { lignes: [TX(`${B}.hors`)] }
    const g = grille[i]
    const lignes = [remplir(TX(`${B}.cintre`), { n: g.cintre })]
    const proche = (i > 0 && valeur - g.min < 2) || (i < grille.length - 1 && g.max - valeur <= 2)
    if (proche) lignes.push(TX(`${B}.entre`))
    lignes.push(TX('pages.boutique.tailles.indicatif'))
    return { taille: remplir(TX(`${B}.taille`), { t: g.t }), lignes }
  }
  return { lignes: [] }
}

/* écrit la réponse en DOM (textContent, jamais innerHTML de saisie) */
function majGuide(guide) {
  const id = guide.dataset.guide
  const brut = guide.querySelector('[name="guide-valeur"]')?.value.replace(',', '.') || ''
  const valeur = brut === '' ? NaN : Number(brut)
  const seances = Number(guide.querySelector('[name="guide-seances"]:checked')?.value ?? 1)
  const r = recommander(id, valeur, seances)
  const out = guide.querySelector('.guide-reponse')
  const cle = JSON.stringify(r)
  if (out.dataset.cle === cle) return
  out.dataset.cle = cle
  out.classList.toggle('guide-reponse--ok', !!r.taille)
  out.replaceChildren()
  if (r.taille) { const s = document.createElement('strong'); s.className = 'guide-taille'; s.textContent = r.taille; out.append(s) }
  r.lignes.forEach((l) => { const p = document.createElement('span'); p.className = 'guide-ligne'; p.textContent = l; out.append(p) })
}

function secondeVieHtml(id) {
  const B = 'pages.boutique.secondeVie'
  const items = lire(CONFIG, `${B}.${id}`)
  if (!Array.isArray(items) || !items.length) return ''
  const lis = items.map((_, i) =>
    `<li>${lib(`${B}.${id}.${i}.titre`, 'h4')}${lib(`${B}.${id}.${i}.texte`, 'p')}</li>`).join('')
  return `<section class="seconde-vie" aria-labelledby="sv-titre-${id}">
      <h3 class="prod-h3" id="sv-titre-${id}" data-t="${B}.titre">${esc(TX(`${B}.titre`))}</h3>
      <ul class="sv-liste">${lis}</ul></section>`
}

/* registres débutant / expert : les deux sont posés, un seul visible (hidden) ;
   la bascule n'a rien à re-rendre (focus et position de lecture conservés) */
function niveauHtml(id) {
  const B = `pages.boutique.fiche.${id}`
  const F = lire(CONFIG, B)
  if (!F || !F.debutant || !F.expert) return ''
  const points = (F.debutant.points || []).map((_, i) => `<li>${lib(`${B}.debutant.points.${i}`)}</li>`).join('')
  const lignes = (F.expert.lignes || []).map((_, i) =>
    `<div class="niv-ligne">${lib(`${B}.expert.lignes.${i}.k`, 'dt')}${lib(`${B}.expert.lignes.${i}.v`, 'dd')}</div>`).join('')
  return `<section class="niv" id="niv-bloc" data-produit="${id}">
    <div class="niv-registre" data-registre="debutant">
      <h3 class="niv-titre" id="niv-titre-debutant" data-t="${B}.debutant.titre">${esc(TX(`${B}.debutant.titre`))}</h3>
      <ul class="niv-points">${points}</ul>
      ${lib(`${B}.debutant.conseil`, 'p', 'niv-conseil')}
    </div>
    <div class="niv-registre" data-registre="expert" hidden>
      <h3 class="niv-titre" id="niv-titre-expert" data-t="${B}.expert.titre">${esc(TX(`${B}.expert.titre`))}</h3>
      <dl class="niv-specs">${lignes}</dl>
      ${lib(`${B}.expert.note`, 'p', 'niv-note')}
    </div>
    <p class="niv-source" id="niv-source"></p>
  </section>`
}

/* ---------- peau CHALEUREUSE (produit simple) ---------- */
function rendChaleureuse(p, T) {
  const benefices = (p.benefices || []).map((b, i) =>
    `<li><span class="prod-num">${String(i + 1).padStart(2, '0')}</span><div><h4>${t(b.label, { initiale: true })}</h4><p>${t(b.valeur)}</p></div></li>`).join('')
  const entretien = (p.entretien || []).map((e) => `<li>${t(e)}</li>`).join('')
  return `<article class="prod prod--simple">
  <div class="cadre prod-une">
    <figure class="prod-media">${image(premiereImage(p), p.label, true)}
      <figcaption class="prod-sports">${(p.sports || []).map((x) => t(x)).join(' · ')}</figcaption></figure>
    <div class="prod-info">
      <p class="kicker">${t(marque(p.marque))} · ${t(p.categorie || '')}</p>
      <h2 class="prod-titre">${t(p.label, { initiale: true })}</h2>
      ${avisHtml(p, T)}
      <p class="prod-accroche">${t(p.catchline)}</p>
      ${niveauHtml(p.id)}
      <p class="prod-ligne"><span class="prod-etiquette">${esc(typo(T.pour))}</span> ${t(p.designedFor)}</p>
      ${couleursHtml(p, T.couleur)}
      ${guideHtml(p.id)}
      ${ctaHtml(p, T, 'btn')}
    </div>
  </div>
  <div class="cadre prod-suite">
    <h3 class="prod-h3">${esc(typo(T.aime))}</h3>
    <ol class="prod-benefices">${benefices}</ol>
    <div class="prod-duo">
      <div><h3 class="prod-h3">${esc(typo(T.matiere))}</h3><p class="prod-compo">${t(p.composition)}</p></div>
      <div><h3 class="prod-h3">${esc(typo(T.durent))}</h3><ul class="prod-liste">${entretien}</ul></div>
    </div>
    ${p.tests ? `<p class="prod-tests">${t(suspendu(p.tests))}</p>` : ''}
    ${secondeVieHtml(p.id)}
  </div>
</article>`
}

/* ---------- peau TECHNIQUE (produit expert) ---------- */
function rendTechnique(p, T) {
  const specs = (p.benefices || []).map((b) => `<tr><th scope="row">${t(b.label, { initiale: true })}</th><td>${t(b.valeur)}</td></tr>`).join('')
  const fonctions = (p.fonctionnalites || []).map((f) =>
    `<div class="prod-fonction"><h4>${t(f.titre, { initiale: true })}</h4><p>${t(f.valeur)}</p></div>`).join('')
  return `<article class="prod prod--tech">
  <div class="cadre prod-une">
    <figure class="prod-media">${image(premiereImage(p), p.label, true)}
      <figcaption class="prod-badges"><span>${esc(typo(T.niveau))} ${t((p.niveau || [])[0] || '')}</span>${p.poids ? `<span>${t(p.poids)}</span>` : ''}</figcaption></figure>
    <div class="prod-info">
      <p class="kicker">${t(p.marque)} · ${t(p.categorie || '')}</p>
      <h2 class="prod-titre">${t(p.label, { initiale: true })}</h2>
      ${avisHtml(p, T)}
      <p class="prod-accroche">${t(p.catchline)}</p>
      ${niveauHtml(p.id)}
      <table class="specs"><caption>${esc(typo(T.fiche))}</caption>${specs}</table>
      ${couleursHtml(p, T.couleur)}
      ${guideHtml(p.id)}
      ${ctaHtml(p, T, 'btn btn--clair')}
    </div>
  </div>
  <div class="cadre prod-suite">
    <h3 class="prod-h3">${esc(typo(T.conception))}</h3>
    <div class="prod-fonctions">${fonctions}</div>
    <div class="prod-duo">
      <div><h3 class="prod-h3">${esc(typo(T.labo))}</h3>
        <div class="terminal"><div class="t-head"><span class="t-dot"></span><span class="t-dot"></span><span class="t-dot"></span>&nbsp;validation.lab</div><pre>${esc(suspendu(p.tests || ''))}</pre></div></div>
      <div>${p.maintenance ? `<h3 class="prod-h3">${esc(typo(T.entretien))}</h3><p class="prod-maintenance">${t(p.maintenance)}</p>` : ''}
        <table class="specs"><caption>${esc(typo(T.donnees))}</caption>
          <tr><th scope="row">${esc(typo(T.poids))}</th><td>${t(p.poids)}</td></tr>
          <tr><th scope="row">${esc(typo(T.variantes))}</th><td>${p.nbVariantes} ${esc(typo(p.nbVariantes > 1 ? T.modeles : T.modele))}</td></tr>
          <tr><th scope="row">${esc(typo(T.univers))}</th><td>${esc((p.sports || []).join(' · '))}</td></tr>
          <tr><th scope="row">${esc(typo(T.composition))}</th><td>${t(p.composition)}</td></tr></table></div>
    </div>
    ${secondeVieHtml(p.id)}
  </div>
</article>`
}

function rendSignaux(s, P, p) {
  const S = P.signaux
  const lignes = [
    [S.benefices, s.benefices], [S.fonctionnalites, s.fonctionnalites], [S.niveau, propre((p && Array.isArray(p.niveau) ? p.niveau.join(' / ') : s.niveau) || '—')],
    [S.poids, propre(String(s.poids || '—'))], [S.variantes, s.variantes], [S.sports, s.sports]
  ].map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')
  const tech = s.peau === 'technique'
  return `<div class="signaux-verdict">
    <p class="kicker">${esc(S.peau)}</p>
    <p class="signaux-peau signaux-peau--${tech ? 'tech' : 'simple'}">${esc(P.peaux[s.peau] || s.peau)}</p>
    <div class="jauge" role="img" aria-label="${esc(typo(`${S.score}${langueCourante() === 'en' ? '' : ' '}: ${virgule(s.score)} ${S.sur} ${SCORE_MAX}, ${S.seuil} ${SEUIL_TECH}`))}">
      <span class="jauge-plein" style="--v:${(s.score / SCORE_MAX).toFixed(3)}"></span>
      <span class="jauge-seuil" style="--s:${(SEUIL_TECH / SCORE_MAX).toFixed(3)}"></span>
    </div>
    <p class="jauge-legende"><span>${esc(S.score)} <strong>${virgule(s.score)}</strong>/${SCORE_MAX}</span><span>${esc(S.seuil)} ${SEUIL_TECH}</span></p>
  </div>
  <table class="specs specs--papier">${lignes}</table>`
}

demarrerPage(() => {
  // textes de page dans la langue courante (FR + i18n.en), relus à chaque bascule
  let P = texteObjet('pages.boutique')
  let PRODUITS = EMBARQUE
  let courant = null
  let minuteur = null
  const root = document.getElementById('produit-root')
  const signaux = document.getElementById('signals')
  const sw = { chaussettes: document.getElementById('sw-chaussettes'), velo: document.getElementById('sw-velo') }
  const seg = sw.chaussettes.parentElement
  document.addEventListener('error', repliDistant, true)   // visuels : local, sinon distant
  const pouce = seg.querySelector('.seg-pouce')
  let vue3d = null, guet3d = null, teinte = null   // teinte = hex du coloris choisi (fiche courante)
  const V = () => P.vue3d || {}

  /* entoure la photo d'un cadre ; au 1er passage dans le viewport, monte le
     modèle par-dessus (fondu croisé). Bouton Photo ⇄ 3D. Sans WebGL / module
     introuvable : rien ne change, la photo reste. */
  function retirer3d() {
    if (vue3d) { vue3d.detruire(); vue3d = null }
    if (guet3d) { guet3d.disconnect(); guet3d = null }
    root.querySelector('.vue3d-bascule')?.remove()
    const cadre = root.querySelector('.vue3d')
    const img = cadre?.querySelector('img')
    if (img) { cadre.replaceWith(img); img.style.opacity = '' } else cadre?.remove()
  }
  function brancher3d(id) {
    retirer3d()
    const img = root.querySelector('.prod-media img')
    if (!webgl || epuree || !img || !('IntersectionObserver' in window)) return
    const cadre = document.createElement('div')
    cadre.className = 'vue3d'
    cadre.tabIndex = 0
    cadre.setAttribute('role', 'img')
    cadre.setAttribute('aria-label', `${V().label || 'Modèle 3D'} : ${img.alt}. ${V().aide || ''}`)
    img.replaceWith(cadre)
    cadre.appendChild(img)
    const aide = document.createElement('span')
    aide.className = 'vue3d-aide'; aide.setAttribute('aria-hidden', 'true')
    aide.textContent = V().aide || ''
    const bascule = document.createElement('button')
    bascule.type = 'button'; bascule.className = 'vue3d-bascule'; bascule.hidden = true
    bascule.setAttribute('aria-pressed', 'false')
    bascule.textContent = V().photo || 'Photo'
    bascule.addEventListener('click', () => {
      const photo = cadre.classList.toggle('vue3d-photo')
      bascule.setAttribute('aria-pressed', String(photo))
      bascule.textContent = photo ? (V().modele || '3D') : (V().photo || 'Photo')
    })
    cadre.after(bascule)
    cadre.append(aide)
    guet3d = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      guet3d.disconnect(); guet3d = null
      charger3d().then((m) => {
        if (courant !== id || !cadre.isConnected) return
        vue3d = m.monterVue(cadre, id, {
          reduit, teinte,
          surPret: () => { cadre.classList.add('vue3d-pret'); bascule.hidden = false },
          surEchec: () => { cadre.classList.remove('vue3d-pret'); bascule.hidden = true; vue3d = null }
        })
      }).catch(() => {})   // module 3D indisponible : la photo suffit
    }, { rootMargin: '200px' })
    guet3d.observe(cadre)
  }

  /* le pouce du segment glisse vers l'option active ; une transition CSS
     repart de la position affichée, donc un double clic rapide s'inverse
     en douceur (interruptible) */
  function placerPouce() {
    const b = sw[courant]
    if (!b || !pouce) return
    pouce.style.width = b.offsetWidth + 'px'
    pouce.style.transform = `translateX(${b.offsetLeft}px)`
  }

  function affiche(id, immediat = false) {
    const brut = PRODUITS.find((x) => x.id === id)
    if (!brut) return
    courant = id
    const s = analyse(brut)          // le score se calcule sur les données FRANÇAISES (même peau en EN)
    const p = localiser(brut)        // le rendu, lui, suit la langue (surcouche « en » des données)
    const tech = s.peau === 'technique'
    const html = tech ? rendTechnique(p, P.tech) : rendChaleureuse(p, P.simple)
    const pose = () => {
      if (vue3d) { vue3d.detruire(); vue3d = null }
      root.innerHTML = html
      root.querySelectorAll('.guide').forEach(majGuide)
      teinte = root.querySelector('.pastille')?.dataset.teinte || null
      brancher3d(id)
      root.dataset.peau = tech ? 'tech' : 'simple'
      root.dataset.ton = tech ? 'sombre' : 'clair'
      root.classList.toggle('sombre', tech)
      root.classList.remove('mue')
      appliquerNiveau(false)
      rafraichirTon()
    }
    if (minuteur) { clearTimeout(minuteur); minuteur = null }   // le dernier clic gagne
    if (!root.dataset.peau || reduit || epuree || immediat) pose()                     // 1er rendu : synchrone, sans CLS
    else { root.classList.add('mue'); minuteur = setTimeout(() => { minuteur = null; pose() }, 240) }
    Object.keys(sw).forEach((k) => sw[k].setAttribute('aria-pressed', String(k === id)))
    placerPouce()
    signaux.innerHTML = rendSignaux(s, P, p)
    proposeNiveau = tech ? 'expert' : 'debutant'
    niveauDecathlon = propre((p.niveau || [])[0] || '')
    appliquerNiveau(false)
    chargerAvis(id)
  }

  /* ---------- N4 : niveau de lecture (bascule d'en-tête, persistée) ---------- */
  let proposeNiveau = 'debutant', niveauDecathlon = ''
  const nivSeg = document.getElementById('niv-choix')
  const nivBoutons = { debutant: document.getElementById('niv-debutant'), expert: document.getElementById('niv-expert') }
  const nivPouce = nivSeg?.querySelector('.seg-pouce')
  const niveauEffectif = () => choixNiveau || proposeNiveau
  function placerPouceNiveau() {
    const b = nivBoutons[niveauEffectif()]
    if (!b || !nivPouce) return
    nivPouce.style.width = b.offsetWidth + 'px'
    nivPouce.style.transform = `translateX(${b.offsetLeft}px)`
  }
  /* registre visible + phrase « pourquoi ce registre » ; changé = le visiteur a
     basculé (re-classe aussi les avis : le bonus « votre niveau » bouge) */
  function appliquerNiveau(change) {
    const n = niveauEffectif()
    Object.entries(nivBoutons).forEach(([k, b]) => b?.setAttribute('aria-pressed', String(k === n)))
    placerPouceNiveau()
    const bloc = root.querySelector('#niv-bloc')
    if (bloc) {
      bloc.dataset.niveau = n
      bloc.querySelectorAll('.niv-registre').forEach((r) => { r.hidden = r.dataset.registre !== n })
      const src = bloc.querySelector('#niv-source')
      const r = TX(`pages.boutique.niveau.registres.${n}`)
      const phrase = choixNiveau
        ? remplir(TX('pages.boutique.niveau.choisi'), { r })
        : remplir(TX('pages.boutique.niveau.auto'), { r, n: niveauDecathlon || '—' })
      if (src && src.textContent !== phrase) src.textContent = phrase
    }
    if (change) rendreAvis(true)
  }
  function choisirNiveau(n, garder) {
    if (!NIVEAUX.includes(n)) return
    const avant = niveauEffectif()
    choixNiveau = n
    if (garder) { try { localStorage.setItem(CLE_NIVEAU, n) } catch { /* stockage indisponible : choix pour cette page */ } }
    appliquerNiveau(avant !== n || garder)
  }
  Object.values(nivBoutons).forEach((b) => b?.addEventListener('click', () => choisirNiveau(b.dataset.niveau, true)))
  addEventListener('storage', (e) => {
    if (e.key !== CLE_NIVEAU && e.key !== null) return
    const v = lireNiveau()
    if (v === choixNiveau) return
    choixNiveau = v
    appliquerNiveau(true)
  })

  /* ---------- N4 : tri intelligent des avis (lib/moteur-avis.js) ----------
     Analyse sur le texte français (canonique), affichage dans la langue
     courante. Filtres cumulables + ordre ; la liste se ré-ordonne en
     glissant (FLIP, part de la position affichée : interruptible). */
  const A = 'pages.boutique.avis'
  const F = { note: 'tout', terrain: false, niveau: false, theme: null, ordre: 'utilite' }
  let AVIS = [], avisId = null
  const triListe = document.getElementById('tri-liste')
  const triCompte = document.getElementById('tri-compte')
  const triVide = document.getElementById('tri-vide')
  const triThemes = document.getElementById('tri-themes')
  const triNote = document.getElementById('tri-note')
  const triTerrain = document.getElementById('tri-terrain')
  const triNiveau = document.getElementById('tri-niveau')
  const triOrdre = document.getElementById('tri-ordre')
  const presse = (b, on) => b?.setAttribute('aria-pressed', String(!!on))
  function chargerAvis(id) {
    if (!triListe || id === avisId) return
    avisId = id
    AVIS = analyser(lire(CONFIG, `${A}.liste.${id}`), id)
    F.theme = null
    rendreThemes()
    rendreAvis(false)
  }
  function rendreThemes() {
    if (!triThemes) return
    const groupe = document.getElementById('tri-themes-groupe')
    const th = compterThemes(AVIS, avisId)
    if (groupe) groupe.hidden = !th.length
    triThemes.replaceChildren(...th.map(([k, n]) => {
      const b = document.createElement('button')
      b.type = 'button'; b.className = 'tri-puce'; b.dataset.theme = k
      b.setAttribute('aria-pressed', String(F.theme === k))
      const l = document.createElement('span'); l.textContent = TX(`${A}.sujets.${k}`)
      const c = document.createElement('span'); c.className = 'tri-n'; c.textContent = n
      b.append(l, ' ', c)
      return b
    }))
  }
  const dateAvis = (d) => {
    const m = /^(\d{4})-(\d{2})/.exec(d || '')
    if (!m) return ''
    try { return new Intl.DateTimeFormat(langueCourante() === 'en' ? 'en-GB' : 'fr-FR', { month: 'long', year: 'numeric' }).format(new Date(+m[1], +m[2] - 1, 1)) } catch { return d }
  }
  function carteAvis({ a, score, raisons }) {
    const li = document.createElement('li')
    li.className = 'avis'
    li.dataset.k = String(a.i)
    const tete = document.createElement('div'); tete.className = 'avis-tete'
    const et = document.createElement('span'); et.className = 'avis-etoiles'
    et.setAttribute('role', 'img'); et.setAttribute('aria-label', remplir(TX(`${A}.etoiles`), { n: a.note }))
    for (let k = 1; k <= 5; k++) { const s = document.createElement('span'); s.setAttribute('aria-hidden', 'true'); s.textContent = '★'; if (k > a.note) s.className = 'avis-etoile-vide'; et.append(s) }
    const qui = document.createElement('span'); qui.className = 'avis-qui'
    const nom = document.createElement('strong'); nom.textContent = a.auteur || ''
    nom.lang = 'fr'; nom.translate = false   // prénom (nom propre) : ni traduit ni compté comme texte à traduire
    const meta = document.createElement('span'); meta.className = 'avis-meta'
    meta.textContent = [TX(`${A}.niveaux.${a.niveau}`), dateAvis(a.date)].filter(Boolean).join(' · ')
    qui.append(nom, meta)
    const sc = document.createElement('span'); sc.className = 'avis-score'
    sc.textContent = remplir(TX(`${A}.utilite`), { n: score })
    tete.append(et, qui, sc)
    const p = document.createElement('p'); p.className = 'avis-texte'
    p.textContent = TX(`${A}.liste.${avisId}.${a.i}.texte`) || a.texte
    li.append(tete, p)
    if (raisons.length) {
      const ul = document.createElement('ul'); ul.className = 'avis-raisons'
      raisons.forEach(([k, n]) => { const r = document.createElement('li'); r.dataset.raison = k; r.textContent = remplir(TX(`${A}.raisons.${k}`), { n }); ul.append(r) })
      li.append(ul)
    }
    return li
  }
  function rendreAvis(anime) {
    if (!triListe) return
    const n = niveauEffectif()
    presse(triTerrain, F.terrain); presse(triNiveau, F.niveau)
    if (triNiveau) triNiveau.textContent = TX(`${A}.monNiveau.${n}`)
    triNote?.querySelectorAll('[data-note]').forEach((b) => presse(b, b.dataset.note === F.note))
    triThemes?.querySelectorAll('[data-theme]').forEach((b) => presse(b, b.dataset.theme === F.theme))
    if (triOrdre && triOrdre.value !== F.ordre) triOrdre.value = F.ordre
    const res = trier(AVIS, F, n)
    const glisse = anime && !reduit && !epuree
    const avant = new Map()
    if (glisse) triListe.querySelectorAll('.avis').forEach((li) => avant.set(li.dataset.k, li.getBoundingClientRect().top))
    triListe.replaceChildren(...res.map(carteAvis))
    triVide.hidden = res.length > 0
    const compte = remplir(TX(`${A}.compte`), { n: res.length, total: AVIS.length, o: TX(`${A}.ordres.${F.ordre}`).toLowerCase() })
    if (triCompte.textContent !== compte) triCompte.textContent = compte
    if (!glisse) return
    const cartes = [...triListe.children]
    cartes.forEach((li) => {
      const y0 = avant.get(li.dataset.k)
      if (y0 === undefined) { li.classList.add('avis--entre'); return }
      const dy = y0 - li.getBoundingClientRect().top
      if (Math.abs(dy) < 1) return
      li.style.transition = 'none'
      li.style.transform = `translateY(${dy}px)`
    })
    void triListe.offsetHeight   // pose l'écart, puis le ressort ramène chaque carte
    cartes.forEach((li) => { if (li.style.transform) { li.style.transition = ''; li.style.transform = '' } })
  }
  triNote?.addEventListener('click', (e) => { const b = e.target.closest?.('[data-note]'); if (b) { F.note = b.dataset.note; rendreAvis(true) } })
  triTerrain?.addEventListener('click', () => { F.terrain = !F.terrain; rendreAvis(true) })
  triNiveau?.addEventListener('click', () => { F.niveau = !F.niveau; rendreAvis(true) })
  triThemes?.addEventListener('click', (e) => { const b = e.target.closest?.('[data-theme]'); if (b) { F.theme = F.theme === b.dataset.theme ? null : b.dataset.theme; rendreAvis(true) } })
  triOrdre?.addEventListener('change', () => { F.ordre = triOrdre.value; rendreAvis(true) })
  document.getElementById('tri-reinit')?.addEventListener('click', () => {
    Object.assign(F, { note: 'tout', terrain: false, niveau: false, theme: null })
    rendreAvis(true)
    triNote?.querySelector('[data-note="tout"]')?.focus()
  })
  document.addEventListener('aube:langue', () => { appliquerNiveau(false); rendreThemes(); rendreAvis(false) })

  /* coloris : délégation (la fiche est re-rendue à chaque bascule produit) */
  root.addEventListener('click', (e) => {
    const b = e.target.closest?.('.pastille')
    if (!b || !root.contains(b)) return
    const groupe = b.closest('.prod-couleurs')
    groupe.querySelectorAll('.pastille').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
    const lib = groupe.querySelector('.prod-teinte')
    if (lib && lib.textContent !== b.dataset.label) lib.textContent = b.dataset.label || ''
    teinte = b.dataset.teinte || null
    if (teinte) vue3d?.teindre?.(teinte)
  })
  /* guide des tailles : réponse à chaque frappe (pas de bouton « valider ») */
  const surSaisie = (e) => { const g = e.target.closest?.('.guide'); if (g && root.contains(g)) majGuide(g) }
  root.addEventListener('input', surSaisie)
  root.addEventListener('change', surSaisie)
  /* bascule FR | EN : fiche + signaux re-rendus dans la nouvelle langue, sur place
     (sans fondu) ; la saisie du guide des tailles et le coloris choisi sont gardés */
  document.addEventListener('aube:langue', () => {
    P = texteObjet('pages.boutique')
    if (!courant) return
    const saisie = root.querySelector('.guide-saisie')?.value || ''
    const seance = root.querySelector('[name="guide-seances"]:checked')?.value
    const pastille = [...root.querySelectorAll('.pastille')].findIndex((b) => b.getAttribute('aria-pressed') === 'true')
    affiche(courant, true)
    const g = root.querySelector('.guide')
    if (g) {
      const champ = g.querySelector('.guide-saisie'); if (champ) champ.value = saisie
      if (seance != null) { const r = g.querySelector(`[name="guide-seances"][value="${seance}"]`); if (r) r.checked = true }
      majGuide(g)
    }
    if (pastille > 0) root.querySelectorAll('.pastille')[pastille]?.click()
  })
  /* lecture épurée : la bascule garde le focus (rien n'est re-rendu autour) */
  const lecture = document.getElementById('lecture-epuree')
  function appliquerLecture(on, garder) {
    epuree = on
    marquerLecture()
    lecture?.setAttribute('aria-pressed', String(on))
    if (garder) { try { on ? localStorage.setItem(CLE_LECTURE, '1') : localStorage.removeItem(CLE_LECTURE) } catch { /* stockage indisponible : effet limité à la page */ } }
    if (on) retirer3d()
    else if (courant && !root.querySelector('.vue3d')) brancher3d(courant)
  }
  lecture?.addEventListener('click', () => appliquerLecture(!epuree, true))
  addEventListener('storage', (e) => { if (e.key === CLE_LECTURE || e.key === null) { const v = lireLecture(); if (v !== epuree) appliquerLecture(v, false) } })
  lecture?.setAttribute('aria-pressed', String(epuree))
  sw.chaussettes.addEventListener('click', () => affiche('chaussettes'))
  sw.velo.addEventListener('click', () => affiche('velo'))
  PRODUITS.forEach((prod) => {
    const v = document.getElementById('img-' + prod.id)
    const src = premiereImage(prod)
    if (v && src) {
      const loc = imageLocale(src)
      if (loc !== src) v.dataset.distant = src
      v.src = loc; v.hidden = false
    }
  })
  affiche('chaussettes')
  requestAnimationFrame(() => { seg.classList.add('pret'); nivSeg?.classList.add('pret') })   // pas d'animation des pouces au chargement
  addEventListener('resize', () => { placerPouce(); placerPouceNiveau() })
  document.fonts?.ready?.then(() => { placerPouce(); placerPouceNiveau() })
  charger().then((d) => {
    if (d === PRODUITS || JSON.stringify(d) === JSON.stringify(PRODUITS)) return
    PRODUITS = d
    affiche(courant || 'chaussettes')
  })
})
