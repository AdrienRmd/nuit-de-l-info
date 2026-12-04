// Captures lisibilité musée (récit du retour + plan du hall) via CDP partagé.
// Usage : node shot-texte-lisi.mjs <prefixe> [base] [cdp] — contextes propres, fermés à la fin.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const PREFIXE = process.argv[2] || 'apres'
const BASE = process.argv[3] || 'http://127.0.0.1:4393/'
const CDP = process.argv[4] || 'http://127.0.0.1:9222'
const OUT = new URL('../../shots-texte/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })
const VUES = [{ nom: 'desktop', w: 1440, h: 900 }, { nom: 'tablette', w: 820, h: 1180 }, { nom: 'mobile', w: 390, h: 844 }]
const browser = await chromium.connectOverCDP(CDP)
for (const v of VUES) {
  const mobile = v.w < 900
  const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' })
  const page = await ctx.newPage()
  await page.goto(BASE, { waitUntil: 'load' })
  await page.evaluate(() => localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })))
  await page.reload({ waitUntil: 'load' })
  for (const [nom, sel] of [['recit', '.mu-recit'], ['plan', '.mu-plan-hall']]) {
    // défilement progressif jusqu'au bloc (déclenche les révélations)
    await page.evaluate(async (sel) => {
      const el = document.querySelector(sel)
      const y = el.getBoundingClientRect().top + scrollY - 80
      for (let k = 1; k <= 20; k++) { scrollTo(0, (y * k) / 20); await new Promise((r) => setTimeout(r, 40)) }
    }, sel)
    await page.waitForTimeout(1800)
    // bloc replié (lane texte) : on déplie pour juger la lisibilité jusqu'à la dernière ligne
    const b = await page.$(`${sel} .replie-bouton:not([hidden])`)
    if (b) { await b.click(); await page.waitForTimeout(1100) }
    const el = await page.$(sel)
    await el.screenshot({ path: `${OUT}${PREFIXE}-${nom}-${v.nom}.png` })
    // métriques : contraste effectif (couleur texte / fond calculé) + opacité des paragraphes
    const m = await page.evaluate((sel) => {
      const el = document.querySelector(sel)
      return [...el.querySelectorAll('p,h3,span.mu-salle-nom')].slice(0, 12).map((p) => {
        const cs = getComputedStyle(p); return `${p.className || p.tagName}:${cs.color}/op${cs.opacity}`
      })
    }, sel)
    console.log(v.nom, nom, JSON.stringify(m))
  }
  await ctx.close()
}
await browser.close().catch(() => {})
