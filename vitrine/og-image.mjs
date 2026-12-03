// Génère public/og-image.png (1200×630) depuis src/lib/og-image.js — `npm run og`.
// Zéro ressource externe : palette = variables.css, polices = public/fonts (data-URI).
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { CONFIG } from './src/config.js'
import { svgOg, lirePalette, OG_L, OG_H } from './src/lib/og-image.js'

const ici = import.meta.dirname
const b64 = (f) => readFileSync(resolve(ici, f)).toString('base64')
const pal = lirePalette(readFileSync(resolve(ici, 'src/styles/variables.css'), 'utf8'))
const svg = svgOg(CONFIG, pal, { fraunces: b64('public/fonts/fraunces-latin.woff2'), grotesk: b64('public/fonts/spacegrotesk-latin.woff2') })

const sortie = resolve(ici, 'public', CONFIG.meta.og.image)
const navigateur = await chromium.launch()
try {
  const page = await navigateur.newPage({ viewport: { width: OG_L, height: OG_H }, deviceScaleFactor: 1 })
  page.on('request', (r) => { if (!r.url().startsWith('data:') && r.url() !== 'about:blank') throw new Error(`requête externe : ${r.url()}`) })
  await page.setContent(`<!doctype html><html><body style="margin:0">${svg}</body></html>`)
  await page.evaluate(() => document.fonts.ready)
  const polices = await page.evaluate(() => ['Fraunces', 'Space Grotesk'].map((f) => document.fonts.check(`32px "${f}"`)))
  if (polices.includes(false)) throw new Error('polices embarquées non chargées')
  writeFileSync(sortie, await page.screenshot({ clip: { x: 0, y: 0, width: OG_L, height: OG_H }, type: 'png' }))
  console.log(`og-image → ${sortie}`)
} finally { await navigateur.close() }
