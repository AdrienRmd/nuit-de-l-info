// Bandeau de la pièce affichée (frise du hall) : captures + mesures, via le
// Chrome visible (CDP) dans un contexte ISOLÉ (aucun onglet existant touché,
// contexte fermé à la fin).
// Usage : node shot-bandeau.mjs <base> [cdp]   ex. node shot-bandeau.mjs http://127.0.0.1:4377/
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const BASE = process.argv[2] || 'http://127.0.0.1:4377/'
const CDP = process.argv[3] || 'http://127.0.0.1:9222'
const OUT = new URL('../shots-bandeau/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })

const browser = await chromium.connectOverCDP(CDP)
let echecs = 0
const ko = (m) => { echecs++; console.log('KO ' + m) }

async function ouvrir(vue, w, h, reduit) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 3 : 1, isMobile: w < 500, hasTouch: w < 500, reducedMotion: reduit ? 'reduce' : 'no-preference', serviceWorkers: 'block' })
  const page = await ctx.newPage()
  await page.emulateMedia({ reducedMotion: reduit ? 'reduce' : 'no-preference' })
  const erreurs = []
  // VPS sans GPU : le WebGL de three.js (héros) échoue AVANT tout bandeau — bruit préexistant, ignoré
  const bruit = (t) => /WebGL/.test(t)
  page.on('pageerror', (e) => { if (!bruit(e.message)) erreurs.push(e.message) })
  page.on('console', (m) => { if (m.type() === 'error' && !bruit(m.text())) erreurs.push(m.text()) })
  await page.addInitScript(() => {
    window.__cls = 0
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.goto(BASE, { waitUntil: 'load' })
  // bandeau de consentement (mesure d'audience) : refusé, il masquerait la colonne
  await page.getByRole('button', { name: /Refuser|Decline|Refuse/ }).first().click({ timeout: 2500 }).catch(() => {})
  // la galerie : horloge collante à gauche
  await page.evaluate(() => { const g = document.querySelector('.mu-galerie'); scrollTo(0, g.getBoundingClientRect().top + scrollY + 260) })
  await page.waitForTimeout(1500)
  return { ctx, page, erreurs }
}

// amène l'horloge sur une pièce (clavier du slider : Début, puis Page+ autant de fois que de pièces)
const ANNEES = [2012, 2015, 2016, 2020, 2021, 2022, 2024, 2026, 2034, 2039, 2046]
async function viser(page, annee) {
  await page.focus('#mu-poignee')
  await page.keyboard.press('Home')
  await page.waitForTimeout(60)
  for (let i = 0; i <= ANNEES.indexOf(annee); i++) { await page.keyboard.press('PageUp'); await page.waitForTimeout(60) }
  await page.waitForTimeout(1600)
}

const etat = (page) => page.evaluate(() => {
  const b = document.getElementById('mu-bandeau'), h = document.getElementById('mu-horloge')
  const rb = b.getBoundingClientRect(), rh = h.getBoundingClientRect()
  const toile = b.querySelector('canvas')
  return {
    affiche: getComputedStyle(b).display !== 'none', h: Math.round(rb.height), w: Math.round(rb.width),
    basHorloge: Math.round(rh.bottom), vh: innerHeight, etat: b.dataset.etat, nature: b.dataset.nature,
    toile: toile ? `${toile.width}x${toile.height}` : null, annee: document.getElementById('mu-annee').textContent,
    legende: document.getElementById('mu-legende-annee').textContent, cls: Number(window.__cls.toFixed(4)),
    debordeX: document.documentElement.scrollWidth > document.documentElement.clientWidth
  }
})

const fps = (page) => page.evaluate(() => new Promise((r) => {
  let n = 0, pire = 0, prec = performance.now(); const t0 = prec
  const f = (t) => { n++; pire = Math.max(pire, t - prec); prec = t; if (t - t0 < 2000) requestAnimationFrame(f); else r({ fps: Math.round(n * 1000 / (t - t0)), pireMs: Math.round(pire) }) }
  requestAnimationFrame(f)
}))

/* ---------- desktop 1440 : trois pièces animées + une en reduced-motion ---------- */
{
  const { ctx, page, erreurs } = await ouvrir('desktop', 1440, 900, false)
  for (const a of [2020, 2022, 2024, 2039]) {
    await viser(page, a)
    const e = await etat(page)
    await page.screenshot({ path: `${OUT}bandeau-${a}-desktop.png` })
    console.log(`desktop ${a} ${JSON.stringify(e)}`)
    if (!e.affiche || e.legende !== String(a) || e.etat !== 'anime') ko(`desktop ${a} : bandeau ${JSON.stringify(e)}`)
    if (e.basHorloge > e.vh) ko(`desktop ${a} : colonne collante plus haute que l'écran (${e.basHorloge} > ${e.vh})`)
  }
  // fondu interruptible : balayage rapide de la frise (Début → Fin) en plein vol
  await page.focus('#mu-poignee'); await page.keyboard.press('Home'); await page.waitForTimeout(90); await page.keyboard.press('End')
  const m = await fps(page)
  await page.waitForTimeout(600)
  const e = await etat(page)
  // coût propre du bandeau : même vue, bandeau à l'arrêt (référence) puis animé
  const repos = await fps(page)
  const sans = await page.evaluate(() => new Promise((r) => {
    // référence : on coupe la boucle du bandeau en le sortant de l'écran (IntersectionObserver)
    const b = document.getElementById('mu-bandeau'); b.style.visibility = 'hidden'; b.style.transform = 'translateY(-200vh)'
    setTimeout(() => { let n = 0; const t0 = performance.now(); const f = (t) => { n++; if (t - t0 < 2000) requestAnimationFrame(f); else { b.style.transform = ''; b.style.visibility = ''; r({ fps: Math.round(n * 1000 / (t - t0)), etat: b.dataset.etat }) } }; requestAnimationFrame(f) }, 400)
  }))
  console.log(`desktop balayage → ${e.legende} · cadence balayage ${m.fps} fps (pire ${m.pireMs} ms) · repos avec bandeau ${repos.fps} fps · sans bandeau (${sans.etat}) ${sans.fps} fps · CLS ${e.cls}`)
  if (repos.fps < sans.fps - 6) ko(`le bandeau coûte ${sans.fps - repos.fps} fps`)
  if (e.cls > 0.1) ko(`CLS ${e.cls}`)
  if (erreurs.length) ko('erreurs desktop : ' + erreurs.join(' | '))
  await ctx.close()
}

/* ---------- desktop 1440, prefers-reduced-motion : image fixe de la pièce ---------- */
{
  const { ctx, page, erreurs } = await ouvrir('desktop', 1440, 900, true)
  await viser(page, 2026)
  const e = await etat(page)
  await page.screenshot({ path: `${OUT}bandeau-2026-desktop-reduit.png` })
  console.log(`reduit 2026 ${JSON.stringify(e)}`)
  if (!e.affiche || e.etat !== 'statique' || e.legende !== '2026') ko('reduit : ' + JSON.stringify(e))
  // pas de bandeau mort : la pièce suivante redessine l'image
  const avant = await page.$eval('#mu-bandeau canvas', (c) => c.toDataURL().length)
  await viser(page, 2034)
  const apres = await page.$eval('#mu-bandeau canvas', (c) => c.toDataURL().length)
  await page.screenshot({ path: `${OUT}bandeau-2034-desktop-reduit.png` })
  console.log(`reduit 2034 · image changée : ${avant !== apres}`)
  if (avant === apres) ko('reduit : image inchangée au changement de pièce')
  if (erreurs.length) ko('erreurs reduit : ' + erreurs.join(' | '))
  await ctx.close()
}

/* ---------- mobile 390 : frise intacte, aucun bandeau ---------- */
{
  const { ctx, page, erreurs } = await ouvrir('mobile', 390, 844, false)
  await page.waitForTimeout(800)
  const e = await etat(page)
  await page.screenshot({ path: `${OUT}bandeau-mobile-390.png` })
  console.log(`mobile ${JSON.stringify(e)}`)
  if (e.affiche || e.h !== 0 || e.debordeX) ko('mobile : ' + JSON.stringify(e))
  if (e.cls > 0.1) ko(`mobile CLS ${e.cls}`)
  if (erreurs.length) ko('erreurs mobile : ' + erreurs.join(' | '))
  await ctx.close()
}

// pas de browser.close() : on ne ferme QUE nos contextes (le Chrome visible reste)
console.log(echecs ? `${echecs} échec(s)` : 'bandeau : tout est vert')
process.exit(echecs ? 1 : 0)
