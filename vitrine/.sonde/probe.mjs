import { chromium } from 'playwright'
const b = await chromium.connectOverCDP('http://127.0.0.1:9222')
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' })
const p = await ctx.newPage()
await p.goto('http://127.0.0.1:4393/', { waitUntil: 'load' })
await p.evaluate(() => localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })))
await p.reload({ waitUntil: 'load' })
const r = await p.evaluate(async () => {
  const el = document.querySelector('.mu-plan-titre')
  const y = el.getBoundingClientRect().top + scrollY - 300
  for (let k = 1; k <= 20; k++) { scrollTo(0, (y * k) / 20); await new Promise((r) => setTimeout(r, 40)) }
  await new Promise((r) => setTimeout(r, 1500))
  const b = el.getBoundingClientRect()
  const pile = document.elementsFromPoint(b.left + 30, b.top + b.height / 2).slice(0, 6).map((e) => e.tagName + '.' + e.className + ' z' + getComputedStyle(e).zIndex + ' pos' + getComputedStyle(e).position)
  const cs = getComputedStyle(el)
  const anc = []; for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e); if (c.opacity !== '1' || c.filter !== 'none' || c.mixBlendMode !== 'normal') anc.push(e.className + ' op' + c.opacity + ' f' + c.filter + ' ' + c.mixBlendMode) }
  return { pile, color: cs.color, anc, top: b.top }
})
console.log(JSON.stringify(r, null, 1))
await p.screenshot({ path: '/home/ubuntu/ndi-lanes/shots-texte/probe.png' })
await ctx.close(); await b.close().catch(()=>{})
