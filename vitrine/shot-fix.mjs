// Re-captures ciblées des correctifs verdict (préfixe fix-). Usage : node shot-fix.mjs [base]
import { chromium } from 'playwright'
const BASE = process.argv[2] || 'http://127.0.0.1:8099/ndi2026/'
const OUT = new URL('../shots-pivot/', import.meta.url).pathname
const b = await chromium.launch()
const ctx = (w, h) => b.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 500 })

// verrou 03 mobile
{
  const p = await (await ctx(390, 844)).newPage()
  await p.goto(BASE + 'jeu.html'); await p.waitForTimeout(800)
  await p.click('#g-start').catch(() => {}); await p.waitForTimeout(500)
  const btns = await p.$$('#verrous .verrou'); await btns[2]?.click(); await p.waitForTimeout(900)
  const r = await p.evaluate(() => {
    const pre = document.querySelector('#p-content pre'); if (!pre) return 'pas de pre'
    const ko = [...pre.querySelectorAll('.ln-ko')].filter((s) => s.textContent === '404')
    const pr = pre.getBoundingClientRect()
    return { sw: pre.scrollWidth, cw: pre.clientWidth, fs: getComputedStyle(pre).fontSize, visibles404: ko.filter((s) => s.getBoundingClientRect().right <= pr.right).length + '/' + ko.length, debordePage: document.documentElement.scrollWidth > innerWidth }
  })
  console.log('verrou03', JSON.stringify(r))
  await p.$eval('#p-content', (e) => e.scrollIntoView({ block: 'center' })).catch(() => {}); await p.waitForTimeout(400)
  await p.screenshot({ path: OUT + 'fix-verrou03-mobile.png' })
}

// accueil s2 / s4 (+ s3 desktop)
for (const [v, w, h] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
  const p = await (await ctx(w, h)).newPage()
  await p.goto(BASE); await p.waitForTimeout(2000)
  const liste = v === 'desktop' ? [2, 3, 4] : [2, 4]
  for (const i of liste) {
    await p.evaluate((i) => document.getElementById('hero-' + i).scrollIntoView(), i); await p.waitForTimeout(1600)
    await p.screenshot({ path: `${OUT}fix-accueil-${v}-s${i}.png` })
  }
}

// quiz desktop
{
  const p = await (await ctx(1280, 900)).newPage()
  await p.goto(BASE + 'quiz.html'); await p.waitForTimeout(1200)
  const r = await p.evaluate(() => ({ question: Math.round(document.getElementById('q-question').getBoundingClientRect().bottom), options: [...document.querySelectorAll('.quiz-opt')].map((o) => Math.round(o.getBoundingClientRect().bottom)) }))
  console.log('quiz', JSON.stringify(r))
  await p.screenshot({ path: OUT + 'fix-quiz-desktop.png' })
}

// fiche vélo
for (const [v, w, h] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
  const p = await (await ctx(w, h)).newPage()
  await p.goto(BASE + 'boutique.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200)
  await p.click('#sw-velo'); await p.waitForTimeout(900)
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)) } })
  const pre = await p.$('.terminal pre')
  if (pre) {
    await pre.evaluate((e) => { e.scrollIntoView({ block: 'center' }); e.scrollTop = e.scrollHeight }); await p.waitForTimeout(700)
    console.log('velo', v, JSON.stringify(await pre.evaluate((e) => e.textContent.slice(-30))))
  } else console.log('velo', v, 'pre introuvable')
  await p.screenshot({ path: `${OUT}fix-velo-${v}.png` })
}
await b.close()
