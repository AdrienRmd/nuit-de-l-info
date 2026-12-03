// Test fonctionnel du FPS adaptatif du fond animé (src/lib/fond-anime.js).
// rAF remplacé par une horloge à cadence fixe (setTimeout) → résultat déterministe.
// Usage : node test-fps-fond.mjs [base]   (défaut : vite preview 4174)
import { chromium } from 'playwright'
const BASE = process.argv[2] || 'http://127.0.0.1:4174/'
const horloge = (hz) => `(() => {
  const ms = ${1000 / hz}
  window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), ms)
  window.cancelAnimationFrame = (id) => clearTimeout(id)
})()`
const browser = await chromium.launch()
let echecs = 0
const verifier = (ok, msg) => { if (!ok) echecs++; console.log(`${ok ? 'OK' : 'KO'} ${msg}`) }
const qualite = (page) => page.evaluate(() => [...document.querySelectorAll('.fond-anime')].map((c) => `${c.dataset.etat}/${c.dataset.qualite}`).join(','))

async function scenario(nom, { hz, reduit, chemins, attendu, attente = 7500 }) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: reduit ? 'reduce' : 'no-preference' })
  if (hz) await ctx.addInitScript(horloge(hz))
  const page = await ctx.newPage()
  const err = []
  page.on('pageerror', (e) => err.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') err.push(m.text()) })
  for (const [i, chemin] of chemins.entries()) {
    await page.goto(BASE + chemin, { waitUntil: 'load' })
    await page.waitForTimeout(i === 0 ? attente : 600)   // pages suivantes : le repli doit être immédiat (session)
    const q = await qualite(page)
    const memo = await page.evaluate(() => sessionStorage.getItem('aube-fond-repli'))
    verifier(q && q.split(',').every((x) => x.endsWith('/' + attendu[i])) && !err.length, `${nom} ${chemin || 'accueil'} → ${q} (session=${memo}) ${err.join(' | ')}`)
  }
  await ctx.close()
}

await scenario('25 Hz', { hz: 25, chemins: ['', 'jeu.html'], attendu: ['repli', 'repli'] })
await scenario('25 Hz quiz', { hz: 25, chemins: ['quiz.html'], attendu: ['repli'] })
await scenario('60 Hz', { hz: 60, chemins: ['', 'quiz.html'], attendu: ['plein', 'plein'] })
await scenario('reduced-motion', { hz: 25, reduit: true, chemins: ['quiz.html'], attendu: ['plein'] })
await browser.close()
process.exit(echecs ? 1 : 0)
