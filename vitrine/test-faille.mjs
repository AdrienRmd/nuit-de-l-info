// « La faille du curieux » (ARG) — suit la chaîne COMPLÈTE comme un visiteur :
// console → code source (César) → triple appui → cartel → terminal → salle 8.
// Test SANS serveur (comme test-cyber.mjs) : Playwright sert dist/ sur une
// origine fictive, aucun port ouvert. Usage : npm run build && node test-faille.mjs
import { chromium, devices } from 'playwright'
import { readFile, readdir } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const DIST = new URL('./dist/', import.meta.url).pathname
const BASE = 'http://aube.test/ndi2026/'
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }
let echecs = 0
const ok = (c, msg) => { console.log((c ? '  OK ' : '  KO ') + msg); if (!c) echecs++ }
const cesar = (s, k) => s.replace(/[A-Z]/g, (x) => String.fromCharCode((x.charCodeAt(0) - 65 + k + 26) % 26 + 65))

const browser = await chromium.launch()
async function contexte({ vp = { width: 1280, height: 900 }, langue, mouvement, mobile } = {}) {
  const opts = mobile ? { ...devices['iPhone 13'] } : { viewport: vp }
  delete opts.defaultBrowserType
  const ctx = await browser.newContext({ ...opts, serviceWorkers: 'block', reducedMotion: mouvement || 'no-preference' })
  await ctx.route('**/*', async (route) => {
    const u = new URL(route.request().url())
    if (u.host !== 'aube.test' || !u.pathname.startsWith('/ndi2026/')) return route.abort()
    const rel = normalize(decodeURIComponent(u.pathname.slice('/ndi2026/'.length)) || 'index.html')
    if (rel.startsWith('..')) return route.fulfill({ status: 403 })
    try { route.fulfill({ status: 200, body: await readFile(join(DIST, rel)), contentType: TYPES[extname(rel)] || 'application/octet-stream' }) } catch { route.fulfill({ status: 404, body: '' }) }
  })
  // mobile : le bandeau d'audience couvre le bas de l'écran → le visiteur a déjà répondu « non »
  if (mobile) await ctx.addInitScript(() => localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })))
  if (langue) await ctx.addInitScript((l) => { if (!sessionStorage.getItem('l')) { sessionStorage.setItem('l', '1'); localStorage.setItem('aube.langue', l) } }, langue)
  const p = await ctx.newPage()
  const erreurs = [], consoles = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => consoles.push(m.text()))
  return { ctx, p, erreurs, consoles }
}
const aller = async (p, page) => { await p.goto(BASE + page, { waitUntil: 'load' }); await p.waitForTimeout(250) }
const etat = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('aube.faille') || 'null'))
const triple = async (p, sel, tap) => { for (let i = 0; i < 3; i++) { tap ? await p.tap(sel) : await p.click(sel); await p.waitForTimeout(90) } }

// 0. couverture EN + aucun mot de passe en clair dans le build
{
  console.log('0. couverture EN de CONFIG.faille, rien en clair dans le build')
  const { CONFIG } = await import('./src/config.js')
  const feuilles = (o, pref = '') => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' ? feuilles(v, `${pref}${k}.`) : [`${pref}${k}`])
  const lire = (o, c) => c.split('.').reduce((x, k) => (x == null ? x : x[k]), o)
  const fr = feuilles(CONFIG.faille)
  const manquants = fr.filter((c) => typeof lire(CONFIG.i18n.en.faille, c) !== 'string')
  ok(manquants.length === 0, `${fr.length} clés FR, toutes en anglais ${manquants.length ? '— manquent : ' + manquants.join(', ') : ''}`)
  const js = (await readdir(DIST + 'assets')).filter((f) => f.endsWith('.js'))
  let clair = false
  for (const f of js) if (/aurora/i.test(await readFile(DIST + 'assets/' + f, 'utf8'))) clair = true
  ok(!clair, `mot de passe absent en clair des ${js.length} bundles JS (empreinte FNV-1a seulement)`)
}

