// Captures des heroes animés + mesure de cadence (rAF) avant/après.
// Usage : node shot-anim.mjs <prefixe> [base]   ex. node shot-anim.mjs anim-apres http://127.0.0.1:4174/
import { chromium } from 'playwright'
const PREFIXE = process.argv[2] || 'anim-apres'
const BASE = process.argv[3] || 'http://127.0.0.1:4174/'
const OUT = new URL('../shots-pivot/', import.meta.url).pathname
const PAGES = [['accueil', ''], ['jeu', 'jeu.html'], ['quiz', 'quiz.html'], ['boutique', 'boutique.html'], ['equipe', 'a-propos.html'], ['mentions', 'mentions-legales.html']]
const VUES = [['desktop', 1280, 900], ['mobile', 390, 844]]
const browser = await chromium.launch()
let echecs = 0
for (const [nom, chemin] of PAGES) {
  for (const [vue, w, h] of VUES) {
    for (const reduit of [false, true]) {
      if (reduit && vue === 'mobile') continue
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 3 : 1, isMobile: w < 500, hasTouch: w < 500, reducedMotion: reduit ? 'reduce' : 'no-preference' })
      const page = await ctx.newPage()
      const erreurs = []
      page.on('pageerror', (e) => erreurs.push(e.message))
      page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()) })
      await page.goto(BASE + chemin, { waitUntil: 'load' })
      await page.waitForTimeout(2200)
      const suffixe = reduit ? '-reduit' : ''
      await page.screenshot({ path: `${OUT}${PREFIXE}-${nom}-${vue}${suffixe}.png` })
      // cadence : images/s sur 2 s au repos, puis pendant un défilement continu
      const m = await page.evaluate(async () => {
        const compter = (ms, pendant) => new Promise((r) => {
          let n = 0, pire = 0, prec = performance.now(); const t0 = prec
          const f = (t) => { n++; pire = Math.max(pire, t - prec); prec = t; if (pendant) pendant(t - t0); if (t - t0 < ms) requestAnimationFrame(f); else r({ fps: Math.round(n * 1000 / (t - t0)), pireMs: Math.round(pire) }) }
          requestAnimationFrame(f)
        })
        const repos = await compter(2000)
        const defil = await compter(2000, (dt) => scrollTo(0, Math.min(600, dt * 0.3)))
        scrollTo(0, 0)
        const fonds = [...document.querySelectorAll('.fond-anime')].map((c) => ({ w: c.width, h: c.height, css: Math.round(c.clientWidth) + 'x' + Math.round(c.clientHeight), etat: c.dataset.etat }))
        return { repos, defil, fonds, debordeX: document.documentElement.scrollWidth > document.documentElement.clientWidth }
      })
      const ko = erreurs.length || m.debordeX
      if (ko) echecs++
      console.log(`${ko ? 'KO' : 'OK'} ${nom} ${vue}${suffixe} repos ${m.repos.fps} fps (pire ${m.repos.pireMs} ms) · défilement ${m.defil.fps} fps (pire ${m.defil.pireMs} ms) · fonds ${JSON.stringify(m.fonds)}${erreurs.length ? ' · ERREURS ' + erreurs.join(' | ') : ''}${m.debordeX ? ' · DÉBORDEMENT X' : ''}`)
      await ctx.close()
    }
  }
}
await browser.close()
process.exit(echecs ? 1 : 0)
