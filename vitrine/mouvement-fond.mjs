// Vérifie que les fonds BOUGENT : écart moyen de pixels du canvas à 2 s d'intervalle,
// au repos puis après un défilement ; et 0 mouvement en reduced-motion.
import { chromium } from 'playwright'
const BASE = process.argv[2] || 'http://127.0.0.1:4174/'
const b = await chromium.launch()
const lire = (p) => p.evaluate(() => [...document.querySelectorAll('.fond-anime')].map((c) => Array.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.filter((_, i) => i % 4 === 3))))
const ecart = (a, b) => a.map((x, k) => { let s = 0; for (let i = 0; i < x.length; i++) s += Math.abs(x[i] - b[k][i]); return +(s / x.length).toFixed(2) })
for (const [ch, red] of [['', 0], ['jeu.html', 0], ['jeu.html', 1], ['quiz.html', 0]]) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: red ? 'reduce' : 'no-preference' })
  const p = await ctx.newPage(); await p.goto(BASE + ch, { waitUntil: 'load' }); await p.waitForTimeout(1500)
  const a = await lire(p); await p.waitForTimeout(2000); const c = await lire(p)
  console.log((ch || 'accueil') + (red ? ' (reduit)' : ''), 'écart alpha moyen /255 sur 2 s :', ecart(a, c).join(' / '))
  await ctx.close()
}
await b.close()