try {
  console.log('1. FR : la chaîne complète, pas à pas')
  {
    const { ctx, p, erreurs, consoles } = await contexte()
    // étape 1 : console
    await aller(p, 'index.html')
    const msg = consoles.find((t) => t.includes('anomalie détectée')) || ''
    ok(!!msg, 'étape 1 : message « anomalie détectée » dans la console du hall')
    ok(/code source de la salle des conservateurs/.test(msg) && /César/.test(msg) && /l'heure où tout a commencé/.test(msg), 'étape 1 : indice → code source, César, clé = l’heure du sujet')
    // étape 2 : code source de la salle des conservateurs (lu brut, comme « afficher la source »)
    const src = await p.evaluate(async (u) => (await fetch(u)).text(), BASE + 'a-propos.html')
    const fr = (src.match(/\[fr\] ([A-Z ,.]+)/) || [])[1] || ''
    const en = (src.match(/\[en\] ([A-Z ,.]+)/) || [])[1] || ''
    const clair = cesar(fr, -16)
    ok(/TOUCHEZ TROIS FOIS SON TITRE/.test(clair) && /LE REGISTRE/.test(clair), `étape 2 : commentaire décodé (clé 16) → « ${clair.trim()} »`)
    ok(/TAP ITS TITLE THREE TIMES/.test(cesar(en, -16)), 'étape 2 : version anglaise du commentaire décodée')
    ok(!/TOUCHEZ|REGISTRE/.test(src.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/\[fr\].*|\[en\].*/g, ''))), 'étape 2 : aucun indice en clair dans la page')
    // étape 3 : salle 7 (le registre), triple appui sur le titre
    await aller(p, 'stats.html')
    ok(await p.isVisible('.arg-rumeur'), 'clin d’œil discret en fin de salle 7 (« une huitième salle reste fermée »)')
    ok(await p.locator('#arg-cartel').count() === 0, 'cartel n° 8 absent au départ')
    for (let i = 0; i < 3; i++) { await p.click('.tete-titre'); await p.waitForTimeout(800) }
    ok(await p.locator('#arg-cartel').count() === 0, 'trois clics lents (> 650 ms) : rien ne se passe')
    await triple(p, '.tete-titre')
    await p.waitForTimeout(600)
    ok(await p.isVisible('#arg-cartel'), 'étape 3 : triple appui rapide → cartel n° 8 révélé')
    const insc = (await p.textContent('#arg-inscription')).trim()
    ok(insc === 'ARORUA', `cartel : inscription en miroir « ${insc} »`)
    ok((await etat(p))?.etape === 3, 'état local : etape 3')
    // étape 4 : console de maintenance
    await p.click('#arg-ouvrir')
    await p.waitForTimeout(400)
    ok(await p.isVisible('#arg-console') && await p.evaluate(() => document.activeElement?.id === 'arg-saisie'), 'étape 4 : console de maintenance ouverte, focus sur la saisie')
    ok(await p.getAttribute('#arg-ouvrir', 'aria-expanded') === 'true', 'bouton du cartel : aria-expanded')
    await p.fill('#arg-saisie', 'aide'); await p.press('#arg-saisie', 'Enter')
    ok(/lire comme la porte le lit/.test(await p.textContent('#arg-journal')), 'commande « aide » → indice')
    for (const faux of ['ARORUA', 'aurore', '2046']) { await p.fill('#arg-saisie', faux); await p.press('#arg-saisie', 'Enter') }
    const j = await p.textContent('#arg-journal')
    ok(/Accès refusé\. \(essai 3\)/.test(j) && !/ARORUA|aurore|2046/.test(j), 'trois mauvais mots → refus numérotés, saisie masquée (•••)')
    ok(await p.locator('#arg-porte').count() === 0, 'porte toujours fermée après les refus')
    const mot = insc.split('').reverse().join('')   // lu « depuis l'autre côté de la porte »
    await p.fill('#arg-saisie', mot); await p.press('#arg-saisie', 'Enter')
    ok(/Accès accordé/.test(await p.textContent('#arg-journal')) && await p.isVisible('#arg-porte'), `mot remis à l’endroit (« ${mot} ») → accès accordé, lien vers la porte 8`)
    ok((await etat(p))?.etape === 4, 'état local : etape 4')
    await p.keyboard.press('Escape')
    ok(await p.isHidden('#arg-console') && await p.evaluate(() => document.activeElement?.id === 'arg-ouvrir'), 'Échap ferme la console, focus rendu au bouton')
    await p.click('#arg-ouvrir')
    // finale : salle interdite
    await Promise.all([p.waitForURL(/interdite\.html$/), p.click('#arg-porte')])
    await p.waitForTimeout(500)
    ok(await p.isVisible('#secr-salle') && await p.isHidden('#secr-fermee'), 'FINALE : salle interdite ouverte')
    ok((await p.textContent('#secr-titre')).trim() === 'La Faille' && await p.title() === 'Salle interdite · AUBE', 'œuvre « La Faille », titre d’onglet')
    ok(/retourneur de futur/i.test(await p.textContent('#secr-lettre')), 'message du retourneur de futur')
    const e5 = await etat(p)
    ok(e5?.etape === 5 && !Number.isNaN(Date.parse(e5.badge)), `badge « Curieux·se » daté (${e5?.badge})`)
    ok(/\d{4}/.test(await p.textContent('#secr-date')), `date affichée : ${await p.textContent('#secr-date')}`)
    ok(await p.locator('#secr-salle .kicker').textContent() === 'Salle 8 / 7 · Salle interdite', 'kicker « Salle 8 / 7 »')
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(300)
    ok(await p.isVisible('#secr-salle') && (await etat(p))?.badge === e5.badge, 'rechargement : salle toujours ouverte, date du badge conservée')
    await p.click('#secr-oublier')
    ok(await p.isVisible('#secr-fermee') && await p.isHidden('#secr-salle') && await etat(p) === null, '« tout oublier » : salle refermée, stockage effacé')
    ok(erreurs.length === 0, `aucune erreur JS ${erreurs.join(' | ')}`)
    await ctx.close()
  }

  console.log('2. accès direct sans la clé : porte fermée, rien de la salle dans le DOM')
  {
    const { ctx, p, erreurs } = await contexte()
    await aller(p, 'interdite.html')
    ok(await p.isVisible('#secr-fermee') && await p.isHidden('#secr-salle'), 'porte fermée')
    ok(await p.locator('#secr-salle *').count() === 0 && !/retourneur/i.test(await p.content()), 'aucun contenu de la salle dans le DOM ni la source')
    ok(await p.title() === 'Cette porte est fermée. · AUBE', 'titre d’onglet neutre')
    ok(erreurs.length === 0, 'aucune erreur JS')
    await ctx.close()
  }

  console.log('3. EN : indices et salle en anglais')
  {
    const { ctx, p, erreurs, consoles } = await contexte({ langue: 'en' })
    await aller(p, 'stats.html')
    ok(consoles.some((t) => t.includes('anomaly detected') && /Caesar/.test(t) && /source code/.test(t)), 'console en anglais')
    ok(/eighth room/.test(await p.textContent('.arg-rumeur')), 'clin d’œil en anglais')
    await triple(p, '.tete-titre'); await p.waitForTimeout(500)
    ok((await p.textContent('#arg-cartel-titre')).includes('never counted'), 'cartel en anglais')
    await p.click('#arg-ouvrir')
    ok((await p.getAttribute('#arg-saisie', 'placeholder')) === 'password', 'terminal en anglais')
    await p.fill('#arg-saisie', 'nope'); await p.press('#arg-saisie', 'Enter')
    ok(/Access denied\. \(attempt 1\)/.test(await p.textContent('#arg-journal')), 'refus en anglais')
    await p.fill('#arg-saisie', '  Aurora '); await p.press('#arg-saisie', 'Enter')
    ok(/Access granted/.test(await p.textContent('#arg-journal')), 'mot accepté (casse et espaces ignorés)')
    await Promise.all([p.waitForURL(/interdite\.html$/), p.click('#arg-porte')])
    await p.waitForTimeout(400)
    ok((await p.textContent('#secr-titre')).trim() === 'The Rift' && await p.title() === 'Forbidden room · AUBE', 'salle en anglais (« The Rift »)')
    ok(/future-returner/.test(await p.textContent('#secr-lettre')) && /Entered the forbidden room on/.test(await p.textContent('#secr-badge')), 'lettre et badge en anglais')
    await p.click('[data-langue-choix="fr"]'); await p.waitForTimeout(200)
    ok((await p.textContent('#secr-titre')).trim() === 'La Faille' && await p.title() === 'Salle interdite · AUBE', 'bascule FR à chaud : salle et onglet en français')
    ok(erreurs.length === 0, 'aucune erreur JS')
    await ctx.close()
  }

  console.log('4. mobile (iPhone, tactile) + mouvement réduit')
  {
    const { ctx, p, erreurs } = await contexte({ mobile: true, mouvement: 'reduce' })
    await aller(p, 'stats.html')
    await triple(p, '.tete-titre', true); await p.waitForTimeout(300)
    ok(await p.isVisible('#arg-cartel'), 'triple tap au doigt → cartel')
    await p.tap('#arg-ouvrir')
    ok(await p.$eval('#arg-saisie', (n) => parseFloat(getComputedStyle(n).fontSize)) >= 16, 'saisie ≥ 16 px (pas de zoom iOS)')
    const deb = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    ok(await deb() <= 0, `stats : aucun débordement horizontal (${await deb()})`)
    await p.fill('#arg-saisie', 'aurora'); await p.press('#arg-saisie', 'Enter')
    await Promise.all([p.waitForURL(/interdite\.html$/), p.tap('#arg-porte')])
    await p.waitForTimeout(300)
    ok(await p.isVisible('#secr-salle'), 'salle interdite ouverte sur mobile')
    ok(await deb() <= 0, `salle : aucun débordement horizontal (${await deb()})`)
    ok(await p.$eval('.secr-halo', (n) => getComputedStyle(n).animationName) === 'none', 'mouvement réduit : le halo ne respire pas')
    ok(await p.$eval('.secr-entre', (n) => getComputedStyle(n).transform) === 'none', 'mouvement réduit : entrée sans translation')
    ok(erreurs.length === 0, 'aucune erreur JS')
    await ctx.close()
  }
} finally {
  await browser.close()
}
console.log(echecs ? `\n${echecs} échec(s)` : '\nTout est vert.')
process.exit(echecs ? 1 : 0)
