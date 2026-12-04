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
  const yy = el.getBoundingClientRect().top + 20, xx = 300
  const out = []
  for (const e of document.querySelectorAll('*')) {
    const c = getComputedStyle(e)
    const rr = e.getBoundingClientRect()
    if (rr.top <= yy && rr.bottom >= yy && rr.left <= xx && rr.right >= xx && (c.position === 'fixed' || c.position === 'absolute' || c.position === 'sticky' || e.tagName === 'CANVAS'))
      out.push(`${e.tagName}.${e.className} ${c.position} z${c.zIndex} pe${c.pointerEvents} op${c.opacity} ${Math.round(rr.top)}-${Math.round(rr.bottom)}`)
    for (const ps of ['::before', '::after']) { const s = getComputedStyle(e, ps); if (s.content !== 'none' && s.content !== 'normal' && (s.position === 'fixed' || s.position === 'absolute')) { if (rr.top < yy + 400 && rr.bottom > yy - 400) out.push(`PSEUDO ${e.tagName}.${e.className}${ps} ${s.position} z${s.zIndex} bg:${s.backgroundImage.slice(0,80)} ${s.backgroundColor}`) } }
  }
  return out
})
console.log(r.join('\n'))
await ctx.close(); await b.close().catch(()=>{})
