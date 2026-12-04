// Captures AVANT/APRÈS de la page asso via le Chromium partagé (CDP 9222).
// Usage : node shot-asso.mjs <avant|apres> [base]
// Contextes propres (fermés à la fin, rien d'autre n'est touché).
// Sorties : ../shots-asso/<phase>-<vue>.png + CLS mesuré (JSON sur stdout).
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const PHASE = process.argv[2] || 'apres'
const BASE = process.argv[3] || 'http://127.0.0.1:4191/'
const OUT = new URL('../shots-asso/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222')
const VUES = [
  ['desktop-fr', 1440, 900, false, 'fr', 'no-preference'],
  ['desktop-en', 1440, 900, false, 'en', 'no-preference'],
  ['mobile-fr', 390, 844, true, 'fr', 'no-preference'],
  ['mobile-en', 390, 844, true, 'en', 'no-preference'],
  ['desktop-fr-reduit', 1440, 900, false, 'fr', 'reduce'],
  ['mobile-fr-reduit', 390, 844, true, 'fr', 'reduce']
]
const res = { phase: PHASE, vues: {} }
for (const [nom, w, h, mobile, langue, rm] of VUES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: rm })
  await ctx.addInitScript((l) => {
    try { if (l === 'en') localStorage.setItem('aube.langue', 'en'); localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })) } catch {}
    window.__cls = 0
    try { new PerformanceObserver((li) => { for (const e of li.getEntries()) if (!e.hadRecentInput) window.__cls += e.value }).observe({ type: 'layout-shift', buffered: true }) } catch {}
  }, langue)
  const p = await ctx.newPage()
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()) })
  await p.goto(BASE + 'asso.html?nosw=1', { waitUntil: 'load' })
  await p.waitForTimeout(1200)
  await p.screenshot({ path: `${OUT}${PHASE}-${nom}-ecran1.png` })
  // défilement progressif : chaque révélation se déclenche comme pour un visiteur
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)) } scrollTo(0, document.body.scrollHeight) })
  await p.waitForTimeout(2600)
  const m = await p.evaluate(() => ({ cls: +window.__cls.toFixed(4), debord: document.documentElement.scrollWidth - innerWidth, lang: document.documentElement.lang }))
  await p.evaluate(() => scrollTo(0, 0))
  await p.waitForTimeout(300)
  await p.screenshot({ path: `${OUT}${PHASE}-${nom}-pleine.png`, fullPage: true })
  res.vues[nom] = { ...m, erreurs }
  await ctx.close()
}
console.log(JSON.stringify(res, null, 1))
process.exit(0)   // pas de browser.close() : on ne ferme jamais le Chromium partagé
