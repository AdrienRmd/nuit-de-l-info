// Captures + mesures responsive (barre + pages) via le Chromium visible (CDP 9222).
// Usage : node shot-responsive.mjs <avant|apres> [base]
// Contexte NEUF (isolé : aucun onglet/cookie existant touché), fermé à la fin.
// Sorties : ../shots-pivot/resp-<phase>-<page>-<LxH>.png + ../shots-pivot/resp-<phase>.json
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const PHASE = process.argv[2] || 'apres'
const BASE = process.argv[3] || 'http://127.0.0.1:4173/'
const OUT = new URL('../shots-pivot/', import.meta.url).pathname
const TAILLES = [[800, 400], [761, 600], [900, 600], [1024, 768], [390, 844], [1440, 900]]
const PAGES = [['accueil', ''], ['jeu', 'jeu.html'], ['quiz', 'quiz.html'], ['boutique', 'boutique.html'], ['equipe', 'a-propos.html'], ['asso', 'asso.html'], ['cyber', 'cyber.html'], ['mentions', 'mentions-legales.html']]
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222')
const res = {}
for (const [w, h] of TAILLES) {
  const mobile = w < 500
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile })
  await ctx.addInitScript(() => {
    window.__cls = 0
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value }).observe({ type: 'layout-shift', buffered: true }) } catch {}
  })
  for (const [nom, chemin] of PAGES) {
    const page = await ctx.newPage(); process.stdout.write(nom + '@' + w + ' ')
    await page.goto(BASE + chemin, { waitUntil: 'load' })
    await page.waitForTimeout(1500)
    const cls = await page.evaluate(() => window.__cls)
    const m = await page.evaluate(() => {
      const de = document.documentElement
      const ul = document.querySelector('.barre-nav ul')
      const btn = document.querySelector('.barre-menu')
      const menu = btn && getComputedStyle(btn).display !== 'none'
      // éléments qui dépassent à droite de la fenêtre (hors fixed/hors flux masqué)
      const depasse = []
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect()
        if (r.width && r.right > innerWidth + 1) {
          let p = el, cache = false
          while (p && p !== document.body) { const c = getComputedStyle(p); if (c.overflowX === 'hidden' || c.overflowX === 'auto' || c.overflowX === 'clip' || c.overflowX === 'scroll') { if (p !== el) { cache = true; break } } p = p.parentElement }
          if (!cache) depasse.push((el.className && el.className.baseVal === undefined ? el.className : el.tagName).toString().slice(0, 40))
        }
      }
      // liens nav visibles : coupés si la liste défile
      const coupee = !menu && ul ? ul.scrollWidth > ul.clientWidth + 1 : false
      const liens = [...document.querySelectorAll('.barre-nav a')].map((a) => a.getBoundingClientRect())
      const hMin = menu ? 0 : Math.min(...liens.map((r) => r.height))
      return { scrollX: de.scrollWidth > de.clientWidth, menu, navCoupee: coupee, hLien: Math.round(hMin), barreH: Math.round(document.querySelector('.barre-in').getBoundingClientRect().height), depasse: [...new Set(depasse)].slice(0, 6) }
    })
    res[`${nom}@${w}x${h}`] = { cls: +cls.toFixed(4), ...m }
    await page.screenshot({ path: `${OUT}resp-${PHASE}-${nom}-${w}x${h}.png` })
    if (nom === 'accueil' || nom === 'quiz') {
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
      await page.waitForTimeout(600)
      await page.screenshot({ path: `${OUT}resp-${PHASE}-${nom}-${w}x${h}-bas.png` })
    }
    await page.close()
  }
  await ctx.close()
}
writeFileSync(`${OUT}resp-${PHASE}.json`, JSON.stringify(res, null, 1))
for (const [k, v] of Object.entries(res)) console.log(k.padEnd(24), JSON.stringify(v))
await browser.close().catch(() => {})
