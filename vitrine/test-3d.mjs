/* Test visionneuses 3D de la boutique (chaussettes + vélo, procéduraux).
   • nominal : 3D monté après le 1er rendu, three en chunk dynamique, 1 seul canvas,
     drag = rotation, molette = zoom borné, flèches, bascule Photo/3D, 0 requête externe ;
   • sans WebGL : la photo reste, aucun cadre 3D, 0 erreur ;
   • reduced-motion : aucune dérive (2 captures identiques), drag OK ;
   • mobile tactile : 1 doigt = rotation, 2 doigts = zoom ;
   • score caméléon inchangé (jauge vélo 20/20, chaussettes 6,3) ;
   • modèles vivants (tente, sac, ballon, montre) : gabarits distincts, garde perf
     cohérente (data-perf / data-fps), drag, reduced-motion statique, mobile densité ≤ 1,5 ;
   • coloris : pastilles = boutons aria-pressed ≥ 44 px, clic/clavier/tap recolore
     le modèle (data-teinte + rendu changé), libellé annoncé (aria-live),
     photo inchangée, vélo (1 coloris) sans erreur ; captures shots-pivot/couleurs-*.png.
   Usage : npm run build && node test-3d.mjs (sert dist/ via vite preview). */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const PORT = 8097, BASE = `http://127.0.0.1:${PORT}/`
const srv = spawn(new URL('./node_modules/.bin/vite', import.meta.url).pathname, ['preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore' })
const SHOTS = new URL('../shots-pivot/', import.meta.url).pathname
let ok = 0, ko = 0
const verif = (c, m) => { c ? ok++ : ko++; console.log(`${c ? 'OK' : 'KO'} ${m}`) }
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const capture = async (p) => (await p.locator('#produit-root .vue3d').screenshot()).toString('base64')
const teinte = (p) => p.evaluate(() => document.querySelector('#produit-root .vue3d')?.dataset.teinte)
const presse = (p) => p.evaluate(() => [...document.querySelectorAll('#produit-root .pastille')].map((b) => b.getAttribute('aria-pressed')).join(','))
const jauge = (p) => p.evaluate(() => document.querySelector('.jauge-legende strong')?.textContent)

