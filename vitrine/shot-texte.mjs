// Captures « blocs repliés » (lane texte) via le Chromium CDP partagé + mesure CLS.
// Usage : node shot-texte.mjs [base-apres] [base-avant] [cdp]
//   ex. node shot-texte.mjs http://127.0.0.1:4393/ http://127.0.0.1:4394/
// Contextes PROPRES (jamais l'onglet authentifié), fermés à la fin. Captures → ../../shots-texte/
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const APRES = process.argv[2] || 'http://127.0.0.1:4393/'
const AVANT = process.argv[3] || ''
const CDP = process.argv[4] || 'http://127.0.0.1:9222'
const OUT = new URL('../../shots-texte/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })
const VUES = [{ nom: 'desktop', w: 1440, h: 900 }, { nom: 'tablette', w: 820, h: 1180 }, { nom: 'mobile', w: 390, h: 844 }]
const PAGES = [['musee', 'index.html', '.mu-piece-texte'], ['recit', 'index.html', '.mu-recit-texte'], ['boutique', 'boutique.html?p=velo', '.prod-fonction > p, .prod-accroche'], ['asso', 'asso.html', '.bloc-texte, .tete-chapo']]
const CLS_PAGES = ['index.html', 'boutique.html?p=velo', 'asso.html', 'cyber.html', 'jury.html', 'traversee.html', 'jeu.html', 'quiz.html']
const browser = await chromium.connectOverCDP(CDP)
let echecs = 0
const ok = (c, m) => { console.log((c ? '  OK ' : '  KO ') + m); if (!c) echecs++ }

async function contexte(v, langue) {
  const mobile = v.w < 900
  const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' })
  const page = await ctx.newPage()
  const erreurs = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  await page.goto(APRES, { waitUntil: 'load' })
  await page.evaluate((l) => { localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })); localStorage.setItem('aube.langue', l) }, langue)
  return { ctx, page, erreurs }
}
async function cadrer(page, h) {
  const box = await h.boundingBox()
  const vp = page.viewportSize()
  const y = Math.max(0, box.y - 60), hh = Math.min(vp.height - y, box.height + 120)
  return { x: 0, y, width: vp.width, height: Math.max(80, hh) }
}

async function vue(v, langue) {
    const { ctx, page, erreurs } = await contexte(v, langue)
    for (const [nom, url, sel] of PAGES) {
      await page.goto(APRES + url, { waitUntil: 'load' })
      await page.waitForTimeout(700)
      // premier bloc réellement coupé de la page (sélecteur préféré d'abord)
      const i = await page.evaluate((sel) => {
        const tous = [...document.querySelectorAll('.replie')]
        const coupe = (e) => !e.querySelector(':scope > .replie-bouton').hidden
        const pref = tous.filter((e) => e.matches(sel) && coupe(e))
        const c = pref[0]   // pas de repli sur un autre bloc : la capture dit ce qu'elle montre
        if (!c) return -1
        c.scrollIntoView({ block: 'center' })
        return tous.indexOf(c)
      }, sel)
      if (i < 0) { console.log(`  —  ${v.nom} ${langue} ${nom} : aucun bloc coupé à cette largeur (texte entier affiché)`); continue }
      await page.waitForTimeout(1500)
      const bloc = page.locator('.replie').nth(i)
      const bouton = bloc.locator(':scope > .replie-bouton')
      const m0 = await bloc.evaluate((e) => { const b = e.querySelector(':scope > .replie-bouton').getBoundingClientRect(); return { h: e.getBoundingClientRect().height, bw: b.width, bh: b.height, lib: getComputedStyle(e.querySelector(':scope > .replie-bouton'), '::before').content, aria: e.querySelector(':scope > .replie-bouton').getAttribute('aria-expanded'), txt: e.textContent.length } })
      await page.screenshot({ path: `${OUT}${v.nom}-${langue}-${nom}-1-replie.png`, clip: await cadrer(page, bloc) })
      await bouton.click()
      await page.waitForTimeout(1000)
      const m1 = await bloc.evaluate((e) => ({ h: e.getBoundingClientRect().height, aria: e.querySelector(':scope > .replie-bouton').getAttribute('aria-expanded'), focus: document.activeElement === e.querySelector(':scope > .replie-bouton'), lib: getComputedStyle(e.querySelector(':scope > .replie-bouton'), '::before').content, txt: e.textContent.length }))
      await page.screenshot({ path: `${OUT}${v.nom}-${langue}-${nom}-2-deplie.png`, clip: await cadrer(page, bloc) })
      await bouton.click()
      await page.waitForTimeout(1000)
      const m2 = await bloc.evaluate((e) => ({ h: e.getBoundingClientRect().height, aria: e.querySelector(':scope > .replie-bouton').getAttribute('aria-expanded') }))
      await page.screenshot({ path: `${OUT}${v.nom}-${langue}-${nom}-3-replie.png`, clip: await cadrer(page, bloc) })
      ok(m0.aria === 'false' && m1.aria === 'true' && m2.aria === 'false' && m1.h > m0.h + 8 && Math.abs(m2.h - m0.h) < 2 && m1.focus && m0.bh >= 44 && m0.bw >= 44 && m0.txt === m1.txt,
        `${v.nom} ${langue} ${nom} : ${Math.round(m0.h)}→${Math.round(m1.h)}→${Math.round(m2.h)} px, aria ${m0.aria}/${m1.aria}/${m2.aria}, cible ${Math.round(m0.bw)}×${Math.round(m0.bh)}, libellés ${m0.lib} / ${m1.lib}`)
    }
    ok(!erreurs.length, `${v.nom} ${langue} : aucune erreur JS ${erreurs.join(' | ')}`)
    await ctx.close()
}
// Chromium CDP PARTAGÉ : une autre session peut fermer nos contextes → une reprise par vue
for (const v of VUES) for (const langue of ['fr', 'en']) {
  try { await vue(v, langue) } catch (e) {
    if (!/closed|detached|ERR_ABORTED|destroyed/i.test(e.message)) throw e
    console.log(`  ↻  ${v.nom} ${langue} : contexte fermé de l'extérieur, reprise`)
    await vue(v, langue)
  }
}

