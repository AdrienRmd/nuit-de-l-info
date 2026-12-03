// Captures + tests fonctionnels du site pivot (v2 = LE site).
// Usage : node shot-pivot.mjs [base]   (défaut : banc local php -S, dist + backend)
import { chromium } from 'playwright'
const BASE = process.argv[2] || 'http://127.0.0.1:8099/ndi2026/'
const OUT = new URL('../shots-pivot/', import.meta.url).pathname
const PAGES = [['accueil', ''], ['jeu', 'jeu.html'], ['quiz', 'quiz.html'], ['boutique', 'boutique.html'], ['equipe', 'a-propos.html'], ['mentions', 'mentions-legales.html']]
const VUES = [['desktop', 1280, 900], ['mobile', 390, 844]]
const EMOJI = /\p{Extended_Pictographic}/u
const browser = await chromium.launch()
let echecs = 0
const ok = (cond, msg) => { console.log((cond ? '  OK ' : '  KO ') + msg); if (!cond) echecs++ }

async function ouvrir(chemin, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: w < 500, hasTouch: w < 500 })
  const page = await ctx.newPage()
  const erreurs = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()) })
  const t0 = Date.now()
  await page.goto(BASE + chemin, { waitUntil: 'domcontentloaded', timeout: 30000 })
  await page.waitForSelector('h1, .galerie-titre', { state: 'visible', timeout: 5000 }).catch(() => {})
  const premier = Date.now() - t0
  return { ctx, page, erreurs, premier }
}

async function audit(page) {
  return page.evaluate(() => ({
    titre: document.title,
    h1: (document.querySelector('h1')?.textContent || document.querySelector('.galerie-titre')?.textContent || 'AUCUN').replace(/\s+/g, ' ').trim().slice(0, 60),
    debordeX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    texte: document.body.innerText,
    barre: !!document.getElementById('barre'),
    countdown: !!document.getElementById('countdown') && !!document.getElementById('topbar-status'),
    statut: document.getElementById('topbar-status')?.textContent,
    cd: ['cd-h', 'cd-m', 'cd-s'].map((id) => document.getElementById(id)?.textContent).join(':'),
    v1: !!document.querySelector('.nav .brand, link[href*="css/style.css"]'),
    marques: [...document.querySelectorAll('.barre-marque, .pied-marque')].map((n) => n.textContent.trim()),
    petitsInputs: [...document.querySelectorAll('input')].filter((i) => parseFloat(getComputedStyle(i).fontSize) < 16).length
  }))
}

for (const [nom, chemin] of PAGES) {
  for (const [vue, w, h] of VUES) {
    const { ctx, page, erreurs, premier } = await ouvrir(chemin, w, h)
    await page.waitForTimeout(nom === 'accueil' ? 2500 : 1200)
    await page.screenshot({ path: `${OUT}${nom}-${vue}.png` })
    if (nom !== 'accueil') {
      // pleine page : déclenche les révélations en défilant
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)) } scrollTo(0, 0) })
      await page.waitForTimeout(700)
      await page.screenshot({ path: `${OUT}${nom}-${vue}-pleine.png`, fullPage: true })
    } else {
      for (const i of [2, 3, 4, 5]) {
        await page.evaluate((i) => document.getElementById('hero-' + i).scrollIntoView(), i)
        await page.waitForTimeout(1600)
        await page.screenshot({ path: `${OUT}${nom}-${vue}-s${i}.png` })
      }
    }
    const a = await audit(page)
    console.log(`${nom} ${vue} — « ${a.h1} » · ${a.titre} · 1er écran ${premier} ms · ${a.cd} ${a.statut}`)
    ok(!a.debordeX, 'pas de débordement horizontal')
    ok(!EMOJI.test(a.texte), 'aucun emoji dans le texte affiché')
    ok(a.barre && a.countdown, 'barre + #countdown/#topbar-status présents')
    ok(!a.v1, 'aucun reste du front v1')
    ok(a.marques.every((m) => m === 'AUBE'), 'une seule marque : ' + [...new Set(a.marques)].join(','))
    ok(a.petitsInputs === 0, 'inputs ≥ 16 px')
    ok(erreurs.length === 0, 'console sans erreur' + (erreurs.length ? ' : ' + erreurs.slice(0, 3).join(' | ') : ''))
    await ctx.close()
  }
}

