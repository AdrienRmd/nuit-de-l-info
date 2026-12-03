/* Test robustesse runtime (boucle 3) : boutique données corrompues, quiz
   rechargement tardif, curseur rAF à convergence, pagehide bfcache.
   Usage : npm run build && node test-robustesse.mjs (sert dist/ via vite preview). */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const PORT = 8097, BASE = `http://127.0.0.1:${PORT}/`
const srv = spawn(new URL('./node_modules/.bin/vite', import.meta.url).pathname, ['preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore' })
let ok = 0, ko = 0
const verif = (c, m) => { c ? ok++ : ko++; console.log(`${c ? 'OK' : 'KO'} ${m}`) }
try {
  for (let k = 0; k < 40; k++) { try { await fetch(BASE); break } catch { await new Promise((r) => setTimeout(r, 250)) } }
  const browser = await chromium.launch()
  const neuve = async () => { const p = await browser.newPage({ viewport: { width: 1280, height: 900 } }); p.erreurs = []; p.on('pageerror', (e) => p.erreurs.push(e.message)); return p }

  // 1. boutique : produit sans images/note/avis, url javascript:
  let p = await neuve()
  await p.route('**/data/produits.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify([
    { id: 'chaussettes', label: 'Chaussette test', url: 'javascript:alert(1)' },
    { id: 'velo', label: 'Vélo test', url: 'https://www.decathlon.fr/x', note: 4.6, avis: 'n/a', images: 'pas-un-tableau', benefices: [] }
  ]) }))
  await p.goto(BASE + 'boutique.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(800)
  verif(p.erreurs.length === 0, `boutique corrompue : 0 erreur JS (${p.erreurs.join(' | ')})`)
  verif(await p.locator('#produit-root .prod-titre').innerText().then((t) => /test/i.test(t)), 'boutique corrompue : produit rendu')
  verif(await p.locator('a[href^="javascript"]').count() === 0, 'aucun lien javascript:')
  verif(await p.locator('#produit-root .prod-avis').count() === 0, 'note absente → ligne avis masquée')
  verif(await p.locator('#produit-root .prod-media img').count() === 0, 'images absentes → pas d’<img src="undefined">')
  await p.click('#sw-velo'); await p.waitForTimeout(500)
  verif(p.erreurs.length === 0, 'vélo : 0 erreur JS')
  verif(/^4,6\/5$/.test((await p.locator('#produit-root .prod-avis').innerText()).trim()), 'vélo : note sans compte d’avis invalide')
  verif(await p.locator('#produit-root .prod-cta a[href="https://www.decathlon.fr/x"]').count() === 1, 'vélo : lien https conservé')
  await p.close()

  // 2. boutique nominale (données réelles/embarquées)
  p = await neuve()
  await p.goto(BASE + 'boutique.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(500)
  verif(p.erreurs.length === 0 && await p.locator('#produit-root .prod-avis').count() === 1 && await p.locator('#produit-root .prod-media img').count() === 1
    && await p.locator('#produit-root .prod-cta a[href^="http"]').count() === 1, 'boutique nominale : avis + image + CTA')
  await p.close()

  // 3. quiz : questions serveur tardives, partie entamée → pas de remplacement ; appliquées au restart
  p = await neuve()
  let libere; const attente = new Promise((r) => (libere = r))
  await p.route('**/data/quiz.json', async (r) => { await attente; r.fulfill({ contentType: 'application/json', body: JSON.stringify({ questions: [{ q: 'QUESTION SERVEUR', opts: ['a', 'b'], a: 0 }] }) }) })
  await p.goto(BASE + 'quiz.html', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.quiz-opt')
  const q1 = await p.locator('#q-question').innerText()
  await p.locator('.quiz-opt').first().click()
  libere(); await p.waitForTimeout(600)
  verif(await p.locator('#q-question').innerText() === q1, 'quiz : réponse verrouillée → question inchangée à l’arrivée du JSON')
  verif(p.erreurs.length === 0, 'quiz : 0 erreur JS')
  await p.close()
  p = await neuve()
  await p.route('**/data/quiz.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ questions: [{ q: 'QUESTION SERVEUR', opts: ['a', 'b'], a: 0 }] }) }))
  await p.goto(BASE + 'quiz.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(400)
  verif(/QUESTION SERVEUR/.test(await p.locator('#q-question').innerText()), 'quiz : partie non entamée → questions serveur affichées')
  await p.close()

  // 4. curseur : boucle rAF arrêtée à convergence, relancée au pointermove
  p = await neuve()
  await p.addInitScript(() => {
    window.__boucle = 0
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (cb) => { if (cb.name === 'boucle') window.__boucle++; return raf(cb) }
  })
  await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(800)
  const actif = await p.evaluate(() => document.documentElement.classList.contains('curseur-actif'))
  if (actif) {
    await p.mouse.move(100, 100); await p.mouse.move(700, 500, { steps: 5 }); await p.waitForTimeout(1500)
    const a = await p.evaluate(() => window.__boucle); await p.waitForTimeout(800)
    const b = await p.evaluate(() => window.__boucle)
    verif(a > 0 && a === b, `curseur : rAF arrêté à convergence (${a} → ${b})`)
    await p.mouse.move(200, 200); await p.waitForTimeout(300)
    verif(await p.evaluate(() => window.__boucle) > b, 'curseur : rAF relancé au pointermove')
  } else console.log('-- curseur inactif dans ce navigateur (pointer/coarse) : test sauté')

  // 5. pagehide persisted : rien détruit
  const avant = await p.evaluate(() => document.querySelectorAll('canvas').length)
  await p.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })))
  await p.waitForTimeout(300)
  verif(p.erreurs.length === 0 && await p.evaluate(() => document.documentElement.classList.contains('lenis')) !== false
    && await p.evaluate(() => document.querySelectorAll('canvas').length) === avant, `pagehide persisted : sections conservées (${avant} canvas)`)
  await p.close()
  await browser.close()
} finally { srv.kill() }
console.log(`\n${ok}/${ok + ko} tests OK`)
process.exit(ko ? 1 : 0)
