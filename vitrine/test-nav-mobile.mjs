// Menu mobile en haut à droite (site.css ≤ 760 px, src/lib/menu.js) + nav desktop inchangée.
// Usage : node test-nav-mobile.mjs [base]   (défaut : banc local php -S)
// Tap RÉEL (écran tactile émulé) : ouvrir le menu puis chaque destination, depuis plusieurs pages.
import { chromium } from 'playwright'
const BASE = process.argv[2] || 'http://127.0.0.1:8099/ndi2026/'
const PAGES = ['', 'jeu.html', 'quiz.html', 'boutique.html', 'a-propos.html', 'asso.html', 'connexion.html', 'espace.html', 'mentions-legales.html', 'jury.html', 'traversee.html', 'cyber.html']
let ko = 0, n = 0
const ok = (c, m) => { n++; console.log((c ? '  OK ' : '  KO ') + m); if (!c) ko++ }
const browser = await chromium.launch()
const erreurs = []
// Abandon intermittent de la View Transition inter-documents (musee.css) à
// l'arrivée sur boutique.html : préexistant, reproduit SANS le menu (clic
// direct sur le lien, ~1 fois sur 2) ; bénin (la page s'affiche, sans fondu).
const BENIN = /Transition was aborted because of invalid state\. ViewTransition opt-in disabled/
const suivre = (page) => {
  page.on('pageerror', (e) => { if (BENIN.test(e.message)) return; erreurs.push(e.message); console.log('    [pageerror] ' + page.url() + ' : ' + e.message) })
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) { erreurs.push(m.text()); console.log('    [console] ' + page.url() + ' : ' + m.text()) } })
}
const visible = (p) => p.evaluate(() => getComputedStyle(document.querySelector('.barre-nav')).visibility === 'visible')
const attendreRepos = (p) => p.waitForTimeout(700)   // ressort --menu-ressort (520 ms) terminé

console.log('1. mobile 390 : barre haute, bouton menu, panneau')
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const page = await ctx.newPage()
suivre(page)
for (const p of PAGES) {
  await page.goto(BASE + p, { waitUntil: 'load' })
  await page.waitForTimeout(p === 'espace.html' ? 1200 : 400)   // déconnecté : espace → connexion (redirection JS)
  await page.waitForLoadState('load')
  const f = await page.evaluate(() => {
    const barre = document.getElementById('barre')
    const btn = barre.querySelector('.barre-menu')
    const b = btn.getBoundingClientRect()
    const nav = document.querySelector('nav.barre-nav')
    const lang = document.querySelector('.langue').getBoundingClientRect()
    const cd = document.getElementById('countdown')
    return {
      h: Math.round(barre.querySelector('.barre-in').getBoundingClientRect().height),
      hautDroite: b.top >= 0 && b.bottom <= 56 && innerWidth - b.right <= 12,
      cible: b.width >= 48 && b.height >= 48,
      aria: btn.getAttribute('aria-expanded') === 'false' && btn.getAttribute('aria-controls') === nav.id && !!btn.getAttribute('aria-label'),
      cache: getComputedStyle(nav).visibility === 'hidden' && nav.inert,
      label: nav.getAttribute('aria-label'),
      debordeX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      langue: lang.width > 0 && lang.top >= 0 && lang.bottom <= 56 && lang.right <= b.left,
      ids: !!cd && !!document.getElementById('cd-h') && !!document.getElementById('cd-m') && !!document.getElementById('cd-s') && !!document.getElementById('topbar-status')
    }
  })
  const nom = p || 'index'
  ok(f.h === 56 && f.hautDroite && f.cible && f.aria, `${nom} : barre ${f.h} px, bouton menu haut-droite ≥ 48 px, aria-expanded/controls/label`)
  ok(f.cache && f.label, `${nom} : panneau fermé = invisible + inert (landmark « ${f.label} »)`)
  ok(!f.debordeX && f.langue && f.ids, `${nom} : 0 débordement, FR | EN visible à gauche du bouton, IDs du compte à rebours intacts`)

  await page.tap('.barre-menu')
  await attendreRepos(page)
  const o = await page.evaluate(() => {
    const nav = document.querySelector('nav.barre-nav')
    const r = nav.getBoundingClientRect()
    const liens = [...nav.querySelectorAll('a')].map((a) => a.getBoundingClientRect())
    return {
      exp: document.querySelector('.barre-menu').getAttribute('aria-expanded') === 'true',
      vis: getComputedStyle(nav).visibility === 'visible' && !nav.inert,
      sousBarre: r.top >= 56 && r.bottom <= innerHeight && r.right <= innerWidth,
      n: liens.length,
      cibles: liens.every((b) => b.height >= 48 && b.width >= 200),
      dedans: liens.every((b) => b.top >= r.top - 0.5 && b.bottom <= r.bottom + 0.5),
      courants: nav.querySelectorAll('[aria-current="page"]').length,
      icones: nav.querySelectorAll('svg.nav-ico[aria-hidden="true"]').length === liens.length
    }
  })
  ok(o.exp && o.vis && o.sousBarre, `${nom} : tap bouton → panneau ouvert sous la barre, aria-expanded=true`)
  ok(o.n === 7 && o.cibles && o.dedans, `${nom} : ${o.n} destinations, lignes ≥ 48 px, toutes dans le panneau`)
  ok(o.icones && o.courants <= 1, `${nom} : icônes aria-hidden, aria-current ≤ 1`)
  await page.touchscreen.tap(12, 800)   // hors panneau (voile)
  await attendreRepos(page)
  ok(!(await visible(page)), `${nom} : toucher hors panneau → fermé`)
}

