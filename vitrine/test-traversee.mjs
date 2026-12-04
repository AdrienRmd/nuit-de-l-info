// Tests fonctionnels Getlink v1 : service worker + mode traversée.
// Usage : node test-traversee.mjs [base]   (défaut : banc local php -S, dist + backend)
// Code de sortie 1 si un test échoue. Captures dans ../shots-pivot/traversee-*.png
import { chromium } from 'playwright'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const BASE = process.argv[2] || 'http://127.0.0.1:8099/ndi2026/'
const OUT = new URL('../shots-pivot/', import.meta.url).pathname
const DATA_QUIZ = new URL('./.banc/ndi2026/data/quiz.json', import.meta.url).pathname
const browser = await chromium.launch()
let echecs = 0
const ok = (cond, msg) => { console.log((cond ? '  OK ' : '  KO ') + msg); if (!cond) echecs++ }
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

async function contexte(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts })
  const page = await ctx.newPage()
  const erreurs = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(m.text())) erreurs.push(m.text()) })
  return { ctx, page, erreurs }
}
// SW installé + page contrôlée (1er chargement : claim → controllerchange)
async function controle(page) {
  await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 })
  await page.evaluate(() => navigator.serviceWorker.ready)
}
const allerA = (page, cle) => page.click(`.trv-etape-btn[data-cle="${cle}"]`)