/* ---------- escape : parcours réel contre api/verrou.php ---------- */
console.log('\nESCAPE (api/verrou.php réel)')
{
  const { ctx, page, erreurs } = await ouvrir('jeu.html', 1280, 900)
  await page.waitForTimeout(800)
  ok(await page.locator('#verrous .verrou').count() === 6, '6 verrous rendus dans #verrous')
  ok(!(await page.locator('#verrous').innerText()).includes('cliquer'), 'états « Fermé/Ouvert » (plus de « cliquer pour ouvrir »)')
  const reqs = []
  page.on('request', (r) => { if (r.url().includes('api/verrou.php')) reqs.push(r.method() + ' ' + (r.postData() || '')) })
  await page.click('#g-start')
  await page.waitForSelector('#panel:not([hidden])')
  await page.waitForTimeout(600)
  ok(reqs.some((r) => r.includes('"action":"start"')), 'POST start envoyé')
  await page.fill('#p-answer', 'mauvaise')
  await page.click('#p-submit')
  await page.waitForFunction(() => document.getElementById('p-feedback').className.includes('ko'))
  ok(true, 'réponse fausse → retour ko : ' + await page.textContent('#p-feedback'))
  await page.click('#p-hint')
  await page.waitForSelector('#p-hints .indice')
  ok(await page.textContent('#g-hints') === '1', 'indice reçu du serveur, compteur #g-hints = 1')
  await page.fill('#p-answer', 'aube')
  await page.click('#p-submit')
  await page.waitForFunction(() => document.getElementById('p-feedback').className.includes('ok'))
  ok(await page.textContent('#g-open') === '1', 'bonne réponse validée par le serveur, #g-open = 1')
  ok(!(await page.locator('#p-expl').getAttribute('hidden')), 'explication reçue après résolution')
  await page.screenshot({ path: `${OUT}jeu-desktop-partie.png`, fullPage: true })
  ok(await page.evaluate(() => document.documentElement.outerHTML.includes('LUNE-NOIRE')) || (await (await fetch(BASE + 'jeu.html')).text()).includes('LUNE-NOIRE'), 'commentaire HTML du verrou 06 servi')
  ok(erreurs.filter((e) => !/429|Failed to load resource/.test(e)).length === 0, 'console sans erreur' + (erreurs.length ? ' : ' + erreurs.join(' | ') : ''))
  await ctx.close()
}
{
  // mobile : panneau ouvert
  const { ctx, page } = await ouvrir('jeu.html', 390, 844)
  await page.waitForTimeout(600)
  await page.click('#verrous .verrou:nth-child(3)')
  await page.waitForTimeout(900)
  await page.screenshot({ path: `${OUT}jeu-mobile-panneau.png` })
  await ctx.close()
}

/* ---------- quiz ---------- */
console.log('\nQUIZ')
{
  const { ctx, page } = await ouvrir('quiz.html', 1280, 900)
  await page.waitForSelector('.quiz-opt')
  const n = await page.evaluate(() => fetch('data/quiz.json').then((r) => r.json()).then((d) => d.questions.length))
  for (let i = 0; i < n; i++) {
    await page.waitForSelector('.quiz-opt:not([disabled])')
    await page.click('.quiz-opt >> nth=1')
    if (i === 0) { await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}quiz-desktop-reponse.png` }) }
    await page.click('#q-next')
  }
  await page.waitForSelector('#quiz-done:not([hidden])')
  await page.waitForTimeout(700)
  ok(true, `quiz répondu jusqu'au bout (${n} questions) : ${(await page.textContent('#quiz-score')).trim()} · ${await page.textContent('#quiz-done-title')}`)
  await page.screenshot({ path: `${OUT}quiz-desktop-fin.png` })
  await ctx.close()
}

/* ---------- caméléon ---------- */
console.log('\nCAMÉLÉON')
for (const [vue, w, h] of VUES) {
  const { ctx, page } = await ouvrir('boutique.html', w, h)
  await page.waitForTimeout(1200)
  ok(await page.getAttribute('#produit-root', 'data-peau') === 'simple', `${vue} : chaussettes → peau simple`)
  await page.click('#sw-velo')
  await page.waitForTimeout(1200)
  ok(await page.getAttribute('#produit-root', 'data-peau') === 'tech', `${vue} : vélo → peau technique`)
  ok(await page.getAttribute('#sw-velo', 'aria-pressed') === 'true', `${vue} : aria-pressed suit la sélection`)
  await page.screenshot({ path: `${OUT}boutique-${vue}-velo-pleine.png`, fullPage: true })
  await ctx.close()
}

/* ---------- compte à rebours ---------- */
console.log('\nCOMPTE À REBOURS')
{
  const { ctx, page } = await ouvrir('quiz.html', 1280, 900)
  const a = await page.textContent('#cd-s'); await page.waitForTimeout(1300); const b = await page.textContent('#cd-s')
  ok(a !== b && /^\d\d$/.test(b), `#cd-s avance (${a} → ${b}), statut « ${await page.textContent('#topbar-status')} »`)
  await ctx.close()
}

await browser.close()
console.log(echecs ? `\n${echecs} ÉCHEC(S)` : '\nTOUT VERT')
process.exit(echecs ? 1 : 0)
