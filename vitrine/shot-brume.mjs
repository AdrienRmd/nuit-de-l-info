// Captures ciblées de la brume : bas du hero d'accueil (couture) + en-têtes modules.
// Usage : node shot-brume.mjs <prefixe> [base]   (défaut : vite preview 4174)
import { chromium } from 'playwright'
const PREFIXE = process.argv[2] || 'brume'
const BASE = process.argv[3] || 'http://127.0.0.1:4174/'
const OUT = new URL('../shots-pivot/', import.meta.url).pathname
const browser = await chromium.launch()
let echecs = 0
for (const [vue, w, h, dpr] of [['desktop', 1280, 900, 1], ['mobile', 390, 844, 3]]) {
  for (const [nom, chemin] of [['accueil', ''], ['quiz', 'quiz.html'], ['jeu', 'jeu.html']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 500, hasTouch: w < 500 })
    const page = await ctx.newPage()
    const err = []
    page.on('pageerror', (e) => err.push(e.message))
    page.on('console', (m) => { if (m.type() === 'error') err.push(m.text()) })
    await page.goto(BASE + chemin, { waitUntil: 'load' })
    await page.waitForTimeout(2200)
    // bas de l'hôte du 1er fond : on le cadre au milieu de la fenêtre
    const info = await page.evaluate(() => {
      const c = document.querySelector('.fond-anime'); if (!c) return null
      const r = c.parentElement.getBoundingClientRect()
      scrollTo(0, Math.max(0, scrollY + r.bottom - innerHeight / 2))
      return { bas: Math.round(r.bottom), etat: c.dataset.etat, grain: getComputedStyle(c).backgroundSize }
    })
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${OUT}${PREFIXE}-${nom}-${vue}.png` })
    if (err.length || !info) echecs++
    console.log(`${err.length || !info ? 'KO' : 'OK'} ${nom} ${vue} ${JSON.stringify(info)} ${err.join(' | ')}`)
    await ctx.close()
  }
}
await browser.close()
process.exit(echecs ? 1 : 0)