/* ---------- 1. installation, pré-cache, exclusions ---------- */
console.log('1. service worker')
{
  const { ctx, page, erreurs } = await contexte()
  await page.goto(BASE + 'traversee.html', { waitUntil: 'load' })
  await controle(page)
  await attendre(800)
  const c = await page.evaluate(async () => {
    const noms = await caches.keys()
    const nom = noms.find((n) => /^aube-[0-9a-f]{12}$/.test(n))
    const cles = nom ? (await (await caches.open(nom)).keys()).map((r) => new URL(r.url).pathname) : []
    return { noms, nom, cles }
  })
  ok(!!c.nom, `cache versionné présent (${c.nom})`)
  // toutes les pages du build (le site en compte 14 depuis cyber/asso/interdite : on compte le banc plutôt qu'un nombre figé)
  const nbPages = readdirSync(new URL('./.banc/ndi2026/', import.meta.url).pathname).filter((f) => f.endsWith('.html')).length
  ok(c.cles.filter((p) => p.endsWith('.html')).length === nbPages && c.cles.some((p) => p.endsWith('/stats.html')), `${nbPages} pages HTML (dont stats.html) pré-cachées (${c.cles.filter((p) => p.endsWith('.html')).length})`)
  ok(c.cles.some((p) => p.endsWith('.woff2')), 'polices pré-cachées')
  ok(c.cles.some((p) => p.endsWith('/data/quiz.json')), 'data/quiz.json en cache')
  ok(!c.cles.some((p) => /\/(api|admin)\//.test(p)), 'aucune entrée api/ ni admin/')
  const v = await page.textContent('[data-etat-version]')
  ok(c.nom === 'aube-' + v.trim(), `version affichée = version du cache (${v.trim()})`)
  ok((await page.textContent('[data-etat-sw]')).includes('Prête'), 'état « Copie hors ligne : Prête »')

  // network-first sur data/*.json : une modif serveur se voit tout de suite
  const brut = readFileSync(DATA_QUIZ, 'utf8')
  try {
    const j = JSON.parse(brut)
    const marque = 'MARQUE-' + Date.now()
    const modif = Array.isArray(j) ? [{ ...j[0], question: marque }, ...j.slice(1)] : { ...j, _marque: marque }
    writeFileSync(DATA_QUIZ, JSON.stringify(modif))
    const lu = await page.evaluate(() => fetch('data/quiz.json', { cache: 'no-cache' }).then((r) => r.text()))
    ok(lu.includes(marque), 'data/quiz.json : réseau d\'abord (modif serveur visible)')
  } finally { writeFileSync(DATA_QUIZ, brut) }

  // api/ jamais interceptée hors simulation
  const api = await page.evaluate(() => fetch('api/score.php', { cache: 'no-store' }).then((r) => r.status, () => 'erreur'))
  ok(api !== 'erreur', `api/ joignable hors simulation (${api})`)

  /* ---------- 2. vraie coupure réseau ---------- */
  console.log('2. hors ligne réel')
  await ctx.setOffline(true)
  for (const p of ['quiz.html', 'jeu.html', 'boutique.html', 'index.html']) {
    const r = await page.goto(BASE + p, { waitUntil: 'domcontentloaded' }).catch((e) => e)
    ok(!(r instanceof Error) && r && r.ok(), `${p} servie hors ligne`)
  }
  await page.goto(BASE + 'quiz.html', { waitUntil: 'load' })
  await page.waitForSelector('#q-options button, #q-options .quiz-opt', { timeout: 5000 }).catch(() => {})
  ok(await page.$$eval('#q-options .quiz-opt, #q-options button', (n) => n.length) > 0, 'quiz jouable hors ligne')
  await page.waitForSelector('.trav.trav--visible', { timeout: 3000 }).catch(() => {})
  ok((await page.textContent('.trav-titre').catch(() => '')).includes('Hors ligne'), 'bandeau « Hors ligne » affiché')
  await ctx.setOffline(false)
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await page.waitForFunction(() => document.querySelector('.trav-msg')?.textContent.includes('rétabli'), null, { timeout: 3000 }).catch(() => {})
  ok((await page.textContent('.trav-msg')).includes('rétabli'), 'bandeau « Réseau rétabli » au retour')
  ok(erreurs.length === 0, `console propre (${erreurs.join(' | ') || '0 erreur'})`)
  await ctx.close()
}

/* ---------- 3. simulation : 5 événements ---------- */
console.log('3. mode traversée')
{
  const { ctx, page, erreurs } = await contexte()
  await page.goto(BASE + 'traversee.html', { waitUntil: 'load' })
  await controle(page)
  await page.screenshot({ path: OUT + 'traversee-desktop.png', fullPage: true })
  await page.click('#traversee-bouton')
  await page.waitForSelector('.trav.trav--visible')
  ok(await page.evaluate(() => document.documentElement.classList.contains('traversee-active')), 'départ : traversée active')
  ok((await page.textContent('#traversee-bouton')).includes('Arrêter'), 'bouton → « Arrêter la traversée »')
  ok(/\/ 0:50/.test(await page.textContent('.trav-temps')), `durée totale 50 s (bandeau « ${(await page.textContent('.trav-temps')).trim()} »)`)
  // passage du convoi devant l'écran : décor pur, jamais un piège à clic ni à focus
  const psg = await page.evaluate(() => { const p = document.querySelector('.psg'); return p && { cache: p.getAttribute('aria-hidden') === 'true', pe: getComputedStyle(p).pointerEvents, focus: p.querySelectorAll('a,button,[tabindex]').length } })
  ok(psg && psg.cache && psg.pe === 'none' && psg.focus === 0, `passage du convoi au départ : décor (aria-hidden, pointer-events none, rien de focusable) ${JSON.stringify(psg)}`)
  await attendre(200)
  const coupe = await page.evaluate(() => fetch('api/score.php', { cache: 'no-store' }).then(() => 'joint', () => 'coupé'))
  ok(coupe === 'coupé', 'api/ coupée pendant la simulation')
  const quiz = await page.evaluate(() => fetch('data/quiz.json').then((r) => r.ok, () => false))
  ok(quiz, 'data/quiz.json servi depuis le cache pendant la simulation')

  // 1 remous (tremblement)
  const remous = page.waitForFunction(() => document.documentElement.classList.contains('traversee-remous'), null, { timeout: 2000 }).then(() => true, () => false)
  await allerA(page, 'remous')
  ok(await remous, 'remous : tremblement déclenché')
  ok((await page.textContent('.trav-msg')).includes('Remous'), 'remous : message du bandeau')
  // 2 tunnel (sombre)
  await allerA(page, 'tunnel')
  await attendre(900)
  const fond = await page.evaluate(() => [getComputedStyle(document.body).backgroundColor, document.documentElement.classList.contains('traversee-tunnel')])
  ok(fond[1] && fond[0] === 'rgb(13, 18, 32)', `tunnel : fond sombre --bg (${fond[0]})`)
  // 3 anglais
  await allerA(page, 'anglais')
  await attendre(300)
  const en = await page.evaluate(() => ({ lang: document.documentElement.lang, h1: document.querySelector('h1').textContent, nav: document.querySelector('.barre-nav li:nth-child(3) a').textContent, msg: document.querySelector('.trav-msg').textContent }))
  ok(en.lang === 'en' && /network drops/i.test(en.h1) && en.nav === 'Shop', `contrôle britannique : interface en anglais (${en.h1})`)
  ok(/British/.test(en.msg), 'contrôle britannique : bandeau en anglais')
  await page.screenshot({ path: OUT + 'traversee-tunnel-en.png' })
  // 4 français
  await allerA(page, 'francais')
  await attendre(300)
  ok(await page.evaluate(() => document.documentElement.lang === 'fr' && /réseau tombe/.test(document.querySelector('h1').textContent)), 'retour côté français : interface en français')
  // 5 famille (saut arrière 4 → … : aiguillage + convoi, décor aria-hidden)
  // voie dans l'écran (hors écran, le convoi est posé sans trajet : voulu)
  await page.evaluate(() => document.querySelector('.trv-etapes').scrollIntoView({ block: 'center' }))
  await allerA(page, 'remous')
  await attendre(100)
  await allerA(page, 'famille')
  await attendre(250)
  const voie = await page.evaluate(() => {
    const v = document.querySelector('.trv-voie')
    return v && { cache: v.getAttribute('aria-hidden') === 'true', gares: v.querySelectorAll('.trv-gare').length, aiguillage: v.classList.contains('trv-voie--aiguillage'), focus: v.querySelectorAll('a,button,[tabindex]').length }
  })
  ok(voie && voie.cache && voie.gares === 5 && voie.focus === 0, `train : voie décorative (aria-hidden, 5 gares, rien de focusable) ${JSON.stringify(voie)}`)
  ok(voie && voie.aiguillage, 'train : saut de 4 gares → aiguillage ouvert')
  await attendre(2200)
  ok(await page.evaluate(() => !document.querySelector('.trv-voie').classList.contains('trv-voie--aiguillage') && document.querySelector('.trv-etapes').style.transform === ''), 'train : à l\'arrivée, aiguillage refermé et frise au repos')
  ok(await page.$eval('.trav-lien', (a) => !a.hidden && a.getAttribute('href') === './quiz.html'), 'pause famille : quiz proposé dans le bandeau')
  // l'état suit la navigation (+ quai : un convoi traverse le bas de l'écran à l'arrivée)
  await page.addInitScript(() => new MutationObserver(() => { if (document.querySelector('.quai')) window.__quai = true }).observe(document, { childList: true, subtree: true }))
  await page.click('.trav-lien')
  await page.waitForLoadState('load')
  ok(await page.evaluate(() => document.documentElement.classList.contains('traversee-tunnel') && !!document.querySelector('.trav.trav--visible')), 'navigation : la traversée continue sur le quiz (cache)')
  ok(await page.evaluate(() => window.__quai === true), 'navigation : convoi d\'arrivée (quai) joué sur la page suivante')
  await page.waitForSelector('#q-options .quiz-opt, #q-options button', { timeout: 5000 }).catch(() => {})
  ok(await page.$$eval('#q-options .quiz-opt, #q-options button', (n) => n.length) > 0, 'quiz jouable pendant la traversée')
  // quitter
  await page.click('.trav-quitter')
  await attendre(300)
  ok(await page.evaluate(() => !document.documentElement.classList.contains('traversee-active') && !localStorage.getItem('aube.traversee')), 'quitter : état nettoyé')
  const retour = await page.evaluate(() => fetch('api/score.php', { cache: 'no-store' }).then(() => 'joint', () => 'coupé'))
  ok(retour === 'joint', 'quitter : api/ de nouveau joignable')
  ok(erreurs.length === 0, `console propre (${erreurs.join(' | ') || '0 erreur'})`)
  await ctx.close()
}

/* ---------- 4. reduced-motion : pas de tremblement ---------- */
console.log('4. reduced-motion')
{
  const { ctx, page } = await contexte({ reducedMotion: 'reduce' })
  await page.goto(BASE + 'traversee.html', { waitUntil: 'load' })
  let vu = false
  await page.exposeFunction('signaler', () => { vu = true })
  await page.evaluate(() => new MutationObserver(() => { if (document.documentElement.classList.contains('traversee-remous')) window.signaler() }).observe(document.documentElement, { attributes: true }))
  await allerA(page, 'remous')
  await attendre(1500)
  ok(!vu, 'remous sans tremblement en reduced-motion')
  await allerA(page, 'famille')
  await attendre(60)
  ok(await page.evaluate(() => getComputedStyle(document.querySelector('.trv-convoi')).display === 'none' && document.querySelector('.trv-etapes').style.transform === '' && document.querySelectorAll('.trv-gare.est-passee').length === 5), 'reduced-motion : pas de convoi ni de travelling, gares allumées')
  ok(await page.evaluate(() => !document.querySelector('.psg-2d--on, .psg-3d--on')), 'reduced-motion : pas de passage du convoi devant l\'écran')
  await allerA(page, 'remous')
  await attendre(1500)
  ok((await page.textContent('.trav-msg')).includes('Remous'), 'remous annoncé quand même (message)')
  await page.click('.trav-quitter')
  await ctx.close()
}

/* ---------- 5. mobile + coupe-circuit ---------- */
console.log('5. mobile + ?nosw=1')
{
  const { ctx, page } = await contexte({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  await page.goto(BASE + 'traversee.html', { waitUntil: 'load' })
  await controle(page)
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'mobile : pas de débordement horizontal')
  await page.screenshot({ path: OUT + 'traversee-mobile.png', fullPage: true })
  await page.tap('#traversee-bouton')
  await allerA(page, 'famille')
  await attendre(200)
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'mobile : pas de débordement horizontal pendant le travelling du convoi')
  await attendre(500)
  const r = await page.$eval('.trav', (n) => { const b = n.getBoundingClientRect(); return { g: b.left, d: b.right, w: innerWidth } })
  ok(r.g >= 0 && r.d <= r.w, `mobile : bandeau dans l'écran (${Math.round(r.g)}→${Math.round(r.d)} / ${r.w})`)
  await page.screenshot({ path: OUT + 'traversee-mobile-bandeau.png' })
  await page.tap('.trav-quitter')
  await page.goto(BASE + 'traversee.html?nosw=1', { waitUntil: 'load' })
  await attendre(800)
  const regs = await page.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length))
  ok(regs === 0, '?nosw=1 : service worker désinscrit')
  await ctx.close()
}

