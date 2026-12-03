// Cyber Escape (cyber.html) — test SANS serveur : Playwright sert dist/ en
// interceptant les requêtes d'une origine fictive (aucun port ouvert, ne gêne
// pas les bancs 8094/8097). L'API PHP absente répond 404 : la page doit s'en passer.
// Usage : npm run build && node test-cyber.mjs
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const DIST = new URL('./dist/', import.meta.url).pathname
const BASE = 'http://aube.test/ndi2026/'
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }
let echecs = 0
const ok = (c, msg) => { console.log((c ? '  OK ' : '  KO ') + msg); if (!c) echecs++ }

const browser = await chromium.launch()
async function ouvrir({ vp = { width: 1280, height: 900 }, langue, mouvement } = {}) {
  const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block', reducedMotion: mouvement || 'no-preference' })
  await ctx.route('**/*', async (route) => {
    const u = new URL(route.request().url())
    if (u.host !== 'aube.test' || !u.pathname.startsWith('/ndi2026/')) return route.abort()
    const rel = normalize(decodeURIComponent(u.pathname.slice('/ndi2026/'.length)) || 'index.html')
    if (rel.startsWith('..')) return route.fulfill({ status: 403 })
    try {
      const body = await readFile(join(DIST, rel))
      route.fulfill({ status: 200, body, contentType: TYPES[extname(rel)] || 'application/octet-stream' })
    } catch { route.fulfill({ status: 404, body: '' }) }
  })
  if (langue) await ctx.addInitScript((l) => localStorage.setItem('aube.langue', l), langue)
  const p = await ctx.newPage()
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  await p.goto(BASE + 'cyber.html', { waitUntil: 'load' })
  await p.waitForTimeout(300)
  return { ctx, p, erreurs }
}

// 0. couverture EN : chaque feuille texte de pages.cyber existe en anglais
{
  const { CONFIG } = await import('./src/config.js')
  const feuilles = (o, pref = '') => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' ? feuilles(v, `${pref}${k}.`) : [`${pref}${k}`])
  const lire = (o, c) => c.split('.').reduce((x, k) => (x == null ? x : x[k]), o)
  const fr = feuilles(CONFIG.pages.cyber)
  const manquants = fr.filter((c) => typeof lire(CONFIG.i18n.en.pages.cyber, c) !== 'string')
  console.log('0. couverture EN de pages.cyber')
  ok(manquants.length === 0, `${fr.length} clés FR, ${fr.length - manquants.length} en anglais ${manquants.length ? '— manquent : ' + manquants.join(', ') : ''}`)
  const nav = CONFIG.site.nav.length === CONFIG.i18n.en.site.nav.length && CONFIG.nuit.navigation.length === CONFIG.i18n.en.nuit.navigation.length
  ok(nav && CONFIG.i18n.en.site.nav[3].libelle === 'The team', 'nav FR/EN alignées (index 3 = The team inchangé)')
}