try {
  for (let k = 0; k < 40; k++) { try { await fetch(BASE); break } catch { await pause(250) } }
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
  const neuve = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 900 }, serviceWorkers: 'block',
      reducedMotion: opts.reduit ? 'reduce' : 'no-preference', hasTouch: !!opts.tactile, isMobile: !!opts.tactile, deviceScaleFactor: opts.tactile ? 2 : 1 })
    if (opts.sansWebgl) await ctx.addInitScript(() => {
      delete window.WebGLRenderingContext; delete window.WebGL2RenderingContext
      const g = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a) }
    })
    const p = await ctx.newPage(); p.erreurs = []; p.externes = []; p.requetes = []
    p.on('pageerror', (e) => p.erreurs.push(e.message))
    p.on('console', (m) => { if (m.type() === 'error') p.erreurs.push(m.text()) })
    p.on('request', (r) => { p.requetes.push({ url: r.url(), t: Date.now() }); if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) p.externes.push(r.url()) })
    await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort())
    return p
  }
  const charge = async (p) => {
    await p.goto(BASE + 'boutique.html', { waitUntil: 'load' })
    p.tLoad = Date.now()
    await p.waitForSelector('#produit-root .vue3d-pret', { timeout: 8000 }).catch(() => {})
    await pause(300)
  }

  // ---------- 1. nominal desktop ----------
  let p = await neuve(); await charge(p)
  const three = p.requetes.find((r) => /three\.module/.test(r.url))
  verif(three && p.requetes.find((r) => /produit-3d/.test(r.url)), `three + produit-3d chargés en dynamique (${three ? 'oui' : 'non'})`)
  const html = await (await fetch(BASE + 'boutique.html')).text()
  verif(!/three\.module|produit-3d/.test(html), 'three absent du HTML initial (ni script ni modulepreload)')
  verif(await p.locator('#produit-root .vue3d-pret canvas').count() === 1, 'chaussettes : canvas 3D monté et prêt')
  // fondu CSS 420 ms : on attend sa fin (≤ 2 s) au lieu d'un délai fixe
  const o = await p.waitForFunction(() => getComputedStyle(document.querySelector('.vue3d img')).opacity === '0', null, { timeout: 2000 }).then(() => '0').catch(() => p.evaluate(() => getComputedStyle(document.querySelector('.vue3d img')).opacity))
  verif(o === '0', `photo effacée sous le 3D (poster) (${o})`)
  await pause(4200)   // dérive d'invitation terminée (≤ 4 s)
  const a1 = await capture(p); await pause(500); const a2 = await capture(p)
  verif(a1 === a2, 'dérive arrêtée après ≤ 4 s (rendu stable)')
  await p.screenshot({ path: SHOTS + 'boutique-3d-chaussettes.png' })
  const box = await p.locator('#produit-root .vue3d').boundingBox()
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2
  await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + 120, cy + 10, { steps: 8 }); await p.mouse.up()
  await pause(1500)
  const a3 = await capture(p)
  verif(a3 !== a2, 'drag souris : le modèle tourne')
  verif(await p.evaluate(() => document.querySelector('.vue3d').classList.contains('vue3d-touche')), 'aide « glisser » masquée après le 1er geste')
  const y0 = await p.evaluate(() => scrollY)
  await p.mouse.wheel(0, -400); await pause(800)
  const a4 = await capture(p)
  verif(a4 !== a3 && await p.evaluate(() => scrollY) === y0, 'molette : zoom, page non défilée')
  const yAv = await p.evaluate(() => scrollY)
  for (let k = 0; k < 15; k++) { await p.mouse.wheel(0, 400); await pause(30) }
  await pause(500)
  const yAp = await p.evaluate(() => scrollY)
  verif(yAp > yAv, `zoom en butée basse (0,8×) : la molette rend la main à la page (${yAv} → ${yAp})`)
  await p.evaluate(() => scrollTo(0, 0)); await pause(300)
  await p.focus('#produit-root .vue3d'); await p.keyboard.press('ArrowRight'); await pause(700)
  verif(await capture(p) !== a4, 'clavier : flèche = rotation')
  verif(await p.evaluate(() => document.activeElement.matches('.vue3d:focus-visible')), 'focus-visible sur le cadre 3D')
  await p.click('.vue3d-bascule'); await pause(600)
  verif(await p.evaluate(() => getComputedStyle(document.querySelector('.vue3d img')).opacity) === '1', 'bascule : photo visible')
  await p.click('.vue3d-bascule'); await pause(600)
  verif(await p.evaluate(() => getComputedStyle(document.querySelector('.vue3d img')).opacity) === '0', 'bascule : retour 3D')
  verif(await jauge(p) === '6,3', `score chaussettes inchangé (${await jauge(p)})`)

  // ---------- 1b. coloris ----------
  const nP = await p.locator('#produit-root .pastille').count()
  verif(nP === 4 && await p.evaluate(() => [...document.querySelectorAll('#produit-root .pastille')].every((b) => b.tagName === 'BUTTON' && b.type === 'button')), `coloris : 4 pastilles <button> (${nP})`)
  verif(await presse(p) === 'true,false,false,false', `coloris : 1re pastille active par défaut (${await presse(p)})`)
  verif(await teinte(p) === '222222', `coloris : modèle teint en « noir » au montage (${await teinte(p)})`)
  verif(await p.evaluate(() => { const g = document.querySelector('#produit-root .prod-couleurs'); return g.getAttribute('role') === 'group' && !!g.getAttribute('aria-label') && g.querySelector('.prod-teinte[aria-live="polite"]')?.textContent === 'noir' }), 'coloris : groupe nommé + libellé « noir » en aria-live')
  const tailles = await p.evaluate(() => [...document.querySelectorAll('#produit-root .pastille')].map((b) => { const r = b.getBoundingClientRect(); return Math.min(r.width, r.height) }))
  verif(tailles.every((x) => x >= 44), `coloris : cibles ≥ 44 px (${tailles.map(Math.round).join('/')})`)
  const imgSrc = await p.evaluate(() => document.querySelector('.vue3d img').currentSrc)
  await p.locator('#produit-root .prod-une').screenshot({ path: SHOTS + 'couleurs-avant.png' })
  const LIB = ['noir', 'blanc', 'blanc-ultra', 'noir-fume'], HEXV = ['222222', 'f1f1f1', 'e6e6f9', '2c2b2e']
  let precedente = await capture(p)
  for (const i of [1, 2, 3, 0]) {
    await p.locator('#produit-root .pastille').nth(i).click(); await pause(900)
    const c = await capture(p)
    verif(await teinte(p) === HEXV[i] && c !== precedente, `coloris : clic « ${LIB[i]} » → matériau ${await teinte(p)}, rendu changé`)
    verif(await presse(p) === [0, 1, 2, 3].map((k) => String(k === i)).join(','), `coloris : aria-pressed suit (${await presse(p)})`)
    await p.locator('#produit-root .prod-une').screenshot({ path: SHOTS + `couleurs-${LIB[i]}.png` })
    precedente = c
  }
  verif(await p.evaluate(() => document.querySelector('#produit-root .prod-teinte').textContent) === 'noir', 'coloris : libellé annoncé mis à jour')
  // clavier : Tab jusqu'à la pastille « blanc », Espace puis Entrée sur « noir fumé »
  await p.focus('#produit-root .pastille >> nth=0'); await p.keyboard.press('Tab')
  verif(await p.evaluate(() => document.activeElement.matches('.pastille:focus-visible')), 'coloris clavier : focus-visible sur la pastille')
  await p.keyboard.press('Space'); await pause(900)
  verif(await teinte(p) === 'f1f1f1' && await presse(p) === 'false,true,false,false', `coloris clavier : Espace → blanc (${await teinte(p)})`)
  await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await pause(900)
  verif(await teinte(p) === '2c2b2e', `coloris clavier : Entrée → noir fumé (${await teinte(p)})`)
  await p.click('.vue3d-bascule'); await pause(800)
  { const [src, op] = await p.evaluate(() => { const i = document.querySelector('.vue3d img'); return [i.currentSrc, getComputedStyle(i).opacity] })
    verif(src === imgSrc && op === '1', `coloris : photo inchangée (même visuel, opacité ${op})`) }
  await p.click('.vue3d-bascule'); await pause(800)
  verif(await teinte(p) === '2c2b2e', 'coloris : teinte conservée après Photo ⇄ 3D')
  verif(await jauge(p) === '6,3', 'coloris : score inchangé')
  await p.click('#sw-velo'); await p.waitForSelector('#produit-root .prod--tech .vue3d-pret', { timeout: 8000 }).catch(() => {})
  await pause(4500)
  verif(await p.locator('canvas.vue3d-canvas').count() === 1, `vélo : 1 seul canvas dans la page (${await p.locator('canvas.vue3d-canvas').count()})`)
  verif(await jauge(p) === '20', `score vélo inchangé (${await jauge(p)})`)
  verif(await p.locator('#produit-root .pastille').count() === 1 && await presse(p) === 'true', 'vélo : 1 pastille, active')
  // capture à défilement identique (le clic fait défiler : la barre fixe recouvrirait le cadre)
  await p.evaluate(() => scrollTo(0, 0)); await pause(300)
  const v0 = await capture(p); await p.click('#produit-root .pastille')
  await p.evaluate(() => scrollTo(0, 0)); await pause(600)
  const v1 = await capture(p)
  verif(v1 === v0 && await presse(p) === 'true', 'vélo : sélection du coloris unique sans changement visible')
  await p.screenshot({ path: SHOTS + 'boutique-3d-velo.png' })
  await p.locator('#produit-root .vue3d').screenshot({ path: SHOTS + 'boutique-3d-velo-zoom.png' })
  await p.click('#sw-chaussettes'); await p.waitForTimeout(600); await p.click('#sw-velo'); await p.waitForTimeout(200); await p.click('#sw-chaussettes')
  await p.waitForSelector('#produit-root .prod--simple .vue3d-pret', { timeout: 8000 }).catch(() => {})
  verif(await p.locator('canvas.vue3d-canvas').count() === 1, 'bascules rapides : toujours 1 canvas')
  await pause(300)
  verif(await presse(p) === 'true,false,false,false' && await teinte(p) === '222222', `retour chaussettes : coloris réinitialisé au 1er (${await teinte(p)})`)
  verif(p.externes.length === 0, `0 requête externe (${p.externes.join(' ')})`)
  verif(p.erreurs.length === 0, `0 erreur JS ${p.erreurs.join(' | ')}`)
  await p.context().close()

  // ---------- 2. sans WebGL ----------
  p = await neuve({ sansWebgl: true }); await charge(p); await pause(800)
  verif(await p.locator('.vue3d').count() === 0 && await p.locator('#produit-root .prod-media img').count() === 1, 'sans WebGL : photo seule, aucun cadre 3D')
  verif(!p.requetes.some((r) => /three\.module/.test(r.url)), 'sans WebGL : three jamais téléchargé')
  await p.click('#sw-velo'); await pause(600)
  verif(await jauge(p) === '20' && await p.locator('#produit-root .prod--tech .prod-media img').count() === 1, 'sans WebGL : bascule vélo fonctionnelle')
  verif(p.erreurs.length === 0, `sans WebGL : 0 erreur JS ${p.erreurs.join(' | ')}`)
  await p.context().close()

  // ---------- 3. reduced-motion ----------
  p = await neuve({ reduit: true }); await charge(p)
  const r1 = await capture(p); await pause(1200); const r2 = await capture(p)
  verif(r1 === r2, 'reduced-motion : aucune dérive')
  const b = await p.locator('#produit-root .vue3d').boundingBox()
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2 + 100, b.y + b.height / 2, { steps: 5 }); await p.mouse.up()
  await pause(200)
  const r3 = await capture(p); await pause(600); const r4 = await capture(p)
  verif(r3 !== r2 && r3 === r4, 'reduced-motion : drag OK, sans inertie')
  await p.locator('#produit-root .pastille').nth(1).click(); await pause(150)
  const r5 = await capture(p); await pause(600); const r6 = await capture(p)
  verif(await teinte(p) === 'f1f1f1' && r5 !== r4 && r5 === r6, 'reduced-motion : coloris appliqué instantanément (pas de fondu)')
  verif(p.erreurs.length === 0, 'reduced-motion : 0 erreur JS')
  await p.context().close()

  // ---------- 4. mobile tactile (CDP) ----------
  p = await neuve({ tactile: true, viewport: { width: 390, height: 844 } }); await charge(p)
  await p.locator('#produit-root .vue3d').scrollIntoViewIfNeeded(); await pause(4500)
  const cdp = await p.context().newCDPSession(p)
  const m = await p.locator('#produit-root .vue3d').boundingBox()
  const mx = m.x + m.width / 2, my = m.y + m.height / 2
  const touche = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) })
  const t0 = await capture(p)
  await touche('touchStart', [[mx - 60, my]])
  for (let k = 1; k <= 8; k++) { await touche('touchMove', [[mx - 60 + k * 15, my]]); await pause(16) }
  await touche('touchEnd', [])
  await pause(1500)
  const t1 = await capture(p)
  verif(t1 !== t0, 'mobile : 1 doigt = rotation')
  await touche('touchStart', [[mx - 30, my], [mx + 30, my]])
  for (let k = 1; k <= 8; k++) { await touche('touchMove', [[mx - 30 - k * 8, my], [mx + 30 + k * 8, my]]); await pause(16) }
  await touche('touchEnd', [])
  await pause(800)
  verif(await capture(p) !== t1, 'mobile : 2 doigts = zoom')
  verif(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile : pas de débordement horizontal')
  const bt = await p.locator('.vue3d-bascule').boundingBox()
  verif(bt && bt.height >= 44 && bt.width >= 44, `mobile : bouton Photo/3D ≥ 44 px (${bt && Math.round(bt.width)}×${bt && Math.round(bt.height)})`)
  const pb = await p.locator('#produit-root .pastille').nth(1).boundingBox()
  verif(pb && pb.width >= 44 && pb.height >= 44, `mobile : pastille ≥ 44 px (${pb && Math.round(pb.width)}×${pb && Math.round(pb.height)})`)
  await p.locator('#produit-root .pastille').nth(1).tap(); await pause(900)
  verif(await teinte(p) === 'f1f1f1' && await presse(p) === 'false,true,false,false', `mobile : tap pastille → blanc (${await teinte(p)})`)
  verif(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile : coloris sans débordement horizontal')
  await p.locator('#produit-root .prod-une').screenshot({ path: SHOTS + 'couleurs-mobile.png' })
  await p.screenshot({ path: SHOTS + 'boutique-3d-mobile.png' })
  verif(p.erreurs.length === 0, `mobile : 0 erreur JS ${p.erreurs.join(' | ')}`)
  await p.context().close()

  // ---------- 5. modèles vivants (ajout 04/12) : tente, sac, ballon, montre ----------
  const VIVANTS = { tente: 'tente-2s-easy', sac: 'sac-arpenaz-100', ballon: 'ballon-training', montre: 'montre-race-500' }
  const ouvrir = async (q, id) => {
    await q.click('#sw-' + id); await pause(300)
    await q.locator('#produit-root .prod-media').scrollIntoViewIfNeeded()
    return q.waitForFunction((m) => document.querySelector('#produit-root .vue3d-pret')?.dataset.modele === m, VIVANTS[id], { timeout: 20000 }).then(() => true, () => false)
  }
  const etat = (q) => q.evaluate(() => { const c = document.querySelector('#produit-root .vue3d'); return c ? { ...c.dataset, aria: c.getAttribute('aria-label') } : {} })
  p = await neuve(); await charge(p)
  const empreintes = new Set()
  for (const id of Object.keys(VIVANTS)) {
    const pret = await ouvrir(p, id)
    const e = await etat(p)
    verif(pret && e.modele === VIVANTS[id] && /3D/.test(e.aria || ''), `${id} : modèle vivant ${e.modele} (${e.empreinte}), aria-label 3D`)
    empreintes.add(e.empreinte)
    // garde perf cohérente : soit pleine/allégée, soit repli mesuré < 50 i/s
    await p.waitForFunction(() => document.querySelector('#produit-root .vue3d')?.dataset.fps, null, { timeout: 30000 }).catch(() => {})
    const g = await etat(p)
    verif(['plein', 'allege', 'densite-1', 'statique-fps'].includes(g.perf) && (!/statique|densite/.test(g.perf) || Number(g.fps) < 50), `${id} : garde perf ${g.perf} (${g.fps} i/s mesurés)`)
    const bx = await p.locator('#produit-root .vue3d').boundingBox()
    const c0 = await capture(p)
    await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.mouse.down(); await p.mouse.move(bx.x + bx.width / 2 + 140, bx.y + bx.height / 2, { steps: 6 }); await p.mouse.up()
    await pause(900)
    verif(await capture(p) !== c0, `${id} : drag = rotation`)
    verif(await p.locator('canvas.vue3d-canvas').count() === 1, `${id} : 1 seul canvas`)
  }
  verif(empreintes.size === 4, `4 empreintes géométriques distinctes (${[...empreintes].join(' · ')})`)
  verif(p.externes.length === 0 && p.erreurs.length === 0, `modèles vivants : 0 requête externe, 0 erreur JS ${p.erreurs.join(' | ')}`)
  await p.context().close()
  // reduced-motion : pose finale statique (tente déployée, tracé complet), aucune rotation auto
  p = await neuve({ reduit: true }); await charge(p)
  for (const id of ['tente', 'montre']) {
    await ouvrir(p, id); await pause(400)
    const r1 = await capture(p); await pause(1500); const r2 = await capture(p)
    verif(r1 === r2 && (await etat(p)).perf === 'statique-reduit', `reduced-motion ${id} : rendu statique (${(await etat(p)).perf})`)
  }
  await p.context().close()
  // mobile 390 : version allégée (densité ≤ 1,5 malgré DPR 2)
  p = await neuve({ tactile: true, viewport: { width: 390, height: 844 } }); await charge(p)
  await ouvrir(p, 'ballon')
  const dens = await p.evaluate(() => { const c = document.querySelector('canvas.vue3d-canvas'); return c.width / c.clientWidth })
  verif(dens <= 1.5 + 1e-6, `mobile ballon : densité de rendu ${dens.toFixed(2)} ≤ 1,5 (DPR 2)`)
  verif(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile ballon : pas de débordement horizontal')
  await browser.close()
} finally { srv.kill() }
console.log(`\n${ok} OK, ${ko} KO`)
process.exit(ko ? 1 : 0)
