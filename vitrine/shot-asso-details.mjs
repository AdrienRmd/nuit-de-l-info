// Captures « asso-details » : compilateur-constellation (bloc qui) + bloc
// coordonnées (contact), via le Chromium partagé (CDP 9222). Contextes propres,
// fermés à la fin ; aucun autre onglet touché.
// Usage : node shot-asso-details.mjs [base]   → ../shots-asso-details/*.png + JSON
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const BASE = process.argv[2] || 'http://127.0.0.1:4197/'
const OUT = new URL('../shots-asso-details/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222')
const VUES = [
  ['1440-fr', 1440, 900, false, 'fr', 'no-preference'],
  ['1440-en', 1440, 900, false, 'en', 'no-preference'],
  ['390-fr', 390, 844, true, 'fr', 'no-preference'],
  ['390-en', 390, 844, true, 'en', 'no-preference'],
  ['1440-fr-reduit', 1440, 900, false, 'fr', 'reduce'],
  ['390-fr-reduit', 390, 844, true, 'fr', 'reduce']
]
const res = {}
for (const [nom, w, h, mobile, langue, rm] of VUES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: rm, serviceWorkers: 'block' })
  await ctx.addInitScript((l) => {
    try { if (l === 'en') localStorage.setItem('aube.langue', 'en'); localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })) } catch {}
  }, langue)
  const p = await ctx.newPage()
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()) })
  await p.goto(BASE + 'asso.html?nosw=1', { waitUntil: 'load' })
  await p.waitForTimeout(800)
  // bloc qui : amené au centre, frame en cours de frappe puis état final
  await p.evaluate(() => document.getElementById('asso-qui').scrollIntoView({ block: 'center' }))
  if (rm === 'no-preference') {
    await p.waitForTimeout(1500)
    await p.locator('#asso-qui').screenshot({ path: `${OUT}qui-${nom}-frappe.png` })
  }
  await p.waitForTimeout(rm === 'reduce' ? 600 : 5200)
  await p.locator('#asso-qui').screenshot({ path: `${OUT}qui-${nom}.png` })
  const etat = await p.evaluate(() => {
    const b = document.querySelector('.asso-compil'), t = document.querySelector('#asso-qui .bloc-titre')
    const rb = b.getBoundingClientRect(), rt = t.getBoundingClientRect()
    return { classes: b.className, aDroite: rb.left >= rt.right - 1, boite: [Math.round(rb.left), Math.round(rb.top), Math.round(rb.width), Math.round(rb.height)] }
  })
  // bloc contact
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)) } })
  await p.evaluate(() => document.getElementById('asso-contact').scrollIntoView({ block: 'center' }))
  await p.waitForTimeout(1600)
  await p.locator('#asso-contact').screenshot({ path: `${OUT}contact-${nom}.png` })
  const contact = await p.evaluate(() => ({
    lignes: [...document.querySelectorAll('#asso-coordonnees .asso-contact-ligne:not([hidden])')].map((l) => l.innerText.replace(/\s+/g, ' ').trim()),
    mailto: [...document.querySelectorAll('#asso-coordonnees a[href^="mailto:"]')].map((a) => a.getAttribute('href')),
    attenteVisible: !document.getElementById('asso-attente').hidden,
    debord: document.documentElement.scrollWidth - innerWidth,
    lang: document.documentElement.lang
  }))
  res[nom] = { ...etat, ...contact, erreurs }
  await ctx.close()
}
console.log(JSON.stringify(res, null, 1))
process.exit(0)   // jamais browser.close() : Chromium partagé
