// Captures « train » de la traversée (avant/après) via le Chromium visible (CDP).
// Usage : node shot-train.mjs <prefixe> [base] [cdp]
//   ex. node shot-train.mjs apres http://127.0.0.1:4291/ http://127.0.0.1:9222
// N'ouvre QUE ses propres contextes (newContext) et les ferme à la fin : les
// onglets existants du navigateur ne sont jamais touchés. Sortie ../shots-train/.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const PREFIXE = process.argv[2] || 'apres'
const BASE = process.argv[3] || 'http://127.0.0.1:4291/'
const CDP = process.argv[4] || 'http://127.0.0.1:9222'
const OUT = new URL('../shots-train/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })
const VUES = [['desktop', 1440, 900], ['mobile', 390, 844]]
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await chromium.connectOverCDP(CDP)
let echecs = 0

async function scene(vue, w, h, reduit) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1, isMobile: w < 500, hasTouch: w < 500, reducedMotion: reduit ? 'reduce' : 'no-preference' })
  const page = await ctx.newPage()
  const erreurs = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()) })
  await page.addInitScript(() => {
    try { localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })) } catch {}
    window.__cls = 0
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.goto(BASE + 'traversee.html?nosw=1', { waitUntil: 'load' })
  await page.evaluate(() => document.querySelector('.trv-etapes').scrollIntoView({ block: 'center' }))
  await attendre(1200)
  const nom = (m) => `${OUT}${PREFIXE}-${vue}${reduit ? '-reduit' : ''}-${m}.png`
  const clic = (cle) => page.click(`.trv-etape-btn[data-cle="${cle}"]`)
  if (!reduit) await page.screenshot({ path: nom('1-repos') })
  // départ sur l'étape 1, puis saut 1 → 5 (aiguillage : on saute 3 gares)
  await clic('remous')
  await attendre(1600)
  await page.evaluate(() => document.querySelector('.trv-etapes').scrollIntoView({ block: 'center' }))
  await attendre(300)
  const cls0 = await page.evaluate(() => window.__cls)
  await clic('famille')
  await attendre(reduit ? 120 : 260)
  await page.screenshot({ path: nom(reduit ? '2-transition' : '2-transition') })
  await attendre(1800)
  await page.screenshot({ path: nom('3-arrivee') })
  const m = await page.evaluate((c0) => ({
    clsTransition: +(window.__cls - c0).toFixed(4),
    debordeX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    courant: document.querySelector('.trv-etape-btn[aria-current="step"]')?.dataset.cle || null
  }), cls0)
  const ko = erreurs.length || m.debordeX || m.courant !== 'famille'
  if (ko) echecs++
  console.log(`${ko ? 'KO' : 'OK'} ${vue}${reduit ? ' reduced-motion' : ''} · CLS pendant le saut ${m.clsTransition} · courant=${m.courant}${m.debordeX ? ' · DÉBORDEMENT X' : ''}${erreurs.length ? ' · ERREURS ' + erreurs.join(' | ') : ''}`)
  await page.evaluate(() => localStorage.removeItem('aube.traversee'))
  await ctx.close()
}

try {
  for (const [vue, w, h] of VUES) await scene(vue, w, h, false)
  await scene('desktop', 1440, 900, true)
} finally {
  await browser.close()   // connectOverCDP : se déconnecte sans fermer le navigateur partagé
}
console.log(echecs ? `ÉCHECS : ${echecs}` : 'TOUT OK')
process.exit(echecs ? 1 : 0)
