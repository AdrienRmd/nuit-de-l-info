// Barre d'onglets mobile (site.css ≤ 760 px) + nav desktop inchangée.
// Usage : node test-nav-mobile.mjs [base]   (défaut : banc local php -S)
// Tap RÉEL (écran tactile émulé) sur chaque onglet depuis chaque page.
import { chromium } from 'playwright'
const BASE = process.argv[2] || 'http://127.0.0.1:8099/ndi2026/'
const PAGES = ['', 'jeu.html', 'quiz.html', 'boutique.html', 'a-propos.html', 'asso.html', 'connexion.html', 'espace.html', 'mentions-legales.html', 'jury.html', 'traversee.html', 'cyber.html']
let ko = 0, n = 0
const ok = (c, m) => { n++; console.log((c ? '  OK ' : '  KO ') + m); if (!c) ko++ }
const browser = await chromium.launch()
const erreurs = []
const suivre = (page) => {
  page.on('pageerror', (e) => erreurs.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) erreurs.push(m.text()) })
}

console.log('1. mobile 390 : géométrie, a11y, rien de masqué')
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const page = await ctx.newPage()
suivre(page)
for (const p of PAGES) {
  await page.goto(BASE + p, { waitUntil: 'load' })
  await page.waitForTimeout(400)
  const m = await page.evaluate(() => {
    const nav = document.querySelector('nav.barre-nav')
    const r = nav.getBoundingClientRect()
    const liens = [...nav.querySelectorAll('a')].map((a) => a.getBoundingClientRect())
    const lang = document.querySelector('.langue').getBoundingClientRect()
    scrollTo(0, document.body.scrollHeight)
    const pied = [...document.querySelectorAll('.pied-liens a')].pop()
    return {
      fixe: getComputedStyle(nav).position === 'fixed',
      label: nav.getAttribute('aria-label'),
      basOk: Math.abs(innerHeight - r.bottom - 10) <= 2,
      n: liens.length,
      cibles: liens.every((b) => b.width >= 44 && b.height >= 44),
      dedans: liens.every((b) => b.left >= r.left - 0.5 && b.right <= r.right + 0.5),
      debordeX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      langue: lang.width > 0 && lang.top >= 0 && lang.bottom <= innerHeight,
      piedLibre: !pied || pied.getBoundingClientRect().bottom <= r.top,
      courants: nav.querySelectorAll('[aria-current="page"]').length,
      icones: nav.querySelectorAll('svg.nav-ico[aria-hidden="true"]').length === nav.querySelectorAll('a').length
    }
  })
  const nom = p || 'index'
  ok(m.fixe && m.basOk && m.label, `${nom} : capsule fixée en bas (landmark « ${m.label} »)`)
  ok(m.cibles && m.dedans, `${nom} : ${m.n} cibles ≥ 44 px, toutes dans la capsule`)
  ok(!m.debordeX && m.langue, `${nom} : 0 débordement horizontal, FR | EN visible`)
  ok(m.piedLibre, `${nom} : dernier lien du pied au-dessus de la capsule`)
  ok(m.icones && m.courants <= 1, `${nom} : icônes aria-hidden, aria-current ≤ 1`)
}

console.log('2. tap réel sur chaque onglet → bonne page + aria-current')
const cibles = await page.evaluate(() => [...document.querySelectorAll('.barre-nav a')].map((a) => a.getAttribute('href')))
for (let i = 0; i < cibles.length; i++) {
  const depart = i % 2 ? 'quiz.html' : 'mentions-legales.html'
  await page.goto(BASE + depart, { waitUntil: 'load' })
  await page.waitForTimeout(500)   // joueur.js peut réécrire le href « Espace » (connexion.html si déconnecté)
  const lien = page.locator('.barre-nav li').nth(i).locator('a')
  const href = (await lien.getAttribute('href')).replace('./', '/')
  await lien.tap()
  await page.waitForURL((u) => !u.pathname.endsWith('/' + depart), { timeout: 8000 }).catch(() => {})
  await page.waitForLoadState('load')
  await page.waitForTimeout(500)   // redirection éventuelle espace → connexion
  const etat = await page.evaluate(() => ({ url: location.pathname, courant: document.querySelector('.barre-nav [aria-current="page"]')?.closest('li') ? [...document.querySelectorAll('.barre-nav li')].indexOf(document.querySelector('.barre-nav [aria-current="page"]').closest('li')) : -1 }))
  const page2 = etat.url.slice(etat.url.lastIndexOf('/'))
  const attendu = page2 === href || (i === cibles.length - 1 && /\/(espace|connexion)\.html$/.test(page2))
  ok(attendu && etat.courant === i, `tap onglet ${i + 1} (${href}) → ${page2}, onglet courant n° ${etat.courant + 1}`)
}

console.log('3. clavier : focus visible dans la capsule')
await page.goto(BASE + 'quiz.html', { waitUntil: 'load' })
await page.focus('.barre-nav li:nth-child(3) a')
await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab')
const f = await page.evaluate(() => { const a = document.activeElement; const c = getComputedStyle(a); return a.matches('.barre-nav a') && c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2 })
ok(f, 'focus-visible : contour ≥ 2 px sur l’onglet')

console.log('4. EN : libellés traduits, icônes conservées')
await page.click('[data-langue-choix="en"]')
await page.waitForTimeout(300)
const en = await page.evaluate(() => [...document.querySelectorAll('.barre-nav a')].map((a) => [a.textContent.trim(), !!a.querySelector('svg')]))
ok(en[0][0] === 'Escape game' && en[3][0] === 'The team' && en.every((e) => e[1]), `EN : ${en.map((e) => e[0]).join(' · ')}`)
await page.click('[data-langue-choix="fr"]')
await ctx.close()

console.log('5. reduced-motion : appui sans mise à l’échelle')
const ctxR = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
const pr = await ctxR.newPage()
await pr.goto(BASE + 'jeu.html', { waitUntil: 'load' })
const b = await pr.locator('.barre-nav li:nth-child(2) a').boundingBox()
await pr.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pr.mouse.down(); await pr.waitForTimeout(150)
const tr = await pr.evaluate(() => getComputedStyle(document.querySelector('.barre-nav li:nth-child(2) a')).transform)
await pr.mouse.up()
ok(tr === 'none', `transform à l’appui : ${tr}`)
await ctxR.close()

console.log('6. desktop 1440 : nav dans la barre du haut, sans icône')
const ctxD = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const pd = await ctxD.newPage()
suivre(pd)
await pd.goto(BASE + 'jeu.html', { waitUntil: 'load' })
const d = await pd.evaluate(() => { const n = document.querySelector('.barre-nav'); const r = n.getBoundingClientRect(); return { pos: getComputedStyle(n).position, y: r.y, h: r.height, ico: [...n.querySelectorAll('.nav-ico')].every((s) => getComputedStyle(s).display === 'none') } })
ok(d.pos === 'static' && d.y < 40 && d.h <= 34 && d.ico, `desktop : position ${d.pos}, y=${Math.round(d.y)}, h=${Math.round(d.h)}, icônes masquées`)
await ctxD.close()

ok(erreurs.length === 0, `aucune erreur JS (${erreurs.slice(0, 3).join(' | ')})`)
await browser.close()
console.log(ko ? `\n${ko} KO / ${n}` : `\n${n}/${n} tests OK`)
process.exit(ko ? 1 : 0)
