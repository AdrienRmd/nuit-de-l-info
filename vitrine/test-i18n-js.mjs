// Tests i18n : bascule FR | EN de la barre (toutes pages, persistance locale)
// + « Contrôle britannique » : les libellés posés par JS (quiz, jeu) passent
// en anglais puis reviennent à la langue CHOISIE (FR ou EN).
// Usage : node test-i18n-js.mjs   (banc autonome 127.0.0.1:8094, prérequis npm run build)
import { chromium } from 'playwright'
import { spawn, execFileSync } from 'node:child_process'
const ICI = new URL('./', import.meta.url).pathname
const PORT = 8094
const BASE = `http://127.0.0.1:${PORT}/ndi2026/`
execFileSync(ICI + 'banc.sh', ['--preparer'], { stdio: 'inherit' })
const php = spawn('php', ['-d', `sys_temp_dir=${ICI}.banc/tmp`, '-S', `127.0.0.1:${PORT}`, '-t', ICI + '.banc'], { stdio: 'ignore' })
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))
await attendre(600)

let echecs = 0
const ok = (c, msg) => { console.log((c ? '  OK ' : '  KO ') + msg); if (!c) echecs++ }
const browser = await chromium.launch()
// traversée déjà commencée à la seconde `a` (34 = contrôle britannique)
async function page(url, a, langue, vp = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block' })
  const p = await ctx.newPage()
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  if (langue) await ctx.addInitScript((l) => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', '1'); localStorage.setItem('aube.langue', l) } }, langue)
  if (a !== undefined) await ctx.addInitScript((a) => { localStorage.setItem('aube.traversee', JSON.stringify({ debut: Date.now() - a * 1000 })) }, a)
  await p.goto(BASE + url + '?nosw=1', { waitUntil: 'load' })
  await attendre(500)   // traversee.js applique la langue au 1er pas
  return { ctx, p, erreurs }
}

try {
  console.log('quiz (anglais)')
  {
    const { ctx, p, erreurs } = await page('quiz.html', 34)
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'page en anglais')
    await p.click('.quiz-opt >> nth=0')
    ok(await p.textContent('#q-next') === 'Next', `bouton suivant : ${await p.textContent('#q-next')}`)
    const v = await p.getAttribute('#q-expl', 'data-verdict')
    ok(v === 'Correct' || v === 'No', `pastille : ${v}`)
    const n = await p.locator('#q-options .quiz-opt').count()
    for (let k = 0; ; k++) {
      if (k > 0) await p.click('.quiz-opt >> nth=0')
      if (!(await p.isHidden('#quiz-root'))) {
        const lib = await p.textContent('#q-next')
        if (lib === 'See the result') { await p.click('#q-next'); break }
        await p.click('#q-next')
      }
      if (k > 20) break
    }
    const titre = await p.textContent('#quiz-done-title')
    ok(/^(Flawless|Almost|Solid|Average|It’s a start)/.test(titre), `verdict anglais : ${titre}`)
    ok(await p.textContent('#q-restart') === 'Play again', 'bouton rejouer anglais')
    ok(/^With an account/.test(await p.textContent('#quiz-xp')), `texte XP anglais : ${await p.textContent('#quiz-xp')}`)
    // retour français à chaud (saut à 50 s via le moteur : on arrête la traversée)
    await p.click('.trav-quitter')
    await attendre(400)
    ok(await p.evaluate(() => document.documentElement.lang) === 'fr', 'retour en français')
    const t2 = await p.textContent('#quiz-done-title')
    ok(!/Flawless|Almost|Solid|Average|start/.test(t2) && t2.length > 0, `verdict relu en français : ${t2}`)
    ok(/^Avec un compte/.test(await p.textContent('#quiz-xp')), 'texte XP relu en français')
    ok(n >= 2 && erreurs.length === 0, `aucune erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }

  console.log('quiz (français, hors traversée)')
  {
    const { ctx, p, erreurs } = await page('quiz.html')
    await p.click('.quiz-opt >> nth=0')
    ok(await p.textContent('#q-next') === 'Suivant', 'bouton Suivant')
    ok(['Exact', 'Non'].includes(await p.getAttribute('#q-expl', 'data-verdict')), 'pastille Exact/Non')
    ok(erreurs.length === 0, 'aucune erreur JS')
    await ctx.close()
  }

  console.log('jeu (anglais)')
  {
    const { ctx, p, erreurs } = await page('jeu.html', 34)
    await p.waitForSelector('#verrous .v-etat')
    ok(await p.textContent('#verrous .v-etat >> nth=0') === 'Locked', `état verrou : ${await p.textContent('#verrous .v-etat >> nth=0')}`)
    ok(await p.textContent('#g-start') === 'Start the mission', `bouton lancer : ${await p.textContent('#g-start')}`)
    ok(await p.textContent('#g-save') === 'Add to the board', 'bouton inscrire anglais')
    await p.click('#verrous .verrou >> nth=0')
    await p.click('#p-submit')
    ok(await p.textContent('#p-feedback') === 'Type an answer.', `retour vide : ${await p.textContent('#p-feedback')}`)
    ok(/^Hint/.test(await p.textContent('#p-hint')), `bouton indice : ${await p.textContent('#p-hint')}`)
    await p.click('.trav-quitter')
    await attendre(400)
    ok(await p.textContent('#p-feedback') === 'Saisissez une réponse.', `retour relu en français : ${await p.textContent('#p-feedback')}`)
    ok(await p.textContent('#verrous .v-etat >> nth=0') === 'Fermé', 'état verrou relu en français')
    ok(/^Indice/.test(await p.textContent('#p-hint')), 'bouton indice relu en français')
    ok(erreurs.length === 0, `aucune erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }

  console.log('bascule FR | EN : toutes les pages')
  {
    const PAGES = ['index', 'jeu', 'quiz', 'boutique', 'a-propos', 'mentions-legales', 'jury', 'traversee', 'connexion', 'espace']
    const { ctx, p, erreurs } = await page('index.html')
    for (const nom of PAGES) {
      await p.goto(BASE + nom + '.html?nosw=1', { waitUntil: 'load' })
      await attendre(300)
      const avant = await p.evaluate(() => document.documentElement.lang)
      await p.click('[data-langue-choix="en"]')
      await attendre(150)
      const r = await p.evaluate(() => ({
        lang: document.documentElement.lang, titre: document.title,
        nav: document.querySelector('[data-t="site.nav.3.libelle"]')?.textContent,
        en: document.querySelector('[data-langue-choix="en"]').getAttribute('aria-pressed'),
        fr: document.querySelector('[data-langue-choix="fr"]').getAttribute('aria-pressed'),
        groupe: document.querySelector('.langue').getAttribute('aria-label'),
        cle: localStorage.getItem('aube.langue')
      }))
      ok(avant === 'fr' && r.lang === 'en' && r.nav === 'The team' && r.en === 'true' && r.fr === 'false' && r.groupe === 'Site language' && r.cle === 'en',
        `${nom} : FR → EN (${r.titre})`)
      await p.reload({ waitUntil: 'load' })
      await attendre(300)
      ok(await p.evaluate(() => document.documentElement.lang) === 'en', `${nom} : EN gardé au rechargement`)
      await p.click('[data-langue-choix="fr"]')
      await attendre(150)
      const f = await p.evaluate(() => [document.documentElement.lang, document.querySelector('[data-t="site.nav.3.libelle"]')?.textContent, localStorage.getItem('aube.langue')])
      ok(f[0] === 'fr' && f[1] === 'L’équipe' && f[2] === null, `${nom} : EN → FR (${f.join(' · ')})`)
    }
    // accueil : sections construites en JS traduites aussi
    await p.goto(BASE + 'index.html?nosw=1', { waitUntil: 'load' })
    await p.click('[data-langue-choix="en"]')
    await attendre(300)
    ok(/^We don/.test(await p.textContent('.galerie-titre')), 'accueil : titre de la galerie en anglais')
    ok(erreurs.length === 0, `aucune erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }

  console.log('bascule : cibles ≥ 44 px, mobile 390')
  {
    const { ctx, p, erreurs } = await page('jeu.html', undefined, undefined, { width: 390, height: 844 })
    const tailles = await p.$$eval('[data-langue-choix]', (bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return [r.width, r.height, r.right] }))
    ok(tailles.length === 2 && tailles.every(([w, h, d]) => w >= 44 && h >= 44 && d <= 390), `cibles : ${JSON.stringify(tailles)}`)
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'aucun débordement horizontal')
    ok(erreurs.length === 0, 'aucune erreur JS')
    await ctx.close()
  }

  console.log('contrôle britannique → retour à la langue CHOISIE (EN)')
  {
    const { ctx, p, erreurs } = await page('quiz.html', 34, 'en')
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'anglais pendant le contrôle')
    await p.click('.trav-quitter')
    await attendre(400)
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'reste en anglais après la traversée (choix EN)')
    ok(await p.textContent('[data-t="site.nav.3.libelle"]') === 'The team', 'nav toujours en anglais')
    ok(erreurs.length === 0, 'aucune erreur JS')
    await ctx.close()
  }
  {
    // choix FR, saut au contrôle puis à l'étape « retour » (50 s) : FR
    const { ctx, p, erreurs } = await page('jeu.html', 46)
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'choix FR : anglais imposé à ~46 s')
    ok(await p.getAttribute('[data-langue-choix="fr"]', 'aria-pressed') === 'true', 'la bascule montre toujours le choix FR')
    await attendre(4500)
    ok(await p.evaluate(() => document.documentElement.lang) === 'fr', 'à 50 s : retour au français choisi')
    ok(erreurs.length === 0, 'aucune erreur JS')
    await ctx.close()
  }
  {
    // choix EN, étape « retour » : reste EN ; changer d'avis pendant le contrôle → appliqué après
    const { ctx, p, erreurs } = await page('jeu.html', 46, 'en')
    await p.click('[data-langue-choix="fr"]')
    await attendre(200)
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'pendant le contrôle, l’anglais reste imposé')
    await attendre(4500)
    ok(await p.evaluate(() => document.documentElement.lang) === 'fr', 'après le contrôle : le nouveau choix (FR) s’applique')
    ok(erreurs.length === 0, 'aucune erreur JS')
    await ctx.close()
  }
} finally {
  await browser.close()
  php.kill()
}
console.log(echecs ? `${echecs} échec(s)` : 'tout est vert')
process.exit(echecs ? 1 : 0)
