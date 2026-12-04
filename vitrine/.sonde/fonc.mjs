import { chromium } from 'playwright'
const b = await chromium.connectOverCDP('http://127.0.0.1:9222')
for (const vp of [{ width: 390, height: 844, m: true }, { width: 820, height: 1180, m: true }, { width: 1440, height: 900 }]) {
  const ctx = await b.newContext({ viewport: vp, isMobile: !!vp.m, hasTouch: !!vp.m, serviceWorkers: 'block' })
  const p = await ctx.newPage()
  const err = []; p.on('pageerror', (e) => err.push(e.message))
  await p.goto('http://127.0.0.1:4393/', { waitUntil: 'load' })
  await p.evaluate(() => localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })))
  for (const pg of ['index.html', 'boutique.html?p=velo', 'asso.html', 'cyber.html', 'jury.html', 'traversee.html']) {
    await p.goto('http://127.0.0.1:4393/' + pg, { waitUntil: 'load' }); await p.waitForTimeout(600)
    const r = await p.evaluate(() => { const bl = [...document.querySelectorAll('.replie')]; return `${bl.length} blocs, ${bl.filter((e) => !e.querySelector('.replie-bouton').hidden).length} coupés` })
    console.log(vp.width, pg, r)
  }
  if (err.length) console.log('ERREURS', err)
  await ctx.close()
}
await b.close().catch(()=>{})
