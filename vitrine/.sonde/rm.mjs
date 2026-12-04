import { chromium } from 'playwright'
const b = await chromium.connectOverCDP('http://127.0.0.1:9222')
const ctx = await b.newContext({ viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' })
const p = await ctx.newPage()
await p.goto('http://127.0.0.1:4393/index.html', { waitUntil: 'load' })
await p.emulateMedia({ reducedMotion: 'reduce' })
await p.waitForTimeout(500)
console.log(await p.evaluate(() => {
  const r = document.querySelector('.mu-recit-texte'); const c = r.querySelector('.replie-corps')
  return { mm: matchMedia('(prefers-reduced-motion: reduce)').matches, h: getComputedStyle(r).getPropertyValue('--replie-h'), ch: c.clientHeight, sh: c.scrollHeight, hidden: r.querySelector('.replie-bouton').hidden, tr: getComputedStyle(c).transitionDuration }
}))
await ctx.close(); await b.close().catch(()=>{})
