// Captures « pièces de collection » (zigzag + vignettes animées) via le Chromium CDP partagé.
// Usage : node shot-alterne.mjs <prefixe> [base] [cdp]
//   ex. node shot-alterne.mjs avant http://127.0.0.1:4391/
// Ouvre ses PROPRES contextes (jamais l'onglet authentifié), les ferme à la fin.
// Mesure : CLS cumulé (défilement de toute la galerie), cadence rAF pendant le défilement,
// débordement horizontal, état des vignettes (anime / pause / statique).
import { chromium } from 'playwright'
const PREFIXE = process.argv[2] || 'apres'
const BASE = process.argv[3] || 'http://127.0.0.1:4391/'
const CDP = process.argv[4] || 'http://127.0.0.1:9222'
const OUT = new URL('../shots-alterne/', import.meta.url).pathname
import { mkdirSync } from 'node:fs'
mkdirSync(OUT, { recursive: true })

const VUES = [
  { nom: 'desktop', w: 1440, h: 900, reduit: false, pieces: [0, 6, 9] },
  { nom: 'desktop-reduit', w: 1440, h: 900, reduit: true, pieces: [5, 7] },
  { nom: 'mobile', w: 390, h: 844, reduit: false, pieces: [0, 8, 10] }
]
const browser = await chromium.connectOverCDP(CDP)
let echecs = 0
for (const v of VUES) {
  const mobile = v.w < 500
  const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: v.reduit ? 'reduce' : 'no-preference', serviceWorkers: 'block' })
  const page = await ctx.newPage()
  const erreurs = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/WebGL/.test(m.text())) erreurs.push(m.text()) })  // WebGL : héros 3D sur llvmpipe (environnement CDP), hors périmètre
  await page.goto(BASE, { waitUntil: 'load' })
  // bandeau d'audience hors capture (choix « non » mémorisé), puis rechargement
  await page.evaluate(() => localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })))
  await page.reload({ waitUntil: 'load' })
  // CLS : observateur posé après load avec buffered:true (addInitScript fait tomber l'onglet CDP partagé)
  await page.evaluate(() => {
    window.__cls = 0
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.waitForTimeout(800)
  // parcours complet de la galerie (charge les modules à la demande, mesure CLS + cadence)
  const m = await page.evaluate(async () => {
    const ol = document.getElementById('mu-pieces')
    const y0 = ol.getBoundingClientRect().top + scrollY - innerHeight
    const y1 = ol.getBoundingClientRect().bottom + scrollY
    let n = 0, pire = 0
    await new Promise((r) => {
      let prec = performance.now(); const t0 = prec
      const f = (t) => { n++; pire = Math.max(pire, t - prec); prec = t; const p = Math.min(1, (t - t0) / 6000); scrollTo(0, y0 + (y1 - y0) * p); if (p < 1) requestAnimationFrame(f); else r() }
      requestAnimationFrame(f)
    })
    return { fps: Math.round(n / 6), pireMs: Math.round(pire) }
  })
  for (const i of v.pieces) {
    await page.evaluate((i) => {
      const li = document.querySelector(`#mu-pieces .mu-piece[data-i="${i}"]`)
      const b = li.getBoundingClientRect()
      scrollTo(0, b.top + scrollY - (innerHeight - b.height) / 2)
    }, i)
    await page.waitForTimeout(2600)
    await page.screenshot({ path: `${OUT}${PREFIXE}-${v.nom}-piece${i}.png` })
  }
  const etat = await page.evaluate(() => ({
    cls: Math.round(window.__cls * 10000) / 10000,
    debordeX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    vignettes: [...document.querySelectorAll('.mu-vignette')].map((e) => e.dataset.etat || '?').join(','),
    hidden: [...document.querySelectorAll('.mu-vignette')].every((e) => e.getAttribute('aria-hidden') === 'true')
  }))
  const ko = erreurs.length || etat.debordeX
  if (ko) echecs++
  console.log(`${ko ? 'KO' : 'OK'} ${v.nom} défilement ${m.fps} fps (pire ${m.pireMs} ms) · CLS ${etat.cls} · vignettes [${etat.vignettes}] aria-hidden=${etat.hidden}${erreurs.length ? ' · ERREURS ' + erreurs.join(' | ') : ''}${etat.debordeX ? ' · DÉBORDEMENT X' : ''}`)
  await ctx.close()
}
// pas de browser.close() : on ne ferme que NOS contextes, le Chromium partagé reste vivant
process.exit(echecs ? 1 : 0)
