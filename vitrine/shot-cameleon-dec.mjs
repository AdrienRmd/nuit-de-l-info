// Captures AVANT/APRÈS page boutique via CDP (Chromium visible :99, pile ecran-*).
// Usage : node shot-cameleon-dec.mjs <base> <etiquette>   ex. http://127.0.0.1:4417/ avant
// N'ouvre QUE ses propres onglets (jamais les onglets existants) et les ferme à la fin.
import { chromium } from 'playwright'
const BASE = process.argv[2], TAG = process.argv[3] || 'x'
const OUT = new URL('../shots-cameleon-dec/', import.meta.url).pathname
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222')
// contexte ISOLÉ (le profil partagé traduit l'anglais en français à la volée) ; fermé à la fin
const VUES = [['desktop', 1440, 900, false], ['mobile', 390, 844, true]]
const mesures = []
for (const lang of ['fr', 'en']) for (const [vue, w, h, mob] of VUES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mob, hasTouch: mob })
  const page = await ctx.newPage()
  try {
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Network.setBypassServiceWorker', { bypass: true })
    await page.addInitScript((l) => {
      try { localStorage.setItem('aube.langue', l); localStorage.removeItem('aube.lecture-epuree'); localStorage.removeItem('aube.niveau'); localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })) } catch {}
      window.__cls = 0
      try { new PerformanceObserver((L) => { for (const e of L.getEntries()) if (!e.hadRecentInput) window.__cls += e.value }).observe({ type: 'layout-shift', buffered: true }) } catch {}
    }, lang)
    await page.goto(BASE + 'boutique.html', { waitUntil: 'load' })
    await page.waitForTimeout(1800)
    const cls = await page.evaluate(() => window.__cls)
    const sx = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    const langDoc = await page.evaluate(() => document.documentElement.lang)
    mesures.push({ lang, vue, cls: +cls.toFixed(4), scrollX: sx, langDoc })
    const p = `${OUT}${TAG}-${lang}-${vue}`
    await page.screenshot({ path: `${p}-1-tete.png` })
    await page.evaluate(() => document.querySelector('#produit-root').scrollIntoView())
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${p}-2-fiche.png` })
    await page.evaluate(() => document.querySelector('.guide')?.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${p}-3-guide.png` })
    await page.evaluate(() => document.querySelector('#c-avis')?.scrollIntoView())
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${p}-4-avis.png` })
    await page.evaluate(() => document.querySelector('.similaires')?.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(600)
    await page.screenshot({ path: `${p}-5-similaires.png` })
    await page.evaluate(() => { document.querySelector('.tri').scrollIntoView(); scrollBy(0, -90) })
    await page.waitForTimeout(400)
    await page.locator('#tri-note [data-note="5"]').click().catch(() => {})
    await page.waitForTimeout(700)
    await page.screenshot({ path: `${p}-6-tri.png` })
    // peau technique (vélo) + lecture épurée
    await page.evaluate(() => scrollTo(0, 0)); await page.locator('#sw-velo').click(); await page.waitForTimeout(1200)
    await page.evaluate(() => document.querySelector('#produit-root').scrollIntoView())
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${p}-7-tech.png` })
    await page.evaluate(() => document.querySelector('#c-avis')?.scrollIntoView())
    await page.waitForTimeout(700)
    await page.screenshot({ path: `${p}-8-tech-avis.png` })
    await page.evaluate(() => scrollTo(0, 0)); await page.locator('#sw-chaussettes').click(); await page.waitForTimeout(800)
    await page.locator('#lecture-epuree').click(); await page.waitForTimeout(400)
    await page.evaluate(() => document.querySelector('#produit-root').scrollIntoView())
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${p}-9-epuree.png` })
    await page.locator('#lecture-epuree').click().catch(() => {})
  } finally { await page.close(); await ctx.close() }
}
console.log(JSON.stringify(mesures))
process.exit(0)   // connectOverCDP : on ne ferme PAS le navigateur partagé, on se détache
