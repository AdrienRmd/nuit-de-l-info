// Banc des animations du musée : FPS mesuré (rAF réel) + états + captures.
// • desktop 1280×900 sans bridage ; « mobile bas de gamme » 390×844 DPR 2,
//   tactile, CPU bridé ×4 (CDP Emulation.setCPUThrottlingRate) ;
// • pages : accueil (hall : anneau + cartels) et une salle par famille
//   de couche (points / étoiles / mouchetis) ;
// • reduced-motion : anneau et fonds statiques, aucune boucle.
// Usage : node test-anim-musee.mjs [base] [dossierCaptures]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const BASE = process.argv[2] || 'http://127.0.0.1:4191/'
const OUT = process.argv[3] || new URL('../shots-anim/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch()
let echecs = 0
const verifier = (ok, msg) => { if (!ok) echecs++; console.log(`${ok ? 'OK' : 'KO'} ${msg}`) }

// compte les images rAF pendant ms millisecondes (cadence réellement affichée)
const mesurerFps = (page, ms = 3000) => page.evaluate((ms) => new Promise((ok) => {
  let n = 0, pire = 0, prec = 0
  const t0 = performance.now()
  const f = (t) => {
    if (prec) pire = Math.max(pire, t - prec)
    prec = t; n++
    if (t - t0 < ms) requestAnimationFrame(f)
    else ok({ fps: +(n * 1000 / (t - t0)).toFixed(1), pireImage: +pire.toFixed(1) })
  }
  requestAnimationFrame(f)
}), ms)

const VUES = [
  { vue: 'desktop', w: 1280, h: 900, dpr: 1, cpu: 1, seuil: 55 },
  { vue: 'mobile', w: 390, h: 844, dpr: 2, cpu: 4, seuil: 30 }
]
const PAGES = [
  { nom: 'hall', chemin: '', cible: '#mu-hall .mu-enseigne' },
  { nom: 'galerie', chemin: '', cible: '#mu-pieces' },
  { nom: 'points', chemin: 'quiz.html', cible: 'header.tete' },
  { nom: 'etoiles', chemin: 'traversee.html', cible: 'header.tete' },
  { nom: 'mouchetis', chemin: 'boutique.html', cible: 'header.tete' }
]
const mesures = []
// pages à couche : on mesure AUSSI la même page en brume seule (couche retirée
// avant l'exécution des modules) → le critère est l'écart, pas un absolu que
// la brume existante n'atteint pas elle-même en rendu logiciel headless.
const essais = []
for (const V of VUES) for (const P of PAGES) {
  essais.push({ V, P, sans: false })
  if (P.chemin) essais.push({ V, P, sans: true })
}
const base = {}
var pendants = []
for (const { V, P, sans } of essais) {
  {
    const ctx = await browser.newContext({ viewport: { width: V.w, height: V.h }, deviceScaleFactor: V.dpr, isMobile: V.w < 500, hasTouch: V.w < 500 })
    await ctx.addInitScript(() => localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })))   // bandeau d'audience : hors capture
    if (sans) await ctx.addInitScript(() => document.addEventListener('readystatechange', () => { if (document.readyState === 'interactive') document.querySelectorAll('[data-fond-couche]').forEach((e) => e.removeAttribute('data-fond-couche')) }))
    const page = await ctx.newPage()
    const err = []
    page.on('pageerror', (e) => err.push(e.message))
    page.on('console', (m) => { if (m.type() === 'error') err.push(m.text()) })
    if (V.cpu > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: V.cpu }) }
    await page.goto(BASE + P.chemin + '?fond=plein', { waitUntil: 'load' })
    await page.waitForTimeout(900)
    await page.evaluate((sel) => { const el = document.querySelector(sel); if (el) el.scrollIntoView({ block: 'start' }) }, P.cible)
    await page.waitForTimeout(P.nom === 'hall' || P.nom === 'galerie' ? 2600 : 1400)
    const etat = await page.evaluate(() => ({
      anneau: document.querySelector('.mu-anneau')?.dataset.etat || '-',
      fonds: [...document.querySelectorAll('.fond-anime')].map((c) => `${c.dataset.couche || 'brume'}:${c.dataset.etat}`).join(',')
    }))
    // survol / geste pendant la mesure du hall (cas le plus coûteux : 60 Hz)
    let geste = Promise.resolve()
    if (P.nom === 'hall' && V.vue === 'desktop') {
      geste = (async () => { for (let i = 0; i < 30; i++) { await page.mouse.move(400 + i * 15, 300 + (i % 5) * 10); await page.waitForTimeout(60) } })()
    }
    const r = await mesurerFps(page)
    await geste
    const cle = `${V.vue} ${P.nom}`
    if (sans) { base[cle] = r.fps; mesures.push({ vue: V.vue, page: P.nom + ' (brume seule)', ...r, ...etat }); await ctx.close(); continue }
    mesures.push({ vue: V.vue, page: P.nom, ...r, ...etat })
    await page.screenshot({ path: `${OUT}anim-${P.nom}-${V.vue}.png` })
    await ctx.close()
    if (!P.chemin) { verifier(r.fps >= V.seuil && !err.length, `${cle} → ${r.fps} i/s (pire image ${r.pireImage} ms) anneau=${etat.anneau} fonds=${etat.fonds} ${err.join(' | ')}`); continue }
    pendants.push({ cle, r, etat, err, V })
    continue
  }
}
// verdict des pages à couche (comparées à leur témoin « brume seule »)
for (const { cle, r, etat, err, V } of pendants) {
  const b = base[cle], ecart = +(r.fps - b).toFixed(1)
  const ok = ecart >= -5 && (V.vue !== 'mobile' || r.fps >= V.seuil) && !err.length
  verifier(ok, `${cle} → ${r.fps} i/s (brume seule ${b}, écart ${ecart}) pire image ${r.pireImage} ms fonds=${etat.fonds} ${err.join(' | ')}`)
}

