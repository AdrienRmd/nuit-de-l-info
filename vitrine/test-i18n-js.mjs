// Tests i18n : bascule FR | EN de la barre (toutes pages, persistance locale)
// + « Contrôle britannique » : les libellés posés par JS (quiz, jeu) passent
// en anglais puis reviennent à la langue CHOISIE (FR ou EN).
// Usage : node test-i18n-js.mjs   (banc autonome 127.0.0.1:8094, prérequis npm run build)
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { balayer } from './balayage-en.mjs'
import { spawn, execFileSync } from 'node:child_process'
import { CONFIG } from './src/config.js'
// secondes de la frise lues dans la config (recalée sur 50 s par lane-traversee3d) : plus de valeurs figées
const EV = Object.fromEntries(CONFIG.traversee.evenements.map((e) => [e.cle, e.a]))
const A_EN = EV.anglais + 0.5          // début du contrôle britannique
const A_AVANT_FR = EV.francais - 4     // 4 s avant le retour côté français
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
// traversée déjà commencée à la seconde `a` (A_EN = contrôle britannique)
async function page(url, a, langue, vp = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block' })
  const p = await ctx.newPage()
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  if (langue) await ctx.addInitScript((l) => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', '1'); localStorage.setItem('aube.langue', l) } }, langue)
  if (a !== undefined) await ctx.addInitScript((a) => { localStorage.setItem('aube.traversee', JSON.stringify({ debut: Date.now() - a * 1000 })) }, a)
  await p.goto(BASE + url + '?nosw=1', { waitUntil: 'load' })
  if (a === A_EN) await p.clock.setFixedTime(Date.now())   // fenêtre « contrôle britannique » = 10 s depuis la frise 50 s : on fige Date (les timers tournent) pour ne pas dépendre de la charge
  await attendre(500)   // traversee.js applique la langue au 1er pas
  return { ctx, p, erreurs }
}

try {
  console.log('quiz (anglais)')
  {
    const { ctx, p, erreurs } = await page('quiz.html', A_EN)
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'page en anglais')
    await p.click('.quiz-opt >> nth=0')
    ok(await p.textContent('#q-next') === 'Next', `bouton suivant : ${await p.textContent('#q-next')}`)
    const v = await p.getAttribute('#q-expl', 'data-verdict')
    ok(v === 'Correct' || v === 'No', `pastille : ${v}`)
    const n = await p.locator('#q-options .quiz-opt').count()
    ok(n === 4, `4 options par question (${n})`)
    // sélecteur de parcours + indicateur de catégorie traduits
    ok(await p.textContent('.quiz-choix[data-mode="tout"] .quiz-choix-nom') === 'The whole quiz', `parcours « tout » : ${await p.textContent('.quiz-choix[data-mode="tout"] .quiz-choix-nom')}`)
    ok(/^History of the Nuit de l’Info and the web · 1\/5$/.test(await p.textContent('#q-cat')), `catégorie anglaise : ${await p.textContent('#q-cat')}`)
    // la fenêtre « Contrôle britannique » est courte : on joue un parcours de 5 questions
    await p.click('.quiz-choix[data-mode="cyber"]')
    ok(await p.getAttribute('.quiz-choix[data-mode="cyber"]', 'aria-pressed') === 'true', 'parcours cybersécurité choisi')
    ok(/^Cybersecurity · 1\/5$/.test(await p.textContent('#q-cat')) && /01 \/ 05/.test(await p.textContent('#q-compteur')), `parcours 5 questions : ${await p.textContent('#q-cat')} ${await p.textContent('#q-compteur')}`)
    await p.click('.quiz-opt >> nth=0')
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
    ok(await p.textContent('.quiz-recap-titre') === 'By category' && /^Cybersecurity\d\/5$/.test(await p.textContent('.quiz-recap-ligne')), `récap par catégorie : ${await p.textContent('.quiz-recap-ligne')}`)
    ok(await p.textContent('#q-meilleur') === 'New record on this path.', `meilleur score : ${await p.textContent('#q-meilleur')}`)
    ok(/"cyber":\{"s":\d,"n":5\}/.test(await p.evaluate(() => localStorage.getItem('aube.quiz.meilleur'))), 'meilleur score gardé en localStorage')
    ok(await p.textContent('#q-restart') === 'Play again', 'bouton rejouer anglais')
    ok(/^With an account/.test(await p.textContent('#quiz-xp')), `texte XP anglais : ${await p.textContent('#quiz-xp')}`)
    // retour français à chaud (saut à 50 s via le moteur : on arrête la traversée)
    await p.click('.trav-quitter')
    await attendre(400)
    ok(await p.evaluate(() => document.documentElement.lang) === 'fr', 'retour en français')
    const t2 = await p.textContent('#quiz-done-title')
    ok(!/Flawless|Almost|Solid|Average|start/.test(t2) && t2.length > 0, `verdict relu en français : ${t2}`)
    ok(/^Avec un compte/.test(await p.textContent('#quiz-xp')), 'texte XP relu en français')
    ok(await p.textContent('.quiz-recap-titre') === 'Par catégorie' && /^Cybersécurité/.test(await p.textContent('.quiz-recap-ligne')), 'récap relu en français')
    ok(await p.textContent('#q-meilleur') === 'Nouveau record sur ce parcours.', 'meilleur score relu en français')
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
    const { ctx, p, erreurs } = await page('jeu.html', A_EN)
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

  // XP quiz : réponses serveur simulées (gain / session expirée / hors ligne), EN puis relu en FR
  async function finirQuiz(p) {
    await p.click('.quiz-choix[data-mode="cyber"]')   // 5 questions : tient dans le « Contrôle britannique »
    await p.click('.quiz-opt >> nth=0')
    for (let k = 0; k < 25; k++) {
      if (await p.isHidden('#quiz-root')) break
      const lib = await p.textContent('#q-next')
      await p.click('#q-next')
      if (lib === 'See the result' || lib === 'Voir le résultat') break
      await p.click('.quiz-opt >> nth=0')
    }
    await attendre(400)
  }
  const CAS_QUIZ = [
    ['gain', { status: 200, body: { connecte: true, joueur: { pseudo: 'testeur', xp: 120, niveau: { nom: 'Aube' } }, quiz: { gagne: 30 } } },
      /^\+30 XP · 120 XP in total, level Aube\. See my account$/, /^\+30 XP · 120 XP au total, niveau Aube\. Voir mon espace$/],
    ['session expirée', { status: 401, body: { error: 'non connecté' } },
      /^Session expired: sign in again/, /^Session expirée\s:\sreconnectez-vous/],
    ['hors ligne', null, /^Offline: these points are not counted\.$/, /^Hors ligne\s:\sces points ne sont pas comptés\.$/]
  ]
  for (const [nom, rep, en, fr] of CAS_QUIZ) {
    console.log(`quiz XP (${nom})`)
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' })
    const p = await ctx.newPage()
    const erreurs = []
    p.on('pageerror', (e) => erreurs.push(e.message))
    await ctx.addInitScript((a) => {
      localStorage.setItem('aube.joueur', 'testeur')
      localStorage.setItem('aube.traversee', JSON.stringify({ debut: Date.now() - a * 1000 }))
    }, A_EN)
    await p.route('**/api/joueur.php*', (r) => {
      if (r.request().method() !== 'POST') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ connecte: true, joueur: { pseudo: 'testeur', xp: 90, niveau: { nom: 'Aube' } } }) })
      if (!rep) return r.abort('internetdisconnected')
      return r.fulfill({ status: rep.status, contentType: 'application/json', body: JSON.stringify(rep.body) })
    })
    await p.goto(BASE + 'quiz.html?nosw=1', { waitUntil: 'load' })
    await p.clock.setFixedTime(Date.now())   // contrôle britannique figé (cf. page())
    await attendre(500)
    await finirQuiz(p)
    const xe = (await p.textContent('#quiz-xp')).trim()
    ok(en.test(xe), `XP anglais : ${xe}`)
    await p.click('.trav-quitter')
    await attendre(400)
    const xf = (await p.textContent('#quiz-xp')).trim()
    ok(fr.test(xf), `XP relu en français : ${xf}`)
    ok(erreurs.length === 0, `aucune erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }

  // jeu : inscription du score (envoyerFin) + XP, réponse serveur simulée, EN puis relu en FR
  const CAS_JEU = [
    ['meilleur + XP', { ok: true, time: 754000, meilleur: true, rang: 2, xp: { gagne: 50, niveau: 'Aube' }, scores: [] },
      /^Official score: 12:34 · rank 2\. \+50 XP on your account \(level Aube\)\.$/, /^Score officiel\s:\s12:34 · rang 2\. \+50 XP sur votre espace \(niveau Aube\)\.$/],
    ['meilleur reste + XP déjà', { ok: true, time: 754000, meilleur: false, xp: { gagne: 0 }, scores: [] },
      /^Your best time under this name stays on the board \(12:34 does not beat it\)\. Game counted on your account/, /^Votre meilleur temps sous ce pseudo reste au tableau \(12:34 ne le bat pas\)\. Partie comptée sur votre espace/]
  ]
  for (const [nom, rep, en, fr] of CAS_JEU) {
    console.log(`jeu score (${nom})`)
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' })
    const p = await ctx.newPage()
    const erreurs = []
    p.on('pageerror', (e) => erreurs.push(e.message))
    await ctx.addInitScript((a) => {
      localStorage.setItem('aube.traversee', JSON.stringify({ debut: Date.now() - a * 1000 }))
      if (!sessionStorage.getItem('init')) {
        sessionStorage.setItem('init', '1')
        const t = Date.now() - 754000
        localStorage.setItem('aube_jeu_v2', JSON.stringify({ started: t, frozen: Date.now(), solved: ['crypto', 'websec', 'forensic', 'network', 'reverse', 'stegano'], hintsUsed: {}, board: [] }))
      }
    }, A_EN)
    await p.route('**/api/verrou.php*', (r) => {
      if (r.request().method() !== 'POST') return r.abort('internetdisconnected')   // pas de session serveur : état local
      return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(rep) })
    })
    await p.route('**/api/score.php', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }))
    await p.goto(BASE + 'jeu.html?nosw=1', { waitUntil: 'load' })
    await p.clock.setFixedTime(Date.now())   // contrôle britannique figé (cf. page())
    await attendre(800)
    ok(await p.isVisible('#g-win'), 'écran de victoire affiché')
    await p.fill('#g-pseudo', 'testeur')
    await p.click('#g-save')
    await attendre(500)
    const msg = () => p.evaluate(() => (document.getElementById('g-board').previousElementSibling?.textContent || '').trim())
    const me = await msg()
    ok(en.test(me), `message anglais : ${me}`)
    await p.click('.trav-quitter')
    await attendre(400)
    const mf = await msg()
    ok(fr.test(mf), `message relu en français : ${mf}`)
    ok(erreurs.length === 0, `aucune erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }

  console.log('bascule FR | EN : toutes les pages')
  {
    const PAGES = ['index', 'jeu', 'quiz', 'boutique', 'a-propos', 'asso', 'mentions-legales', 'jury', 'traversee', 'connexion', 'espace', 'cyber']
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
      ok(avant === 'fr' && r.lang === 'en' && r.nav === 'Curators' && r.en === 'true' && r.fr === 'false' && r.groupe === 'Site language' && r.cle === 'en',
        `${nom} : FR → EN (${r.titre})`)
      await p.reload({ waitUntil: 'load' })
      await attendre(300)
      ok(await p.evaluate(() => document.documentElement.lang) === 'en', `${nom} : EN gardé au rechargement`)
      await p.click('[data-langue-choix="fr"]')
      await attendre(150)
      const f = await p.evaluate(() => [document.documentElement.lang, document.querySelector('[data-t="site.nav.3.libelle"]')?.textContent, localStorage.getItem('aube.langue')])
      ok(f[0] === 'fr' && f[1] === 'Conservateurs' && f[2] === null, `${nom} : EN → FR (${f.join(' · ')})`)
    }
    // accueil : sections construites en JS traduites aussi
    await p.goto(BASE + 'index.html?nosw=1', { waitUntil: 'load' })
    await p.click('[data-langue-choix="en"]')
    await attendre(300)
    ok(/^We are back from 2046/.test(await p.textContent('.galerie-titre')), 'accueil : titre de la galerie en anglais')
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
    const { ctx, p, erreurs } = await page('quiz.html', A_EN, 'en')
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'anglais pendant le contrôle')
    await p.click('.trav-quitter')
    await attendre(400)
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'reste en anglais après la traversée (choix EN)')
    ok(await p.textContent('[data-t="site.nav.3.libelle"]') === 'Curators', 'nav toujours en anglais')
    ok(erreurs.length === 0, 'aucune erreur JS')
    await ctx.close()
  }
  {
    // choix FR, saut au contrôle puis à l'étape « retour » (50 s) : FR
    const { ctx, p, erreurs } = await page('jeu.html', A_AVANT_FR)
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'choix FR : anglais imposé 4 s avant le retour')
    ok(await p.getAttribute('[data-langue-choix="fr"]', 'aria-pressed') === 'true', 'la bascule montre toujours le choix FR')
    await attendre(4500)
    ok(await p.evaluate(() => document.documentElement.lang) === 'fr', 'au retour côté français : français choisi')
    ok(erreurs.length === 0, 'aucune erreur JS')
    await ctx.close()
  }
  {
    // choix EN, étape « retour » : reste EN ; changer d'avis pendant le contrôle → appliqué après
    const { ctx, p, erreurs } = await page('jeu.html', A_AVANT_FR, 'en')
    await p.click('[data-langue-choix="fr"]')
    await attendre(200)
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'pendant le contrôle, l’anglais reste imposé')
    await attendre(4500)
    ok(await p.evaluate(() => document.documentElement.lang) === 'fr', 'après le contrôle : le nouveau choix (FR) s’applique')
    ok(erreurs.length === 0, 'aucune erreur JS')
    await ctx.close()
  }

  // ---------- contenus SERVIS en anglais (surcouche « en » des data/*.json + API ?lang=en) ----------
  console.log('contenus servis : surcouche « en » (données simulées)')
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' })
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); localStorage.setItem('aube.langue', 'en') } })
    const p = await ctx.newPage()
    const erreurs = []
    p.on('pageerror', (e) => erreurs.push(e.message))
    await p.route('**/data/quiz.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ questions: [
      { q: 'Quelle est la réponse simulée ?', opts: ['Première réponse', 'Deuxième réponse'], a: 0, expl: 'Explication française.', en: { q: 'What is the simulated answer?', opts: ['First answer', 'Second answer'], expl: 'English explanation.' } }] }) }))
    await p.goto(BASE + 'quiz.html?nosw=1', { waitUntil: 'networkidle' })
    await attendre(300)
    ok(await p.textContent('#q-question') === 'What is the simulated answer?', `question servie en anglais : ${await p.textContent('#q-question')}`)
    ok((await p.locator('.quiz-texte').allTextContents()).join('|') === 'First answer|Second answer', 'options servies en anglais')
    await p.click('.quiz-opt >> nth=0')
    ok(await p.textContent('#q-expl') === 'English explanation.', 'explication servie en anglais')
    await p.click('[data-langue-choix="fr"]'); await attendre(200)
    const nb = (x) => String(x).replace(/[\u202F\u00A0]/g, ' ')
    ok(nb(await p.textContent('#q-question')) === 'Quelle est la réponse simulée ?' && await p.textContent('#q-expl') === 'Explication française.' && await p.locator('.quiz-opt.ok').count() === 1, 'bascule FR : question + explication relues en français, partie conservée')
    await p.click('[data-langue-choix="en"]'); await attendre(200)
    // fiche produit : avis + accroche servis en anglais
    await p.route('**/data/produits.json', async (r) => {
      const d = JSON.parse(readFileSync(ICI + '.banc/ndi2026/data/produits.json', 'utf8'))
      d[0].catchline = 'Accroche française simulée.'; d[0].en = { ...(d[0].en || {}), catchline: 'Simulated English catchline.' }
      d[0].note = 4.5; d[0].avis = 12345
      r.fulfill({ contentType: 'application/json', body: JSON.stringify(d) })
    })
    await p.goto(BASE + 'boutique.html?nosw=1', { waitUntil: 'networkidle' })
    await attendre(400)
    ok(await p.textContent('.prod-accroche') === 'Simulated English catchline.', `accroche produit servie en anglais : ${await p.textContent('.prod-accroche')}`)
    const avis = (await p.textContent('.prod-avis')).replace(/\s+/g, ' ')
    ok(/^4\.5\/5 · 12,345 reviews from happy athletes$/.test(avis), `avis en anglais : ${avis}`)
    // erreur serveur (API simulée) : le front demande ?lang=en et affiche le message reçu
    let urlApi = ''
    await p.route('**/api/joueur.php*', (r) => {
      if (r.request().method() !== 'POST') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, connecte: false, niveaux: [] }) })
      urlApi = r.request().url()
      return r.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ ok: false, error: new URL(urlApi).searchParams.get('lang') === 'en' ? 'Wrong name or password.' : 'Pseudo ou mot de passe incorrect.' }) })
    })
    await p.goto(BASE + 'connexion.html?nosw=1', { waitUntil: 'networkidle' })
    await p.fill('#cx-pseudo', 'testeur'); await p.fill('#cx-mdp', 'pas-le-bon-mot'); await p.click('#cx-envoyer'); await attendre(400)
    ok(/[?&]lang=en\b/.test(urlApi), `appel API avec ?lang=en (${urlApi.replace(BASE, '')})`)
    ok(await p.textContent('#cx-retour') === 'Wrong name or password.', `erreur serveur en anglais : ${await p.textContent('#cx-retour')}`)
    ok(erreurs.length === 0, `aucune erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }

  // ---------- VERROU produits EN (remarque 03/12 18h40) ----------
  // Cas prod : data/produits.json servi SANS bloc « en » (déployé avant l'i18n).
  // Le front greffe la traduction embarquée → fiche chaussette ET vélo en anglais,
  // re-bascule FR → français. Un champ FR modifié par l'admin n'est pas remplacé.
  console.log('fiches produits en anglais (données servies sans bloc « en »)')
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' })
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', '1'); localStorage.setItem('aube.langue', 'en') } })
    await ctx.route('**/data/produits.json', (r) => {
      const d = JSON.parse(readFileSync(ICI + '.banc/ndi2026/data/produits.json', 'utf8'))
      for (const x of d) delete x.en
      d[1].maintenance = 'Entretien modifié par l’admin.'   // FR retouché : pas de traduction périmée
      r.fulfill({ contentType: 'application/json', body: JSON.stringify(d) })
    })
    const p = await ctx.newPage()
    const erreurs = []
    p.on('pageerror', (e) => erreurs.push(e.message))
    await p.goto(BASE + 'boutique.html?nosw=1', { waitUntil: 'networkidle' })
    await attendre(500)
    const fiche = async () => (await p.textContent('#produit-root') || '').replace(/\s+/g, ' ')
    const FR = /Vendues? en lot|Chaussettes de sport|Vélo gravel|Cette chaussette/
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'boutique en anglais')
    let txt = await fiche()
    ok(/High sports socks RS 100/i.test(await p.textContent('.prod-titre')), `chaussettes : titre EN (${await p.textContent('.prod-titre')})`)
    ok(/^This mostly cotton Artengo tennis sock/.test(await p.textContent('.prod-accroche')), 'chaussettes : accroche/description EN')
    ok(!FR.test(txt), `chaussettes : aucune trace FR (${(txt.match(FR) || [''])[0]})`)
    await p.click('#sw-velo'); await attendre(500)
    txt = await fiche()
    ok(/^Gravel bike SRAM Apex/.test(await p.textContent('.prod-titre')), `vélo : titre EN (${await p.textContent('.prod-titre')})`)
    ok(/^Looking for freedom and nature/.test(await p.textContent('.prod-accroche')), 'vélo : accroche EN')
    ok(!FR.test(txt), `vélo : aucune trace FR (${(txt.match(FR) || [''])[0]})`)
    ok(/Entretien modifié par l’admin/.test(txt), 'vélo : champ FR retouché par l’admin affiché tel quel (pas de traduction périmée)')
    await p.click('[data-langue-choix="fr"]'); await attendre(400)
    ok(/^Vélo gravel SRAM Apex/.test(await p.textContent('.prod-titre')), `re-bascule FR : vélo en français (${await p.textContent('.prod-titre')})`)
    await p.click('#sw-chaussettes'); await attendre(500)
    ok(/^Chaussettes de sport hautes RS/.test(await p.textContent('.prod-titre')) && /Vendues? en lot/.test(await fiche()), 're-bascule FR : chaussettes en français (« Vendues en lot » revenu)')
    await p.click('[data-langue-choix="en"]'); await attendre(400)
    ok(/High sports socks/.test(await p.textContent('.prod-titre')) && !FR.test(await fiche()), 'bascule EN à chaud : chaussettes de nouveau en anglais')
    ok(erreurs.length === 0, `aucune erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }

  console.log('API réelle (banc) : ?lang=en traduit, FR par défaut (curl, cli)')
  {
    const ctx = await browser.newContext()
    const r = ctx.request
    const post = (q, body) => r.post(BASE + 'api/verrou.php' + q, { data: body, headers: { 'Content-Type': 'application/json', Origin: BASE.replace(/\/ndi2026\/$/, '') } })
    await post('', { action: 'start' })
    const en = await (await post('?lang=en', { action: 'indice', id: 'crypto', n: 1 })).json()
    ok(en.ok && /^Julius Caesar/.test(en.texte), `indice en anglais : ${en.texte}`)
    const fr = await (await r.get(BASE + 'api/verrou.php')).json()
    ok(/^Jules César/.test(fr.textes?.crypto?.hints?.[0] || ''), 'même indice relu SANS ?lang : français (défaut)')
    const ko = await (await post('?lang=en', { action: 'indice', id: 'crypto', n: 9 })).json()
    ok(ko.error === 'Invalid hint number', `erreur traduite : ${ko.error}`)
    const kofr = await (await post('', { action: 'indice', id: 'crypto', n: 9 })).json()
    ok(kofr.error === 'Numéro d\'indice invalide', `erreur FR par défaut : ${kofr.error}`)
    const etat = await (await r.get(BASE + 'api/joueur.php?lang=en')).json()
    ok(etat.niveaux.map((n) => n.nom).join(',') === 'Night,Watch,Glimmer,Daybreak,Dawn,Sunrise', `niveaux en anglais : ${etat.niveaux.map((n) => n.nom)}`)
    const etatFr = await (await r.get(BASE + 'api/joueur.php')).json()
    ok(etatFr.niveaux[0].nom === 'Nuit', 'niveaux FR par défaut')
    const pub = JSON.parse(readFileSync(ICI + '.banc/ndi2026/data/enigmes.json', 'utf8'))
    ok(!JSON.stringify(pub).match(/"(answer|hints|expl)"/), 'enigmes.json public : toujours ni réponse, ni indice, ni explication (surcouche « en » comprise)')
    await ctx.close()
  }

  // ---------- GARDE PERMANENT : balayage des 10 pages en anglais ----------
  console.log('balayage EN : 10 pages, états interactifs, 0 texte français attendu')
  {
    const reponses = JSON.parse(readFileSync(ICI + '.banc/ndi2026/data/.reponses.json', 'utf8'))
    const ordre = JSON.parse(readFileSync(ICI + '.banc/ndi2026/data/enigmes.json', 'utf8')).map((e) => e.id)
    const { trous, erreurs } = await balayer(browser, BASE, { reponses, ordre })
    for (const t of trous.slice(0, 40)) console.log(`     FR en mode EN · ${t.page} · ${t.etat} · ${t.ou} « ${t.texte} »`)
    ok(trous.length === 0, `0 texte français détecté en mode EN (${trous.length} relevé(s))`)
    ok(erreurs.length === 0, `balayage : aucune erreur JS (${erreurs.join(' | ')})`)
  }
} finally {
  await browser.close()
  php.kill()
}
console.log(echecs ? `${echecs} échec(s)` : 'tout est vert')
process.exit(echecs ? 1 : 0)
