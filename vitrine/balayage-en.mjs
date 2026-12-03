// Balayage EN : parcourt les 11 pages en anglais (choix visiteur, localStorage
// aube.langue = 'en') et relève TOUT texte visible resté en français —
// nœuds texte, title / aria-label / placeholder / alt / value de bouton,
// titre d'onglet, meta description — y compris les contenus injectés
// (quiz servi par data/quiz.json, fiches produits, verrous + indices +
// explications servis par api/verrou.php, messages d'erreur serveur,
// espace joueur connecté).
// Heuristique : lettres accentuées françaises OU mots-outils français
// (le, la, des, votre…), après retrait des noms propres (LIBRES).
//
// Module : import { balayer } (test-i18n-js.mjs, garde permanent).
// Autonome : node balayage-en.mjs [BASE] [--json fichier] [--captures dossier]
//   BASE défaut = banc local (php -S :8093, prérequis npm run build).
//   ex. preuve post-déploiement : node balayage-en.mjs https://aremond.ovh/ndi2026/ --captures ../shots-i18n
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const ICI = new URL('./', import.meta.url).pathname

/* noms propres et termes acceptés tels quels en anglais (retirés avant le test) */
export const LIBRES = [
  /(La )?Nuit de l[’']Info/gi, /Les guignols de l[’']info/gi, /IUT du Littoral C[ôo]te d[’']Opale/gi, /Littoral C[ôo]te d[’']Opale/gi,
  /C[ôo]te d[’']Opale/gi, /\bAUBE\b/g, /Aube Rouge/g, /\bAube\b/g, /\bCalais\b/g, /\bMulhouse\b/g,
  /\bDecathlon\b/gi, /\bArtengo\b/gi, /\bVan Rysel\b/gi, /\bRollerblade\b/gi, /\bMicroshift Acolyte\b/gi, /\bTRP Spyre\b/gi, /\bRockrider\b/gi, /\bTriban\b/gi,
  /\bGetlink\b/g, /\bEurotunnel\b/g, /\bOthila\b/g, /\bAman\b/g,
  /\bThibault\b/g, /\bFrappart\b/g, /\bElla\b/g, /\bMahieu\b/g, /\bAdrien\b/g, /\bRemond\b/g, /\bFlorian\b/g, /\bSenicourt\b/g,
  /\bOrange\b/g, /\bfr\b/g, /\bFR\b/g, /\bAEIC\b/g, /\baremond\.ovh\S*/g, /\S+@\S+/g,
  /https?:\/\/\S+/g, /\b[\w-]+\.(html|json|php|js|txt|log|pcap)\b/g,
  /\bLUNE-NOIRE\b/gi, /\blune-noire\b/gi, /\bAUBE_K0\b/g,
  /\bFraunces\b/g, /\bLe Havre\b/g, /\bCoquelles\b/g, /\bFolkestone\b/g,
  /Race For Water/g, /\bSI4P\b/g, /\bLCO\b/g
]
const ACCENTS = /[àâäçéèêëîïôöùûüÿœæÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸŒÆ]/
const MOTS = /\b(le|la|les|des|du|une|est|et|pour|avec|dans|sur|pas|votre|vos|nous|vous|au|aux|ce|cette|ces|qui|que|mais|sans|leur|sont|chaque|tout|toute|tous|plus|très|ou|où|il|elle|un|de|d’|l’|qu’|n’|c’|j’)\b/i

export function estFrancais(brut) {
  let s = String(brut || '').replace(/\s+/g, ' ').trim()
  for (const r of LIBRES) s = s.replace(r, ' ')
  s = s.replace(/\s+/g, ' ').trim()
  if (!/\p{L}{2,}/u.test(s)) return false
  if (ACCENTS.test(s)) return true
  // apostrophes françaises collées (l’équipe, d’un) + mots-outils
  if (/\b[ldnjcqs][’'](?=\p{L})/iu.test(s)) return true
  return MOTS.test(s.replace(/[’']/g, ' ')) && !/^[A-Z0-9 ._:\-·/]+$/.test(s)
}

/* relevé de la page courante (exécuté dans le navigateur) */
function releverDansPage() {
  const vus = []
  const visible = (el) => {
    if (!el || !el.isConnected) return false
    // texte explicitement marqué français (ex. bouton « FR, français » lang="fr") : légitime
    const l = el.closest('[lang]')
    if (l && l !== document.documentElement && /^fr\b/i.test(l.getAttribute('lang'))) return false
    if (el.closest('[hidden], template, noscript, script, style')) return false
    if (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true })) {
      // lecteurs d'écran : texte .sr / .sr-only (clip) reste lu → compté
      return !!el.closest('.sr, .sr-only, .visually-hidden')
    }
    return true
  }
  const ou = (el) => {
    const parts = []
    for (let n = el; n && n !== document.body && parts.length < 3; n = n.parentElement) {
      parts.unshift(n.tagName.toLowerCase() + (n.id ? '#' + n.id : n.classList[0] ? '.' + n.classList[0] : ''))
    }
    return parts.join('>')
  }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    const v = t.nodeValue.trim()
    if (v && visible(t.parentElement)) vus.push({ texte: v, ou: ou(t.parentElement) })
  }
  for (const el of document.querySelectorAll('[title], [aria-label], [placeholder], [alt], input[type=submit][value], input[type=button][value]')) {
    if (!visible(el) && !el.closest('.sr, .sr-only')) {
      // attribut d'un élément masqué : ignoré (pas exposé)
      continue
    }
    for (const a of ['title', 'aria-label', 'placeholder', 'alt', 'value']) {
      if (a === 'value' && el.tagName !== 'INPUT') continue
      const v = el.getAttribute(a)
      if (v && v.trim()) vus.push({ texte: v.trim(), ou: `${ou(el)}@${a}` })
    }
  }
  vus.push({ texte: document.title, ou: 'document.title' })
  const d = document.querySelector('meta[name="description"]')
  if (d) vus.push({ texte: d.content, ou: 'meta[description]' })
  return vus
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms))

/* Parcours : renvoie [{page, etat, texte, ou}] des textes FR vus en mode EN.
   opts.route(ctx) : simulations réseau (API) éventuelles ; opts.captures : dossier PNG. */
export async function balayer(browser, BASE, opts = {}) {
  const trous = []
  const cle = new Set()
  const reponses = opts.reponses || null   // [{id, answer[]}] : pour voir les explications (banc)
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', locale: 'en-GB' })
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('bal')) { sessionStorage.setItem('bal', '1'); localStorage.setItem('aube.langue', 'en') } } catch {} })
  if (opts.route) await opts.route(ctx)
  const p = await ctx.newPage()
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  let pageNom = ''
  async function relever(etat) {
    await pause(250)
    const vus = await p.evaluate(releverDansPage)
    for (const v of vus) {
      if (!estFrancais(v.texte)) continue
      const k = pageNom + '|' + v.texte
      if (cle.has(k)) continue
      cle.add(k)
      trous.push({ page: pageNom, etat, texte: v.texte.replace(/\s+/g, ' ').slice(0, 160), ou: v.ou })
    }
  }
  const sufixe = BASE.startsWith('http://127.') ? '?nosw=1' : '?nosw=1'
  async function aller(nom) {
    pageNom = nom
    await p.goto(BASE + nom + '.html' + sufixe, { waitUntil: 'load' })
    await pause(700)
    const lang = await p.evaluate(() => document.documentElement.lang)
    if (lang !== 'en') trous.push({ page: nom, etat: 'chargement', texte: `<html lang=${lang}> (EN non appliqué)`, ou: 'html@lang' })
  }
  async function capture(nom) {
    if (!opts.captures) return
    mkdirSync(opts.captures, { recursive: true })
    await p.screenshot({ path: `${opts.captures}/en-${nom}.png`, fullPage: false })
  }

  // ---------- accueil : défilement complet (sections construites en JS) ----------
  await aller('index')
  await capture('index')
  const h = await p.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < h; y += 600) { await p.evaluate((y) => scrollTo(0, y), y); await pause(120); if (y % 2400 === 0) await relever('défilement') }
  await pause(800)
  await relever('fin de page')

  // ---------- jeu : verrous, panneau, indices, mauvaise réponse, explication, victoire ----------
  await aller('jeu')
  await capture('jeu')
  await relever('accueil du jeu')
  if (await p.isVisible('#g-start')) { await p.click('#g-start'); await pause(500) }
  const nbV = await p.locator('#verrous .verrou').count()
  for (let k = 0; k < nbV; k++) {
    await p.click(`#verrous .verrou >> nth=${k}`)
    await pause(300)
    await relever(`verrou ${k + 1} ouvert`)
    if (k === 0) {
      await p.click('#p-submit'); await relever('réponse vide')
      await p.fill('#p-answer', 'zzz'); await p.click('#p-submit'); await pause(500); await relever('mauvaise réponse')
    }
    // deux indices (texte servi par le serveur)
    for (let n = 0; n < 2; n++) {
      if (await p.isEnabled('#p-hint').catch(() => false)) { await p.click('#p-hint'); await pause(500) }
    }
    await relever(`verrou ${k + 1} indices`)
    const rep = reponses && reponses.find((r) => r.id === (opts.ordre || [])[k])
    if (rep) { await p.fill('#p-answer', rep.answer[0]); await p.click('#p-submit'); await pause(700); await relever(`verrou ${k + 1} résolu (explication)`) }
  }
  if (await p.isVisible('#g-win')) {
    await relever('victoire')
    await p.fill('#g-pseudo', 'balayage')
    await p.click('#g-save'); await pause(800)
    await relever('score inscrit')
  }

  // ---------- quiz : toutes les questions + explications + verdict ----------
  await aller('quiz')
  await capture('quiz')
  for (let k = 0; k < 30; k++) {
    if (await p.isHidden('#quiz-root')) break
    await relever(`question ${k + 1}`)
    await p.click('.quiz-opt >> nth=0'); await pause(200)
    await relever(`question ${k + 1} corrigée`)
    await p.click('#q-next'); await pause(250)
  }
  await pause(500)
  await relever('verdict')

  // ---------- boutique : cinq fiches (canevas Decathlon), guide des tailles, coloris, lecture épurée ----------
  await aller('boutique')
  await capture('boutique')
  const SAISIES = { chaussettes: ['42', '10', '43'], rs500: ['44', '10', '46'], velo: ['175', '100', '159'], grlvl: ['166', '100', '200'], roller: ['34', '20', '35'] }
  for (const id of Object.keys(SAISIES)) {
    await p.click('#sw-' + id); await pause(700)
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight / 2)); await pause(600)
    await relever(`fiche ${id}`)
    const saisie = p.locator('.guide-saisie').first()
    if (await saisie.count()) {
      for (const v of SAISIES[id]) { await saisie.fill(v); await pause(150); await relever(`fiche ${id} guide ${v}`) }
    }
    const past = p.locator('.pastille')
    if (await past.count() > 1) { await past.nth(1).click(); await relever(`fiche ${id} coloris`) }
  }
  if (await p.isVisible('#lecture-epuree')) { await p.click('#lecture-epuree'); await pause(300); await relever('lecture épurée'); await p.click('#lecture-epuree') }

  // ---------- cyber escape : six salles (erreurs, indices, solutions, victoire) ----------
  await aller('cyber')
  await capture('cyber')
  await relever('accueil cyber')
  if (await p.isVisible('#cy-e1-options .cy-mdp-opt')) {
    await p.click('#cy-e1-options .cy-mdp-opt >> nth=0'); await relever('salle 1 erreur')
    await p.click('#cy-e1-options .cy-mdp-opt >> nth=3'); await relever('salle 1 reprise')
    for (const [k, faux] of [['e2', 'aube-asso.fr'], ['e4', '0612487730'], ['e5', 'email'], ['e6', '1234']]) {
      if (k === 'e4') { await p.click('#cy-e3-options .cy-reseau >> nth=0'); await relever('salle 3 erreur'); await p.click('#cy-e3-indice'); await p.click('#cy-e3-indice'); await p.click('#cy-e3-indice'); await relever('salle 3 solution') }
      await p.fill(`#cy-${k}-champ`, faux); await p.click(`#cy-${k}-valider`); await relever(`${k} erreur`)
      for (let n = 0; n < 3; n++) await p.click(`#cy-${k}-indice`)
      await relever(`${k} solution`)
    }
    await pause(300); await relever('victoire cyber')
  }

  // ---------- pages de contenu ----------
  for (const nom of ['a-propos', 'mentions-legales', 'jury', 'traversee']) {
    await aller(nom)
    await capture(nom)
    const hh = await p.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y < hh; y += 700) { await p.evaluate((y) => scrollTo(0, y), y); await pause(80) }
    await relever('page entière')
  }

  // ---------- connexion : modes, aides, erreurs serveur ----------
  await aller('connexion')
  await capture('connexion')
  await relever('formulaire')
  const onglets = p.locator('[data-mode], .seg-option')
  for (let k = 0; k < Math.min(await onglets.count(), 3); k++) { await onglets.nth(k).click().catch(() => {}); await pause(200); await relever(`mode ${k + 1}`) }
  await p.click('#cx-envoyer, button[type=submit]').catch(() => {}); await pause(300); await relever('envoi vide')
  // mauvais identifiants → message d'échec serveur
  const pseudo = p.locator('input[name=pseudo]'), mdp = p.locator('input[type=password]').first()
  if (await pseudo.count()) {
    // mode connexion si disponible
    await p.locator('[data-mode="connexion"]').first().click().catch(() => {})
    await pseudo.fill('inconnu-balayage'); await mdp.fill('pas-le-bon-mdp')
    await p.click('#cx-envoyer, button[type=submit]').catch(() => {}); await pause(900)
    await relever('échec de connexion (serveur)')
  }

  // ---------- espace : non connecté puis connecté ----------
  await aller('espace')
  await relever('non connecté')
  if (opts.inscrire !== false) {
    const ps = 'bal' + Date.now().toString(36).slice(-6)
    const r = await p.evaluate(async (ps) => {
      const q = await fetch('api/joueur.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'inscription', pseudo: ps, mdp: 'balayage-' + ps + '-mdp' }) })
      return q.status
    }, ps)
    if (r === 201 || r === 200) {
      await aller('espace')
      await capture('espace')
      await relever('connecté')
      const sup = p.locator('#es-suppr, [data-suppr], .es-suppression summary, details summary')
      if (await sup.count()) { await sup.first().click().catch(() => {}); await pause(200); await relever('suppression ouverte') }
      // quiz connecté : messages XP
      await aller('quiz')
      for (let k = 0; k < 30; k++) { if (await p.isHidden('#quiz-root')) break; await p.click('.quiz-opt >> nth=0'); await p.click('#q-next'); await pause(120) }
      await pause(900); await relever('quiz connecté (XP)')
      await aller('espace'); await relever('connecté après quiz (historique)')
      // nettoyage du compte
      await p.evaluate(async (ps) => { await fetch('api/joueur.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'suppression', mdp: 'balayage-' + ps + '-mdp' }) }) }, ps)
    } else trous.push({ page: 'espace', etat: 'inscription', texte: `inscription impossible (HTTP ${r}) : état connecté non balayé`, ou: '-' })
  }
  await ctx.close()
  return { trous, erreurs }
}

/* ---------- autonome ---------- */
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright')
  const { spawn, execFileSync } = await import('node:child_process')
  const args = process.argv.slice(2)
  const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null }
  let BASE = args.find((a) => /^https?:/.test(a))
  let php = null
  let reponses = null
  if (!BASE) {
    execFileSync(ICI + 'banc.sh', ['--preparer'], { stdio: 'inherit' })
    php = spawn('php', ['-d', `sys_temp_dir=${ICI}.banc/tmp`, '-S', '127.0.0.1:8093', '-t', ICI + '.banc'], { stdio: 'ignore' })
    BASE = 'http://127.0.0.1:8093/ndi2026/'
    await pause(600)
    try { reponses = JSON.parse(readFileSync(ICI + '.banc/ndi2026/data/.reponses.json', 'utf8')) } catch {}
  }
  const browser = await chromium.launch()
  try {
    const enig = reponses ? JSON.parse(readFileSync(ICI + '.banc/ndi2026/data/enigmes.json', 'utf8')).map((e) => e.id) : null
    const { trous, erreurs } = await balayer(browser, BASE, { reponses, ordre: enig, captures: opt('--captures'), inscrire: !php ? args.includes('--inscrire') : true })
    for (const t of trous) console.log(`${t.page.padEnd(17)} ${t.etat.padEnd(28)} ${t.ou.padEnd(40)} « ${t.texte} »`)
    console.log(`\n${trous.length} texte(s) FR en mode EN · ${erreurs.length} erreur(s) JS ${erreurs.join(' | ')}`)
    if (opt('--json')) writeFileSync(opt('--json'), JSON.stringify(trous, null, 1))
    process.exitCode = trous.length || erreurs.length ? 1 : 0
  } finally {
    await browser.close()
    if (php) php.kill()
  }
}
