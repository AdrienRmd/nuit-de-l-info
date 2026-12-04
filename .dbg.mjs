import { chromium } from '/home/ubuntu/nuit-de-l-info/vitrine/node_modules/playwright/index.mjs'
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222')
for (const [w,h] of [[1366,768],[1280,720],[1920,1080],[1024,768]]) {
const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' })
const page = await ctx.newPage()
await page.goto('http://127.0.0.1:4377/', { waitUntil: 'load' })
await page.evaluate(() => { const g = document.querySelector('.mu-galerie'); scrollTo(0, g.getBoundingClientRect().top + scrollY + 260) })
await page.waitForTimeout(1500)
console.log(w,h, JSON.stringify(await page.evaluate(() => { const b=document.getElementById('mu-bandeau').getBoundingClientRect(); return { bh: Math.round(b.height), bw: Math.round(b.width), basHorloge: Math.round(document.getElementById('mu-horloge').getBoundingClientRect().bottom) } })))
await ctx.close() }
process.exit(0)
