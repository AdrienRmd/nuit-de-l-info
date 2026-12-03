// Captures + mesures de la barre de menu mobile (avant/après).
// Usage : node shot-menu.mjs <phase:avant|apres> [base]
// Sorties : ../shots-pivot/menu-<phase>-*.png + résumé JSON (CLS, débordement, cibles).
import { chromium } from 'playwright'
const PHASE = process.argv[2] || 'apres'
const BASE = process.argv[3] || 'http://127.0.0.1:8131/ndi2026/'
const OUT = new URL('../shots-pivot/', import.meta.url).pathname
const PAGES = [['accueil', ''], ['jeu', 'jeu.html'], ['quiz', 'quiz.html'], ['boutique', 'boutique.html'], ['equipe', 'a-propos.html'], ['espace', 'connexion.html'], ['mentions', 'mentions-legales.html']]
const browser = await chromium.launch()
const res = { phase: PHASE, pages: {} }

async function contexte(w, h, mobile, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, ...opts })
  await ctx.addInitScript(() => {
    window.__cls = 0
    try {
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value })
        .observe({ type: 'layout-shift', buffered: true })
    } catch {}
  })
  return ctx
}

const ctxM = await contexte(390, 844, true)
for (const [nom, chemin] of PAGES) {
  const page = await ctxM.newPage()
  const erreurs = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()) })
  await page.goto(BASE + chemin, { waitUntil: 'load' })
  await page.waitForTimeout(nom === 'accueil' ? 2500 : 1500)
  const cls = await page.evaluate(() => window.__cls)
  await page.screenshot({ path: `${OUT}menu-${PHASE}-${nom}-mobile.png` })
  // bas de page : le pied doit rester lisible au-dessus de toute barre fixe
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)) } scrollTo(0, document.body.scrollHeight) })
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}menu-${PHASE}-${nom}-mobile-bas.png` })
  const m = await page.evaluate(() => {
    const nav = document.querySelector('.barre-nav')
    const r = nav.getBoundingClientRect()
    const dernier = document.querySelector('.pied-liens li:last-child a')
    const rd = dernier && dernier.getBoundingClientRect()
    const liens = [...nav.querySelectorAll('a')].map((a) => { const b = a.getBoundingClientRect(); return { t: a.textContent.trim(), w: Math.round(b.width), h: Math.round(b.height), visible: b.right <= innerWidth + 1 && b.left >= -1 } })
    return {
      debordeX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      nav: { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) },
      liens,
      piedMasque: !!(rd && rd.bottom > r.top && r.top > innerHeight / 2),
      courant: document.querySelector('.barre-nav [aria-current="page"]')?.textContent.trim() || null,
      langueVisible: (() => { const l = document.querySelector('.langue'); if (!l) return false; const b = l.getBoundingClientRect(); return b.width > 0 && b.top >= 0 && b.bottom <= innerHeight })(),
      cdVisible: (() => { const c = document.getElementById('countdown'); const b = c.getBoundingClientRect(); return c.hidden || (b.width > 0 && b.bottom <= innerHeight) })()
    }
  })
  res.pages[nom] = { cls: +cls.toFixed(4), erreurs, ...m }
  await page.close()
}

// EN : bas de page + barre (le libellé anglais doit tenir)
{
  const page = await ctxM.newPage()
  await page.goto(BASE + 'boutique.html', { waitUntil: 'load' })
  await page.waitForTimeout(800)
  await page.click('[data-langue-choix="en"]')
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}menu-${PHASE}-en-mobile.png` })
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}menu-${PHASE}-en-mobile-bas.png` })
  res.en = await page.evaluate(() => [...document.querySelectorAll('.barre-nav a')].map((a) => a.textContent.trim()))
  await page.click('[data-langue-choix="fr"]')
  await page.close()
}

// focus clavier (Tab depuis le haut de page) — on capture le 2e lien de nav focalisé
{
  const page = await ctxM.newPage()
  await page.goto(BASE + 'quiz.html', { waitUntil: 'load' })
  await page.waitForTimeout(800)
  let ok = false
  for (let i = 0; i < 12 && !ok; i++) {
    await page.keyboard.press('Tab')
    ok = await page.evaluate(() => document.activeElement?.matches?.('.barre-nav li:nth-child(2) a'))
  }
  if (!ok) { await page.focus('.barre-nav li:nth-child(2) a'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab') }
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${OUT}menu-${PHASE}-focus-mobile.png` })
  res.focus = await page.evaluate(() => { const a = document.activeElement; return { lien: a?.textContent.trim(), outline: getComputedStyle(a).outlineStyle } })
  await page.close()
}

// appui maintenu (état pressé, avant relâchement)
{
  const page = await ctxM.newPage()
  await page.goto(BASE + 'jeu.html', { waitUntil: 'load' })
  await page.waitForTimeout(800)
  const b = await page.locator('.barre-nav li:nth-child(3) a').boundingBox()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(160)
  await page.screenshot({ path: `${OUT}menu-${PHASE}-presse-mobile.png` })
  await page.mouse.up()
  await page.close()
}

// reduced-motion + desktop 1440 (doit rester identique)
{
  const ctxR = await contexte(390, 844, true, { reducedMotion: 'reduce' })
  const page = await ctxR.newPage()
  await page.goto(BASE + 'a-propos.html', { waitUntil: 'load' })
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${OUT}menu-${PHASE}-reduit-mobile.png` })
  await ctxR.close()
}
const ctxD = await contexte(1440, 900, false)
res.desktop = {}
for (const [nom, chemin] of [['accueil', ''], ['jeu', 'jeu.html'], ['boutique', 'boutique.html']]) {
  const page = await ctxD.newPage()
  await page.goto(BASE + chemin, { waitUntil: 'load' })
  await page.waitForTimeout(nom === 'accueil' ? 2500 : 1200)
  await page.evaluate(() => { document.getElementById('countdown').style.visibility = 'hidden' })   // le chrono change à chaque seconde
  await page.screenshot({ path: `${OUT}menu-${PHASE}-desktop-${nom}.png`, clip: { x: 0, y: 0, width: 1440, height: 120 } })
  res.desktop[nom] = await page.evaluate(() => { const n = document.querySelector('.barre-nav'); const r = n.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), cls: +window.__cls.toFixed(4) } })
  await page.close()
}
console.log(JSON.stringify(res, null, 1))
await browser.close()
