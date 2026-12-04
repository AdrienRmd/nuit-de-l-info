/* Test robustesse runtime (boucle 3) : boutique données corrompues, quiz
   rechargement tardif, curseur rAF à convergence, pagehide bfcache.
   Usage : npm run build && node test-robustesse.mjs (sert dist/ via vite preview). */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const PORT = Number(process.env.AUBE_PORT) || 8097, BASE = `http://127.0.0.1:${PORT}/`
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

  // 2b. Caméléon N3 : lecture épurée — bascule (souris + clavier), persistance, rechargement,
  //     3D retirée/rendue (WebGL swiftshader), typo/contraste, libellé EN, mobile 390 px
  {
    const b3 = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
    const ctx = await b3.newContext({ viewport: { width: 1280, height: 900 } })
    const q = await ctx.newPage(); const err = []; q.on('pageerror', (e) => err.push(e.message))
    const CLE = 'aube.lecture-epuree'
    const etat = () => q.evaluate((c) => ({
      pressed: document.getElementById('lecture-epuree')?.getAttribute('aria-pressed'),
      mode: document.documentElement.dataset.lecture || '',
      cle: localStorage.getItem(c),
      vue3d: document.querySelectorAll('#produit-root .vue3d, #produit-root canvas').length,
      fond: [...document.querySelectorAll('.fond-anime')].every((f) => getComputedStyle(f).display === 'none'),
      corps: parseFloat(getComputedStyle(document.querySelector('#produit-root .prod-ligne, #produit-root .prod-benefices p')).fontSize),
      contraste: (() => { const a = document.querySelector('#produit-root .prod-etiquette'), b = document.querySelector('#produit-root .prod-titre'); return getComputedStyle(a).color === getComputedStyle(b).color })(),
      transition: getComputedStyle(document.querySelector('#produit-root .prod')).transitionDuration
    }), CLE)
    const attendre3d = async () => { await q.locator('#produit-root .prod-media').scrollIntoViewIfNeeded(); return q.waitForSelector('#produit-root .vue3d-canvas', { timeout: 8000 }).then(() => true, () => false) }
    await q.goto(BASE + 'boutique.html', { waitUntil: 'networkidle' })
    const bt = q.locator('#lecture-epuree')
    verif(await bt.isVisible() && /Lecture épurée/.test(await bt.innerText()), 'lecture épurée : bascule visible, libellé FR')
    const e0 = await etat()
    verif(e0.pressed === 'false' && !e0.mode && e0.cle === null, 'lecture épurée : désactivée par défaut')
    const avec3d = await attendre3d()
    console.log(`   (WebGL ${avec3d ? 'actif : 3D montée' : 'absent : photo seule'})`)
    // clavier : Tab jusqu'à la bascule puis Espace
    // départ : DERNIER produit du sélecteur (5 produits depuis le canevas marketing : … velo, grlvl, roller)
    await q.evaluate(() => { window.scrollTo(0, 0); document.getElementById('sw-roller').focus() })
    // N4 : la bascule de niveau (#niv-debutant, #niv-expert) s'intercale : produit → niveau → lecture
    for (let k = 0; k < 3; k++) await q.keyboard.press('Tab')
    verif(await q.evaluate(() => document.activeElement?.id === 'lecture-epuree' && document.activeElement.matches(':focus-visible')), 'lecture épurée : atteinte au clavier (Tab), focus visible')
    await q.keyboard.press('Space'); await q.waitForTimeout(150)
    const e1 = await etat()
    verif(e1.pressed === 'true' && e1.mode === 'epuree' && e1.cle === '1', `lecture épurée : Espace → aria-pressed=true, :root marqué, localStorage ${CLE}=1`)
    verif(await q.evaluate(() => document.activeElement?.id === 'lecture-epuree'), 'lecture épurée : focus conservé après bascule')
    verif(e1.vue3d === 0 && await q.locator('#produit-root .prod-media img').isVisible(), `lecture épurée : 3D retirée, photo affichée (${e1.vue3d})`)
    verif(e1.fond && e1.transition === '0s', `lecture épurée : fond animé masqué, transitions coupées (${e1.transition})`)
    verif(e1.corps >= 18 && e1.corps > e0.corps, `lecture épurée : typo agrandie ${e0.corps}px → ${e1.corps}px`)
    verif(e1.contraste && !e0.contraste, 'lecture épurée : tons secondaires ramenés à l’encre pleine')
    await q.click('#sw-velo')
    verif(await q.evaluate(() => document.getElementById('produit-root').dataset.peau) === 'tech' && !(await q.evaluate(() => document.getElementById('produit-root').classList.contains('mue'))), 'lecture épurée : bascule produit immédiate, sans mue')
    // la fiche choisie est gardée dans l'URL (?p=velo) : on recharge la page nue (fiche de référence chaussettes)
    await q.goto(BASE + 'boutique.html', { waitUntil: 'networkidle' }); await q.waitForTimeout(avec3d ? 1500 : 300)
    await q.locator('#produit-root .prod-media').scrollIntoViewIfNeeded(); await q.waitForTimeout(avec3d ? 1500 : 200)
    const e2 = await etat()
    verif(e2.pressed === 'true' && e2.mode === 'epuree' && e2.vue3d === 0 && e2.corps >= 18, 'lecture épurée : persistée au rechargement (toujours sans 3D)')
    await q.evaluate(() => document.querySelector('[data-langue-choix="en"]')?.click()); await q.waitForTimeout(150)
    verif(/Focused reading/.test(await bt.innerText()), `lecture épurée : libellé EN (${(await bt.innerText()).trim()})`)
    await q.evaluate(() => document.querySelector('[data-langue-choix="fr"]')?.click()); await q.waitForTimeout(150)
    await bt.click(); await q.waitForTimeout(150)
    const e3 = await etat()
    verif(e3.pressed === 'false' && !e3.mode && e3.cle === null && !e3.contraste, 'lecture épurée : désactivation → clé retirée, styles d’origine')
    if (avec3d) verif(await attendre3d(), 'lecture épurée : 3D remontée à la désactivation')
    await q.reload({ waitUntil: 'networkidle' })
    verif((await etat()).pressed === 'false', 'lecture épurée : désactivée au rechargement')
    verif(err.length === 0, `lecture épurée : 0 erreur JS (${err.join(' | ')})`)
    await ctx.close()
    // mobile 390 px + reduced-motion : bascule ≥ 44 px, pas de débordement
    const m = await b3.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    await m.addInitScript(() => localStorage.setItem('aube.lecture-epuree', '1'))
    await m.goto(BASE + 'boutique.html', { waitUntil: 'networkidle' })
    const h = await m.locator('#lecture-epuree').evaluate((e) => e.getBoundingClientRect().height)
    verif(h >= 44 && await m.locator('#lecture-epuree').getAttribute('aria-pressed') === 'true'
      && !(await m.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `lecture épurée mobile : cible ${h}px, active, pas de débordement`)
    await m.close(); await b3.close()
  }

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
