import { chromium } from 'playwright'
const b = await chromium.connectOverCDP('http://127.0.0.1:9222')
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' })
const p = await ctx.newPage()
await p.goto('http://127.0.0.1:4393/', { waitUntil: 'load' })
await p.evaluate(() => localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })))
for (const pg of ['index','jeu','quiz','boutique','boutique?p=velo','a-propos','asso','traversee','cyber','stats','jury','espace','connexion']) {
  await p.goto(`http://127.0.0.1:4393/${pg.replace(/^(\w[\w-]*)/, '$1.html')}`, { waitUntil: 'load' })
  await p.waitForTimeout(700)
  const r = await p.evaluate(() => [...document.querySelectorAll('main p, main blockquote, main dd, main li')].filter((e) => {
    if (e.closest('nav,.cy-enigme,footer')) return false
    const lh = parseFloat(getComputedStyle(e).lineHeight) || 20
    const lignes = Math.round(e.getBoundingClientRect().height / lh)
    e.__l = lignes
    return lignes >= 4 && ![...e.children].some((c) => /^(P|LI|DIV|UL|OL)$/.test(c.tagName))
  }).map((e) => `${e.__l}L ${e.tagName}.${(e.className||'').toString().slice(0,40)} [${e.parentElement.className.toString().slice(0,30)}] ${e.dataset.t||''} «${e.textContent.trim().slice(0,40)}»`))
  console.log('==', pg); console.log(r.join('\n'))
}
await ctx.close(); await b.close().catch(()=>{})