/* ---------- 6. page jury : #jury-traversee lance la simulation ---------- */
console.log('6. bouton jury')
{
  const { ctx, page, erreurs } = await contexte()
  await page.goto(BASE + 'jury.html', { waitUntil: 'load' })
  await attendre(500)
  const b = '#jury-traversee'
  ok(await page.$eval(b, (n) => !n.disabled && n.getAttribute('aria-pressed') === 'false'), 'jury : bouton actif, aria-pressed=false')
  ok(!(await page.$('#jury-bientot')), 'jury : note « bientôt » retirée')
  await page.click(b)
  await attendre(400)
  ok(await page.evaluate(() => document.documentElement.classList.contains('traversee-active')), 'jury : clic → traversée active')
  ok(await page.$eval(b, (n) => n.getAttribute('aria-pressed') === 'true' && /Arrêter/.test(n.textContent)), 'jury : libellé « Arrêter », aria-pressed=true')
  await page.screenshot({ path: OUT + 'traversee-jury.png' })
  await page.click(b)
  await attendre(400)
  ok(await page.evaluate(() => !document.documentElement.classList.contains('traversee-active') && !localStorage.getItem('aube.traversee')), 'jury : 2e clic → traversée arrêtée')
  ok(await page.$eval(b, (n) => n.getAttribute('aria-pressed') === 'false' && /traversée/i.test(n.textContent)), 'jury : libellé revenu')
  ok(erreurs.length === 0, `jury : aucune erreur JS (${erreurs.join(' | ')})`)
  await ctx.close()
}

await browser.close()
console.log(echecs ? `ÉCHECS : ${echecs}` : 'TOUT OK')
process.exit(echecs ? 1 : 0)