console.log('2. ouvrir le menu puis taper chaque destination → bonne page + aria-current')
const cibles = await page.evaluate(() => [...document.querySelectorAll('.barre-nav a')].map((a) => a.getAttribute('href')))
for (let i = 0; i < cibles.length; i++) {
  const depart = i % 2 ? 'quiz.html' : 'mentions-legales.html'
  await page.goto(BASE + depart, { waitUntil: 'load' })
  await page.waitForTimeout(500)   // joueur.js peut réécrire le href « Espace » (connexion.html si déconnecté)
  await page.tap('.barre-menu')
  await attendreRepos(page)
  const lien = page.locator('.barre-nav li').nth(i).locator('a')
  const href = (await lien.getAttribute('href')).replace('./', '/')
  await lien.tap()
  await page.waitForURL((u) => !u.pathname.endsWith('/' + depart), { timeout: 8000 }).catch(() => {})
  await page.waitForLoadState('load')
  await page.waitForTimeout(500)   // redirection éventuelle espace → connexion
  const etat = await page.evaluate(() => {
    const c = document.querySelector('.barre-nav [aria-current="page"]')
    return { url: location.pathname, courant: c ? [...document.querySelectorAll('.barre-nav li')].indexOf(c.closest('li')) : -1, ferme: !document.getElementById('barre').classList.contains('menu-ouvert') }
  })
  const page2 = etat.url.slice(etat.url.lastIndexOf('/'))
  const attendu = page2 === href || (i === cibles.length - 1 && /\/(espace|connexion)\.html$/.test(page2))
  ok(attendu && etat.courant === i && etat.ferme, `menu → destination ${i + 1} (${href}) → ${page2}, courante n° ${etat.courant + 1}, menu fermé à l’arrivée`)
}

console.log('3. glisser vers le haut : le panneau se range (élan)')
await page.goto(BASE + 'jeu.html', { waitUntil: 'load' })
await page.tap('.barre-menu'); await attendreRepos(page)
// vrai glisser tactile (CDP) : touchStart → touchMove × n → touchEnd
const cdp = await ctx.newCDPSession(page)
const toucher = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
async function glisser(dy, pas, pause) {
  const pg = await page.locator('.menu-poignee').boundingBox()
  const x = pg.x + pg.width / 2, y = pg.y + 24
  await toucher('touchStart', x, y)
  for (let k = 1; k <= pas; k++) { await toucher('touchMove', x, y + (dy * k) / pas); await page.waitForTimeout(16) }
  if (pause) await page.waitForTimeout(pause)
  await toucher('touchEnd')
}
await glisser(-180, 6, 0)
await attendreRepos(page)
ok(!(await visible(page)) && await page.getAttribute('.barre-menu', 'aria-expanded') === 'false', 'glisser −180 px rapide → fermé')
await page.tap('.barre-menu'); await attendreRepos(page)
await glisser(-40, 4, 250)
await attendreRepos(page)
ok(await visible(page), 'glisser court (−40 px) puis arrêt → revient ouvert')
await glisser(60, 4, 0)
await attendreRepos(page)
ok(await visible(page), 'tirer vers le bas : élastique, reste ouvert')
await page.touchscreen.tap(12, 800); await attendreRepos(page)