try {
  console.log('1. FR : parcours complet (échecs, indices, solution, réussites)')
  {
    const { ctx, p, erreurs } = await ouvrir()
    ok(await p.title() === 'Cyber Escape · AUBE', 'titre d’onglet')
    ok(await p.locator('.barre-nav a[aria-current="page"]').getAttribute('href') === './cyber.html', 'onglet « Cyber Escape » courant dans la nav')
    ok(await p.getAttribute('#cy-e2', 'data-etat') === 'verrouillee' && await p.getAttribute('#cy-e3', 'data-etat') === 'verrouillee', 'énigmes 02 et 03 verrouillées au départ')
    ok(await p.locator('.cy-mdp-opt >> nth=0').textContent() === 'Aube2026!', 'mot de passe rendu brut (pas d’espace fine)')
    // 01 : mauvaise réponse → motif précis, puis bonne
    await p.click('.cy-mdp-opt[data-opt="1"]')
    ok(/substitutions/.test(await p.textContent('.cy-mdp-opt[data-opt="1"] .cy-mdp-motif')), 'motif de l’échec sous l’option')
    ok(/Ce n.est pas ça/.test(await p.textContent('#cy-e1-retour')), 'retour échec')
    await p.click('#cy-e1-indice')
    ok(await p.locator('#cy-e1-indices li').count() === 1 && await p.textContent('#cy-e1-indice') === 'Autre indice', 'indice 1 + bouton « Autre indice »')
    await p.click('.cy-mdp-opt[data-opt="3"]')
    ok(await p.getAttribute('#cy-e1', 'data-etat') === 'resolue', '01 résolue')
    ok(!(await p.isHidden('#cy-e1-expl')) && /Pourquoi/.test(await p.getAttribute('#cy-e1-expl', 'data-verdict')), 'explication « Pourquoi » affichée')
    ok(await p.getAttribute('#cy-e2', 'data-etat') === 'ouverte', '02 ouverte')
    // 02 : barre d'état au survol, presque, leurre, bonne réponse
    await p.hover('#cy-mail-btn')
    ok(/confirmation-don\.co/.test(await p.textContent('#cy-mail-url')), 'barre d’état : vraie adresse au survol')
    await p.fill('#cy-e2-champ', 'https://aube-asso.fr.confirmation-don.co/connexion')
    await p.click('#cy-e2-valider')
    ok(/Presque/.test(await p.textContent('#cy-e2-retour')), 'adresse complète → « Presque »')
    await p.fill('#cy-e2-champ', 'aube-asso.fr')
    await p.click('#cy-e2-valider')
    ok(/ce que le bouton affiche/.test(await p.textContent('#cy-e2-retour')), 'leurre → retour ciblé')
    await p.fill('#cy-e2-champ', ' WWW.Confirmation-Don.co/ ')
    await p.press('#cy-e2-champ', 'Enter')
    ok(await p.getAttribute('#cy-e2', 'data-etat') === 'resolue', '02 résolue (casse, www, / tolérés)')
    // 03 : clavier, hors touches, bonnes touches, longueur, solution
    for (const k of ['1', '2', '3', '4']) await p.click(`.cy-touche[data-touche="${k}"]`)
    ok(await p.textContent('#cy-ecran') === '1234' && await p.inputValue('#cy-e3-champ') === '1234', 'clavier → écran et champ')
    await p.click('.cy-touche[data-touche="ok"]')
    ok(/pas usées/.test(await p.textContent('#cy-e3-retour')), 'touches non usées → retour ciblé')
    await p.fill('#cy-e3-champ', '6200')
    await p.click('#cy-e3-valider')
    ok(/bonnes touches/.test(await p.textContent('#cy-e3-retour')), 'bonnes touches, mauvais code')
    await p.fill('#cy-e3-champ', '20')
    await p.click('#cy-e3-valider')
    ok(/quatre chiffres/.test(await p.textContent('#cy-e3-retour')), 'longueur')
    ok(/touche usée/.test(await p.getAttribute('.cy-touche[data-touche="6"]', 'aria-label')), 'touche usée annoncée (aria-label)')
    await p.click('#cy-e3-indice'); await p.click('#cy-e3-indice')
    ok(await p.textContent('#cy-e3-indice') === 'Voir la solution', 'après 2 indices : « Voir la solution »')
    await p.click('#cy-e3-indice')
    ok(await p.getAttribute('#cy-e3', 'data-etat') === 'revelee' && /2026/.test(await p.textContent('#cy-e3-indices')), '03 : solution vue (2026)')
    ok(!(await p.isHidden('#cy-fin')), 'écran de fin')
    ok((await p.textContent('#cy-bilan')).replace(/\s/g, ' ') === 'Indices utilisés : 3. Solutions vues : 1.', `bilan : ${await p.textContent('#cy-bilan')}`)
    ok(await p.textContent('#cy-resolues') === '3' && await p.textContent('#cy-indices') === '3', 'compteurs d’en-tête')
    // état de session : survit au rechargement
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(300)
    ok(await p.getAttribute('#cy-e1', 'data-etat') === 'resolue' && await p.getAttribute('#cy-e3', 'data-etat') === 'revelee' && !(await p.isHidden('#cy-fin')), 'état gardé après rechargement (sessionStorage)')
    // recommencer
    p.once('dialog', (d) => d.accept())
    await p.click('#cy-reset')
    ok(await p.getAttribute('#cy-e2', 'data-etat') === 'verrouillee' && await p.isHidden('#cy-fin'), 'Recommencer remet à zéro')
    ok(erreurs.length === 0, `aucune erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }

  console.log('2. EN : toute la page et les textes posés par JS')
  {
    const { ctx, p, erreurs } = await ouvrir({ langue: 'en' })
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'page en anglais')
    ok(await p.title() === 'Cyber Escape · AUBE', 'titre d’onglet')
    ok(/10:10 pm/.test(await p.textContent('.tete-chapo')), 'chapo EN')
    ok(await p.textContent('#cy-reset') === 'Start over', 'bouton Recommencer EN')
    ok(await p.textContent('#cy-e1-statut') === 'To solve' && await p.textContent('#cy-e2-statut') === 'Locked', 'statuts EN')
    ok(await p.textContent('#cy-e1-indice') === 'Hint', 'bouton indice EN')
    await p.click('.cy-mdp-opt[data-opt="0"]')
    ok(/exactly what an attacker/.test(await p.textContent('.cy-mdp-opt[data-opt="0"] .cy-mdp-motif')), 'motif EN')
    ok(/Not quite/.test(await p.textContent('#cy-e1-retour')), 'retour EN')
    await p.click('#cy-e1-indice')
    ok(/^Hint 1/.test(await p.textContent('#cy-e1-indices li')), 'indice EN')
    await p.click('.cy-mdp-opt[data-opt="3"]')
    ok(/^Why/.test(await p.getAttribute('#cy-e1-expl', 'data-verdict')) && /Four unrelated words/.test(await p.textContent('#cy-e1-expl')), 'explication EN')
    ok(await p.getAttribute('#cy-e2-champ', 'placeholder') === 'example.com', 'placeholder EN')
    ok(await p.textContent('#cy-mail-btn') === 'Confirm on aube-asso.fr' && /Hover or tap/.test(await p.textContent('#cy-mail-barre-lib')), 'mail EN')
    await p.click('#cy-mail-btn')
    ok(await p.textContent('#cy-mail-barre-lib') === 'This link goes to', 'barre d’état épinglée au toucher (EN)')
    await p.fill('#cy-e2-champ', 'confirmation-don.co'); await p.click('#cy-e2-valider')
    await p.fill('#cy-e3-champ', '2026'); await p.click('#cy-e3-valider')
    ok(await p.textContent('#cy-fin-titre') === 'Office secured.' && await p.textContent('#cy-bilan') === 'Hints used: 1. Solutions seen: 0.', 'fin EN')
    // bascule FR à chaud : tout est relu
    await p.click('[data-langue-choix="fr"]'); await p.waitForTimeout(150)
    ok(await p.textContent('#cy-fin-titre') === 'Local sécurisé.' && /^Indices utilisés/.test(await p.textContent('#cy-bilan')) && /^Pourquoi/.test(await p.getAttribute('#cy-e1-expl', 'data-verdict')), 'bascule FR à chaud : textes JS relus')
    ok(erreurs.length === 0, `aucune erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }

  console.log('3. mobile 375 px + mouvement réduit')
  {
    const { ctx, p, erreurs } = await ouvrir({ vp: { width: 375, height: 760 }, mouvement: 'reduce' })
    const m = await p.evaluate(() => ({
      deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      champs: [...document.querySelectorAll('.cy-champ')].every((c) => parseFloat(getComputedStyle(c).fontSize) >= 16),
      onglets: [...document.querySelectorAll('.barre-nav a')].every((a) => { const r = a.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 }),
      nOnglets: document.querySelectorAll('.barre-nav a').length
    }))
    ok(!m.deborde, '0 débordement horizontal')
    ok(m.champs, 'champs ≥ 16 px (L11)')
    ok(m.onglets && m.nOnglets === 6, `${m.nOnglets} onglets ≥ 44 px`)
    await p.click('.cy-mdp-opt[data-opt="3"]')
    const anim = await p.evaluate(() => getComputedStyle(document.getElementById('cy-e1-expl')).animationName)
    ok(anim === 'none', `mouvement réduit : pas d’animation d’entrée (${anim})`)
    await p.fill('#cy-e2-champ', 'confirmation-don.co'); await p.click('#cy-e2-valider')
    const touches = await p.evaluate(() => [...document.querySelectorAll('.cy-touche')].every((b) => b.getBoundingClientRect().height >= 44))
    ok(touches, 'touches du clavier ≥ 44 px')
    await p.screenshot({ path: '/tmp/cyber-lane/mobile.png', fullPage: true })
    ok(erreurs.length === 0, `aucune erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }

  console.log('4. accueil : lien Cyber Escape dans la nav du bas de la vitrine')
  {
    const { ctx, p } = await ouvrir()
    await p.goto(BASE + 'index.html', { waitUntil: 'load' }); await p.waitForTimeout(500)
    ok(await p.locator('.barre-nav a[href="./cyber.html"]').count() === 1, 'barre du haut')
    ok(await p.locator('.nuit-nav a[href="./cyber.html"]').count() === 1, 'nav de la scène nocturne')
    await ctx.close()
  }
  {
    const { ctx, p } = await ouvrir()
    await p.screenshot({ path: '/tmp/cyber-lane/desktop.png', fullPage: true })
    await ctx.close()
  }
} finally {
  await browser.close()
}
console.log(echecs ? `\n${echecs} échec(s)` : '\nTout est vert.')
process.exit(echecs ? 1 : 0)
