// PDF du défi « Conforme by design » : docs/conforme/registre.html → docs/conforme-registre.pdf
// (A4, ≤ 4 pages, vérifié). Usage : npm run pdf:registre
// Captures (docs/conforme/captures/*.png) : node test-conforme.mjs --captures
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
const ICI = new URL('.', import.meta.url).pathname
const SRC = ICI + '../docs/conforme/registre.html'
const OUT = ICI + '../docs/conforme-registre.pdf'
const nav = await chromium.launch()
const p = await nav.newPage()
await p.goto('file://' + SRC, { waitUntil: 'networkidle' })
await p.evaluate(() => document.fonts.ready)
await p.pdf({ path: OUT, format: 'A4', printBackground: true, preferCSSPageSize: true })
await nav.close()
const pages = Number((execFileSync('pdfinfo', [OUT]).toString().match(/Pages:\s+(\d+)/) || [])[1])
console.log(`${OUT} : ${pages} page(s)`)
if (!(pages >= 1 && pages <= 4)) { console.error('KO : 4 pages maximum'); process.exit(1) }