/* prefers-reduced-motion : dépliage instantané (aucune transition) */
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' })
  const page = await ctx.newPage()
  await page.goto(APRES + 'index.html', { waitUntil: 'load' })
  await page.emulateMedia({ reducedMotion: 'reduce' })   // via CDP : l'option de contexte n'est pas appliquée, l'émulation se pose après navigation
  await page.waitForTimeout(500)
  const r = await page.evaluate(async () => {
    const el = [...document.querySelectorAll('.replie')].find((e) => !e.querySelector(':scope > .replie-bouton').hidden)
    el.scrollIntoView({ block: 'center' })
    const corps = el.querySelector(':scope > .replie-corps')
    el.querySelector(':scope > .replie-bouton').click()
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    return { h: corps.getBoundingClientRect().height, plein: corps.scrollHeight, tr: getComputedStyle(corps).transitionDuration }
  })
  ok(Math.abs(r.h - r.plein) < 2, `reduced-motion : déplié en 2 frames (${Math.round(r.h)} / ${r.plein} px, transition ${r.tr})`)
  await ctx.close()
}

/* CLS au chargement + défilement complet (observateur buffered posé après load) */
async function cls(base, url, v) {
  const mobile = v.w < 900
  const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' })
  const page = await ctx.newPage()
  await page.goto(base, { waitUntil: 'load' })
  await page.evaluate(() => localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() })))
  await page.goto(base + url, { waitUntil: 'load' })
  const r = await page.evaluate(async () => {
    let cls = 0
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) cls += e.value }).observe({ type: 'layout-shift', buffered: true })
    await new Promise((r) => setTimeout(r, 600))
    const H = document.documentElement.scrollHeight
    for (let y = 0; y < H; y += innerHeight * 0.6) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)) }
    await new Promise((r) => setTimeout(r, 600))
    return { cls, ox: document.documentElement.scrollWidth > innerWidth + 1 }
  })
  await ctx.close()
  return r
}
if (AVANT) {
  console.log('CLS (chargement + défilement) avant → après')
  for (const v of VUES) for (const url of CLS_PAGES) {
    const essai = async (base) => { try { return await cls(base, url, v) } catch (e) { if (!/closed|detached|ERR_ABORTED|destroyed/i.test(e.message)) throw e; return cls(base, url, v) } }
    const a = await essai(AVANT), b = await essai(APRES)
    ok(b.cls <= a.cls + 0.01 && !b.ox, `${v.nom} ${url} : ${a.cls.toFixed(4)} → ${b.cls.toFixed(4)}${b.ox ? ' DÉBORDEMENT X' : ''}`)
  }
}
await browser.close().catch(() => {})
console.log(echecs ? `${echecs} échec(s)` : 'tout est vert')
process.exit(echecs ? 1 : 0)