/* interaction : glisser l'anneau (souris) le fait tourner, il garde l'élan */
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await ctx.newPage()
  await page.goto(BASE, { waitUntil: 'load' })
  await page.evaluate(() => document.querySelector('#mu-hall .mu-enseigne').scrollIntoView({ block: 'start' }))
  await page.waitForTimeout(1800)
  const b = await page.evaluate(() => { const r = document.querySelector('#mu-hall .mu-enseigne').getBoundingClientRect(); return { x: r.left + 120, y: r.top + r.height * 0.8 } })
  await page.mouse.move(b.x, b.y); await page.mouse.down()
  for (let i = 1; i <= 8; i++) { await page.mouse.move(b.x + i * 40, b.y); await page.waitForTimeout(16) }
  const pris = await page.evaluate(() => document.querySelector('#mu-hall .mu-enseigne').classList.contains('a-anneau--prise'))
  await page.mouse.up()
  const lache = await page.evaluate(() => !document.querySelector('#mu-hall .mu-enseigne').classList.contains('a-anneau--prise'))
  verifier(pris && lache, `anneau : prise (${pris}) puis lâcher (${lache})`)
  // cartel : inclinaison au survol puis retour au repos
  await page.evaluate(() => document.querySelector('#mu-pieces .mu-piece-in').scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(1200)
  const c = await page.evaluate(() => { const r = document.querySelector('#mu-pieces .mu-piece-in').getBoundingClientRect(); return { x: r.left + r.width * 0.85, y: r.top + r.height * 0.2 } })
  await page.mouse.move(c.x - 30, c.y); await page.mouse.move(c.x, c.y, { steps: 4 })
  await page.waitForTimeout(400)
  const incl = await page.evaluate(() => document.querySelector('#mu-pieces .mu-piece-in').style.transform)
  await page.mouse.move(5, 5)
  await page.waitForTimeout(1500)
  const repos = await page.evaluate(() => document.querySelector('#mu-pieces .mu-piece-in').style.transform)
  verifier(/rotateY\((?!0\.000)/.test(incl) && repos === '', `cartel : incliné « ${incl.slice(0, 70)} » puis repos « ${repos} »`)
  await ctx.close()
}

/* reduced-motion : tout est figé (anneau statique, fonds statiques) */
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  for (const chemin of ['', 'quiz.html', 'traversee.html']) {
    await page.goto(BASE + chemin, { waitUntil: 'load' })
    await page.evaluate(() => document.querySelector('#mu-hall .mu-enseigne')?.scrollIntoView())
    await page.waitForTimeout(1500)
    const e = await page.evaluate(() => [document.querySelector('.mu-anneau')?.dataset.etat, ...[...document.querySelectorAll('.fond-anime')].map((c) => c.dataset.etat)].filter(Boolean))
    verifier(e.length && e.every((x) => x === 'statique'), `reduced-motion ${chemin || 'accueil'} → ${e.join(',')}`)
  }
  await ctx.close()
}

console.log('MESURES ' + JSON.stringify(mesures))
await browser.close()
process.exit(echecs ? 1 : 0)