console.log('4. clavier : Entrée ouvre et entre dans le panneau, focus visible, Échap rend le focus')
await page.goto(BASE + 'quiz.html', { waitUntil: 'load' })
await page.focus('.barre-menu')
await page.keyboard.press('Enter')
await attendreRepos(page)
const k1 = await page.evaluate(() => { const a = document.activeElement; const c = getComputedStyle(a); return { dans: a.matches('.barre-nav a'), contour: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2 } })
ok(k1.dans && k1.contour, 'focus sur la destination courante, contour ≥ 2 px')
await page.keyboard.press('Escape'); await attendreRepos(page)
const k2 = await page.evaluate(() => { const a = document.activeElement; const c = getComputedStyle(a); return a.matches('.barre-menu') && c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2 })
ok(k2 && !(await visible(page)), 'Échap : fermé, focus visible rendu au bouton')

console.log('5. EN : libellés traduits, icônes conservées, bouton « Open menu »')
await page.click('[data-langue-choix="en"]')
await page.waitForTimeout(300)
const en = await page.evaluate(() => ({ liens: [...document.querySelectorAll('.barre-nav a')].map((a) => [a.textContent.trim(), !!a.querySelector('svg')]), btn: document.querySelector('.barre-menu').getAttribute('aria-label') }))
await page.tap('.barre-menu'); await attendreRepos(page)
const enOuvert = await page.getAttribute('.barre-menu', 'aria-label')
ok(en.liens[0][0] === 'Escape game' && en.liens[3][0] === 'The team' && en.liens.every((e) => e[1]), `EN : ${en.liens.map((e) => e[0]).join(' · ')}`)
ok(en.btn === 'Open menu' && enOuvert === 'Close menu', `EN : bouton « ${en.btn} » → « ${enOuvert} »`)
await page.touchscreen.tap(12, 800); await attendreRepos(page)
await page.click('[data-langue-choix="fr"]')
ok(await page.getAttribute('.barre-menu', 'aria-label') === 'Ouvrir le menu', 'FR : bouton « Ouvrir le menu »')
await ctx.close()

console.log('6. reduced-motion : apparition directe, appui sans mise à l’échelle')
const ctxR = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
const pr = await ctxR.newPage()
await pr.goto(BASE + 'jeu.html', { waitUntil: 'load' })
await pr.tap('.barre-menu')
const r1 = await pr.evaluate(() => { const n = document.querySelector('.barre-nav'); const c = getComputedStyle(n); return { vis: c.visibility, tr: c.transform, d: c.transitionDuration.split(',').every((x) => parseFloat(x) === 0) } })
ok(r1.vis === 'visible' && r1.tr === 'none' && r1.d, `panneau immédiatement en place (transform ${r1.tr}, durées 0)`)
const b = await pr.locator('.barre-nav li:nth-child(2) a').boundingBox()
await pr.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pr.mouse.down(); await pr.waitForTimeout(150)
const tr = await pr.evaluate(() => getComputedStyle(document.querySelector('.barre-nav li:nth-child(2) a')).transform)
await pr.mouse.up()
ok(tr === 'none', `transform à l’appui : ${tr}`)
await ctxR.close()

console.log('7. desktop 1440 : nav dans la barre du haut, sans icône ni bouton menu')
const ctxD = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const pd = await ctxD.newPage()
suivre(pd)
await pd.goto(BASE + 'jeu.html', { waitUntil: 'load' })
const d = await pd.evaluate(() => { const n = document.querySelector('.barre-nav'); const r = n.getBoundingClientRect(); return { pos: getComputedStyle(n).position, y: r.y, h: r.height, vis: getComputedStyle(n).visibility, inert: n.inert, ico: [...n.querySelectorAll('.nav-ico')].every((s) => getComputedStyle(s).display === 'none'), btn: getComputedStyle(document.querySelector('.barre-menu')).display === 'none' && getComputedStyle(document.querySelector('.menu-voile')).display === 'none' } })
ok(d.pos === 'static' && d.y < 40 && d.h <= 34 && d.ico && d.vis === 'visible' && !d.inert && d.btn, `desktop : position ${d.pos}, y=${Math.round(d.y)}, h=${Math.round(d.h)}, icônes et bouton masqués`)
await ctxD.close()

ok(erreurs.length === 0, `aucune erreur JS (${erreurs.slice(0, 3).join(' | ')})`)
await browser.close()
console.log(ko ? `\n${ko} KO / ${n}` : `\n${n}/${n} tests OK`)
process.exit(ko ? 1 : 0)
