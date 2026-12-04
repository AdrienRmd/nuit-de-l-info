// Cyber Escape (cyber.html) — test SANS serveur : Playwright sert dist/ en
// interceptant les requêtes d'une origine fictive (aucun port ouvert, ne gêne
// pas les bancs 8094/8097). L'API PHP absente répond 404 : la page doit s'en passer.
// Usage : npm run build && node test-cyber.mjs
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { mkdirSync } from 'node:fs'

const DIST = new URL('./dist/', import.meta.url).pathname
const BASE = 'http://aube.test/ndi2026/'
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }
let echecs = 0
const ok = (c, msg) => { console.log((c ? '  OK ' : '  KO ') + msg); if (!c) echecs++ }

mkdirSync('/tmp/cyber-lane', { recursive: true })
const browser = await chromium.launch()
async function ouvrir({ vp = { width: 1280, height: 900 }, langue, mouvement, page = 'cyber.html', tactile = false, js = true } = {}) {
  const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block', reducedMotion: mouvement || 'no-preference', hasTouch: tactile, isMobile: tactile, javaScriptEnabled: js })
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
  if (langue && js) await ctx.addInitScript((l) => localStorage.setItem('aube.langue', l), langue)
  const p = await ctx.newPage()
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  await p.goto(BASE + page, { waitUntil: 'load' })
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
  ok(nav && CONFIG.i18n.en.site.nav[3].libelle === 'Curators', 'nav FR/EN alignées (index 3 = Curators)')
}

const RECORD = 'aube.cyber.record'
// textes typographiés (espaces fines/insécables, apostrophe ’) → forme simple pour comparer
const norm = (x) => String(x || '').replace(/[\u00a0\u202f\s]+/g, ' ').replace(/’/g, "'").trim()
try {
  console.log('1. FR : parcours complet des six salles (échecs, indices, solution, réussites, score)')
  {
    const { ctx, p, erreurs } = await ouvrir()
    const { CONFIG } = await import('./src/config.js')
    ok(await p.title() === CONFIG.pages.cyber.titreOnglet, 'titre d’onglet')
    ok(await p.locator('.barre-nav a[aria-current="page"]').getAttribute('href') === './cyber.html', 'onglet « Salle forte » courant dans la nav')
    ok(await p.locator('.cy-enigme').count() === 6 && await p.locator('.cy-plan-salle').count() === 6, '6 salles + plan à 6 entrées')
    ok(/ECLIPSE/.test(await p.textContent('#cy-rancon')), 'note de rançon ECLIPSE (fil rouge)')
    const verr = await p.$$eval('.cy-enigme', (l) => l.map((e) => e.dataset.etat))
    ok(verr.join() === 'ouverte,verrouillee,verrouillee,verrouillee,verrouillee,verrouillee', `seule la salle 1 est ouverte (${verr})`)
    ok(await p.textContent('#cy-chrono') === '0:00', 'chrono à l’arrêt avant la première action')
    ok(await p.locator('.cy-mdp-opt >> nth=0').textContent() === 'Aube2026!', 'mot de passe rendu brut (pas d’espace fine)')
    // 01 : mauvaise réponse → motif précis + erreur comptée, indice, puis bonne
    await p.click('#cy-e1-options .cy-mdp-opt[data-opt="1"]')
    ok(/substitutions/.test(await p.textContent('#cy-e1-options .cy-mdp-opt[data-opt="1"] .cy-mdp-motif')), 'motif de l’échec sous l’option')
    ok(/Ce n.est pas ça/.test(await p.textContent('#cy-e1-retour')), 'retour échec')
    await p.waitForTimeout(1100)
    ok(await p.textContent('#cy-chrono') !== '0:00', `chrono lancé à la première action (${await p.textContent('#cy-chrono')})`)
    await p.click('#cy-e1-indice')
    ok(await p.locator('#cy-e1-indices li').count() === 1 && await p.textContent('#cy-e1-indice') === 'Autre indice', 'indice 1 + bouton « Autre indice »')
    await p.click('#cy-e1-options .cy-mdp-opt[data-opt="3"]')
    ok(await p.getAttribute('#cy-e1', 'data-etat') === 'resolue', '01 reprise')
    ok(await p.textContent('#cy-e1-etoiles') === '★★☆' && /2 étoiles/.test(await p.getAttribute('#cy-e1-etoiles', 'aria-label')), 'étoiles 01 : 2/3 (un indice)')
    ok(!(await p.isHidden('#cy-e1-expl')) && /Pourquoi/.test(await p.getAttribute('#cy-e1-expl', 'data-verdict')), 'explication « Pourquoi » affichée')
    ok(await p.textContent('#cy-e1-suite') === 'Salle suivante' && await p.getAttribute('#cy-plan-e2', 'data-etat') === 'ouverte', 'bouton « Salle suivante » + plan à jour')
    await p.click('#cy-e1-suite')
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
    ok(await p.getAttribute('#cy-e2', 'data-etat') === 'resolue', '02 reprise (casse, www, / tolérés)')
    // 03 : Wi-Fi — jumeau maléfique, puis le réseau protégé
    ok(await p.locator('#cy-e3-options .cy-reseau').count() === 4, '4 réseaux Wi-Fi listés')
    ok(/Protégé/.test(await p.textContent('#cy-e3-options .cy-reseau[data-opt="2"]')) && /signal 2 sur 4/.test(await p.textContent('#cy-e3-options .cy-reseau[data-opt="2"]')), 'méta réseau : sécurité + signal (lecteur d’écran)')
    await p.click('#cy-e3-options .cy-reseau[data-opt="0"]')
    ok(/jumeau maléfique/.test(await p.textContent('#cy-e3-options .cy-reseau[data-opt="0"] .cy-mdp-motif')), 'jumeau maléfique expliqué')
    await p.click('#cy-e3-options .cy-reseau[data-opt="2"]')
    ok(await p.getAttribute('#cy-e3', 'data-etat') === 'resolue' && await p.textContent('#cy-e3-etoiles') === '★★★', '03 reprise, 3 étoiles')
    // 04 : ingénierie sociale — numéro de la carte (leurre), 17 (presque), +33 du registre
    await p.fill('#cy-e4-champ', '06 12 48 77 30'); await p.click('#cy-e4-valider')
    ok(/SA carte/.test(await p.textContent('#cy-e4-retour')), 'numéro de la carte → leurre')
    await p.fill('#cy-e4-champ', '17'); await p.click('#cy-e4-valider')
    ok(/police/.test(await p.textContent('#cy-e4-retour')) && /presque/.test(await p.getAttribute('#cy-e4-retour', 'class')), '17 → « presque »')
    await p.fill('#cy-e4-champ', '+33 3 21 46 90 00'); await p.click('#cy-e4-valider')
    ok(await p.getAttribute('#cy-e4', 'data-etat') === 'resolue', '04 reprise (format +33 toléré)')
    // 05 : API — email (presque), puis "mdp_hash"
    await p.fill('#cy-e5-champ', 'email'); await p.click('#cy-e5-valider')
    ok(/Donnée personnelle/.test(await p.textContent('#cy-e5-retour')), 'email → presque')
    await p.fill('#cy-e5-champ', '"mdp_hash":'); await p.click('#cy-e5-valider')
    ok(await p.getAttribute('#cy-e5', 'data-etat') === 'resolue' && /OWASP/.test(await p.textContent('#cy-e5-expl')), '05 reprise + explication OWASP')
    // 06 : clavier, hors touches, bonnes touches, longueur, solution
    for (const k of ['1', '2', '3', '4']) await p.click(`.cy-touche[data-touche="${k}"]`)
    ok(await p.textContent('#cy-ecran') === '1234' && await p.inputValue('#cy-e6-champ') === '1234', 'clavier → écran et champ')
    await p.click('.cy-touche[data-touche="ok"]')
    ok(/pas usées/.test(await p.textContent('#cy-e6-retour')), 'touches non usées → retour ciblé')
    await p.fill('#cy-e6-champ', '6200'); await p.click('#cy-e6-valider')
    ok(/bonnes touches/.test(await p.textContent('#cy-e6-retour')), 'bonnes touches, mauvais code')
    await p.fill('#cy-e6-champ', '20'); await p.click('#cy-e6-valider')
    ok(/quatre chiffres/.test(await p.textContent('#cy-e6-retour')), 'longueur (non comptée en erreur)')
    ok(/touche usée/.test(await p.getAttribute('.cy-touche[data-touche="6"]', 'aria-label')), 'touche usée annoncée (aria-label)')
    await p.click('#cy-e6-indice'); await p.click('#cy-e6-indice')
    ok(await p.textContent('#cy-e6-indice') === 'Voir la solution', 'après 2 indices : « Voir la solution »')
    await p.click('#cy-e6-indice')
    ok(await p.getAttribute('#cy-e6', 'data-etat') === 'revelee' && /2026/.test(await p.textContent('#cy-e6-indices')), '06 : solution vue (2026)')
    // victoire : récap, score, record
    ok(!(await p.isHidden('#cy-fin')), 'écran de victoire')
    ok(await p.locator('#cy-recap-corps tr').count() === 6, 'récap : 6 lignes')
    const recap = await p.$$eval('#cy-recap-corps tr', (l) => l.map((tr) => [...tr.children].map((c) => c.textContent.trim()).slice(1).join('|')))
    // e1 : 1 ind, 1 err → 100-30-10=60 ; e2 : 2 err → 80 ; e3 : 1 err → 90 ; e4 : 2 err → 80 ; e5 : 1 err → 90 ; e6 : vue → 0
    ok(recap.join(' / ') === '★★☆|1|1|60 / ★★★|0|2|80 / ★★★|0|1|90 / ★★★|0|2|80 / ★★★|0|1|90 / ☆☆☆|2|2|0', `récap par salle : ${recap.join(' / ')}`)
    const score = Number(await p.textContent('#cy-score'))
    ok(score >= 400 + 280 && score <= 400 + 300, `score = 400 + bonus vitesse (${score})`)
    ok(await p.textContent('#cy-etoiles-total') === '14' && await p.textContent('#cy-etoiles') === '14', 'étoiles 14/18 (fin + en-tête)')
    ok(!(await p.isHidden('#cy-record-nouveau')) && /Nouveau record/.test(await p.textContent('#cy-record-nouveau')), 'nouveau record annoncé')
    const rec = await p.evaluate((c) => JSON.parse(localStorage.getItem(c)), RECORD)
    ok(rec && rec.score === score && rec.etoiles === 14, `record en localStorage (${JSON.stringify(rec)})`)
    ok((await p.textContent('#cy-bilan')).replace(/\s/g, ' ') === 'Indices utilisés : 3. Solutions vues : 1. Erreurs : 9.', `bilan : ${await p.textContent('#cy-bilan')}`)
    ok(await p.textContent('#cy-resolues') === '6' && await p.textContent('#cy-indices') === '3', 'compteurs d’en-tête')
    const t1 = await p.textContent('#cy-chrono'); await p.waitForTimeout(1200)
    ok(await p.textContent('#cy-chrono') === t1 && t1 === await p.textContent('#cy-temps'), `chrono figé à la fin (${t1})`)
    // état de session : survit au rechargement
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(300)
    ok(await p.getAttribute('#cy-e1', 'data-etat') === 'resolue' && await p.getAttribute('#cy-e6', 'data-etat') === 'revelee' && !(await p.isHidden('#cy-fin')) && await p.textContent('#cy-score') === String(score), 'état + score gardés après rechargement (sessionStorage)')
    // rejouer : partie remise à zéro, record gardé
    await p.click('#cy-rejouer')
    ok(await p.getAttribute('#cy-e2', 'data-etat') === 'verrouillee' && await p.isHidden('#cy-fin') && await p.textContent('#cy-chrono') === '0:00', 'Rejouer remet à zéro (chrono compris)')
    ok(await p.evaluate((c) => !!localStorage.getItem(c), RECORD), 'le record survit à « Rejouer »')
    // partie moins bonne : pas de nouveau record
    await p.click('#cy-e1-indice'); await p.click('#cy-e1-indice'); await p.click('#cy-e1-indice')
    for (const k of ['e2', 'e3', 'e4', 'e5', 'e6']) { for (let i = 0; i < 3; i++) await p.click(`#cy-${k}-indice`) }
    ok(!(await p.isHidden('#cy-fin')) && await p.textContent('#cy-score') !== String(score) && await p.isHidden('#cy-record-nouveau'), 'partie plus faible : record inchangé, pas d’annonce')
    ok(new RegExp(`^${score} points`).test(await p.textContent('#cy-record')), `meilleur score affiché : ${await p.textContent('#cy-record')}`)
    ok(erreurs.length === 0, `aucune erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }

  console.log('2. EN : toute la page et les textes posés par JS')
  {
    const { ctx, p, erreurs } = await ouvrir({ langue: 'en' })
    ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'page en anglais')
    ok(/10:10 pm/.test(await p.textContent('.tete-chapo')), 'chapo EN')
    ok(/Pay before dawn/.test(await p.textContent('#cy-rancon')) && await p.textContent('#cy-plan-e3 .cy-plan-nom') === 'Entrance hall', 'rançon + plan EN')
    ok(await p.textContent('#cy-reset') === 'Start over', 'bouton Recommencer EN')
    ok(await p.textContent('#cy-e1-statut') === 'To retake' && await p.textContent('#cy-e2-statut') === 'Locked', 'statuts EN')
    await p.click('#cy-e1-options .cy-mdp-opt[data-opt="0"]')
    ok(/exactly what an attacker/.test(await p.textContent('#cy-e1-options .cy-mdp-opt[data-opt="0"] .cy-mdp-motif')), 'motif EN')
    ok(/Not quite/.test(await p.textContent('#cy-e1-retour')), 'retour EN')
    await p.click('#cy-e1-indice')
    ok(/^Hint 1/.test(await p.textContent('#cy-e1-indices li')), 'indice EN')
    await p.click('#cy-e1-options .cy-mdp-opt[data-opt="3"]')
    ok(/^Why/.test(await p.getAttribute('#cy-e1-expl', 'data-verdict')) && /Four unrelated words/.test(await p.textContent('#cy-e1-expl')), 'explication EN')
    ok(await p.textContent('#cy-e1-suite') === 'Next room' && /2 stars out of 3/.test(await p.getAttribute('#cy-e1-etoiles', 'aria-label')), 'suite + étoiles EN')
    ok(await p.getAttribute('#cy-e2-champ', 'placeholder') === 'example.com', 'placeholder EN')
    ok(await p.textContent('#cy-mail-btn-lib') === 'Confirm on aube-asso.fr' && /Hover or tap/.test(await p.textContent('#cy-mail-barre-lib')), 'mail EN')
    await p.click('.cy-signal[data-signal="lien"]')
    ok(await p.textContent('#cy-mail-barre-lib') === 'This link goes to' && /only the real address/i.test(await p.textContent('#cy-signal-texte')), 'signal « lien » : barre d’état + texte (EN)')
    await p.click('.cy-signal[data-signal="lien"]')
    await p.fill('#cy-e2-champ', 'confirmation-don.co'); await p.click('#cy-e2-valider')
    ok(/Protected · WPA2/.test(await p.textContent('#cy-e3-options .cy-reseau[data-opt="2"]')), 'réseaux EN')
    await p.click('#cy-e3-options .cy-reseau[data-opt="1"]')
    ok(/anyone can create/.test(await p.textContent('#cy-e3-options .cy-reseau[data-opt="1"] .cy-mdp-motif')), 'motif Wi-Fi EN')
    await p.click('#cy-e3-options .cy-reseau[data-opt="2"]')
    await p.fill('#cy-e4-champ', '0612487730'); await p.click('#cy-e4-valider')
    ok(/HIS card/.test(await p.textContent('#cy-e4-retour')), 'leurre EN')
    await p.fill('#cy-e4-champ', '03 21 46 90 00'); await p.click('#cy-e4-valider')
    await p.fill('#cy-e5-champ', 'mdp_hash'); await p.click('#cy-e5-valider')
    await p.fill('#cy-e6-champ', '2026'); await p.click('#cy-e6-valider')
    ok(await p.textContent('#cy-fin-titre') === 'The doors open at dawn.' && /^Hints used: 1\. Solutions seen: 0\. Mistakes: 3\.$/.test(await p.textContent('#cy-bilan')), `fin EN (${await p.textContent('#cy-bilan')})`)
    ok(/points in/.test(await p.textContent('#cy-record')) && await p.textContent('#cy-record-nouveau') === 'New record on this device.', 'record EN')
    ok(await p.textContent('#cy-recap-corps tr:nth-child(3) .cy-recap-nom') === 'Entrance hall', 'récap EN')
    // bascule FR à chaud : tout est relu
    await p.click('[data-langue-choix="fr"]'); await p.waitForTimeout(150)
    ok(await p.textContent('#cy-fin-titre') === 'Les portes rouvrent à l’aube.' && /^Indices utilisés/.test(await p.textContent('#cy-bilan')) && /^Pourquoi/.test(await p.getAttribute('#cy-e1-expl', 'data-verdict')) && /Protégé/.test(await p.textContent('#cy-e3-options .cy-reseau[data-opt="2"]')), 'bascule FR à chaud : textes JS relus')
    ok(erreurs.length === 0, `aucune erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }

  console.log('3. mobile 375 px + mouvement réduit')
  {
    const { ctx, p, erreurs } = await ouvrir({ vp: { width: 375, height: 760 }, mouvement: 'reduce' })
    const mesure = () => p.evaluate(() => ({
      deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      champs: [...document.querySelectorAll('.cy-champ')].every((c) => parseFloat(getComputedStyle(c).fontSize) >= 16),
      onglets: [...document.querySelectorAll('.barre-nav a')].every((a) => { const r = a.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 }),
      plan: [...document.querySelectorAll('.cy-plan-salle')].every((a) => a.getBoundingClientRect().height >= 44),
      nOnglets: document.querySelectorAll('.barre-nav a').length
    }))
    let m = await mesure()
    ok(!m.deborde, '0 débordement horizontal (départ)')
    ok(m.champs, 'champs ≥ 16 px (L11)')
    ok(m.onglets && m.nOnglets === 7, `${m.nOnglets} onglets ≥ 44 px`)
    ok(m.plan, 'plan du musée : cibles ≥ 44 px')
    await p.click('#cy-e1-options .cy-mdp-opt[data-opt="3"]')
    const anim = await p.evaluate(() => getComputedStyle(document.getElementById('cy-e1-expl')).animationName)
    ok(anim === 'none', `mouvement réduit : pas d’animation d’entrée (${anim})`)
    await p.fill('#cy-e2-champ', 'confirmation-don.co'); await p.click('#cy-e2-valider')
    await p.click('#cy-e3-options .cy-reseau[data-opt="2"]')
    await p.fill('#cy-e4-champ', '0321469000'); await p.click('#cy-e4-valider')
    await p.fill('#cy-e5-champ', 'mdp_hash'); await p.click('#cy-e5-valider')
    const touches = await p.evaluate(() => [...document.querySelectorAll('.cy-touche')].every((b) => b.getBoundingClientRect().height >= 44))
    ok(touches, 'touches du clavier ≥ 44 px')
    await p.fill('#cy-e6-champ', '2026'); await p.click('#cy-e6-valider')
    m = await mesure()
    ok(!m.deborde && !(await p.isHidden('#cy-fin')), '0 débordement horizontal (toutes salles + victoire ouvertes)')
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
  console.log('5. salle 02 enrichie : signaux, en-têtes de l’expéditeur, lien vers la simulation')
  {
    const { ctx, p, erreurs } = await ouvrir()
    await p.click('#cy-e1-options .cy-mdp-opt[data-opt="3"]')   // ouvre la salle 02
    ok(norm(await p.textContent('.cy-mail-objet')) === 'URGENT : don de 500 € bloqué, action requise avant minuit' && /Trésorerie AUBE <tresorerie@aube-asso\.fr>/.test(await p.textContent('#cy-mail-de')), 'mail-exemple conforme (expéditeur, objet)')
    ok(/Confirmez vos identifiants et vos coordonnées bancaires avant minuit, sans quoi le don sera annulé\./.test(norm(await p.textContent('.cy-mail-corps p'))), 'corps conforme (phrase recomposée)')
    ok(await p.getAttribute('#cy-mail-btn', 'href') === './confirmation-don.html', 'CTA = vrai lien interne vers la simulation')
    await p.click('.cy-signal[data-signal="urgence"]')
    ok(await p.getAttribute('#cy-mail', 'data-signal') === 'urgence' && await p.getAttribute('.cy-signal[data-signal="urgence"]', 'aria-pressed') === 'true', 'signal « urgence » actif')
    const surligne = await p.$$eval('[data-signal-cible~="urgence"]', (els) => els.map((e) => getComputedStyle(e).backgroundColor))
    ok(surligne.length === 2 && surligne.every((c) => c !== 'rgba(0, 0, 0, 0)'), `objet + corps surlignés (${surligne.join(' / ')})`)
    ok(/compte à rebours/.test(await p.textContent('#cy-signal-texte')), 'explication du signal')
    await p.click('.cy-signal[data-signal="donnees"]')
    ok(await p.getAttribute('#cy-mail', 'data-signal') === 'donnees' && await p.getAttribute('.cy-signal[data-signal="urgence"]', 'aria-pressed') === 'false', 'un seul signal à la fois')
    await p.click('.cy-signal[data-signal="donnees"]')
    ok(await p.getAttribute('#cy-mail', 'data-signal') === null && await p.textContent('#cy-signal-texte') === '', 'second appui : signal éteint')
    await p.hover('#cy-mail-de')
    ok(await p.isVisible('#cy-mail-entetes') && /tresorerie@confirmation-don\.co/.test(await p.textContent('#cy-mail-entetes')), 'survol expéditeur → vraie adresse (Répondre à)')
    await p.screenshot({ path: '/tmp/cyber-lane/expediteur.png', clip: await p.locator('#cy-mail').boundingBox() })
    await p.mouse.move(5, 5)
    ok(await p.isHidden('#cy-mail-entetes'), 'quitter le survol referme')
    await p.click('#cy-mail-de')
    ok(await p.isVisible('#cy-mail-entetes') && await p.getAttribute('#cy-mail-de', 'aria-expanded') === 'true', 'appui → en-têtes ouverts (aria-expanded)')
    await p.keyboard.press('Escape')
    ok(await p.isHidden('#cy-mail-entetes'), 'Échap referme')
    await p.hover('#cy-mail-btn')
    ok(/confirmation-don\.co\/connexion/.test(await p.textContent('#cy-mail-url')), 'survol CTA → barre d’état')
    const erreursAvant = [...erreurs]
    await Promise.all([p.waitForURL(/confirmation-don\.html$/), p.click('#cy-mail-btn')])
    ok(true, 'clic souris → page simulation')
    ok(erreursAvant.length === 0, `aucune erreur JS (${erreursAvant.join(' | ')})`)
    await ctx.close()
  }
  {
    // tactile : 1er appui épingle l'adresse, 2e appui suit le lien
    const { ctx, p } = await ouvrir({ vp: { width: 390, height: 844 }, tactile: true })
    await p.tap('#cy-e1-options .cy-mdp-opt[data-opt="3"]')
    await p.locator('#cy-mail-btn').scrollIntoViewIfNeeded()
    await p.tap('#cy-mail-btn'); await p.waitForTimeout(250)
    ok(/cyber\.html/.test(p.url()) && await p.textContent('#cy-mail-barre-lib') === 'Le lien mène vers', 'tactile : 1er appui = adresse épinglée, on reste')
    await Promise.all([p.waitForURL(/confirmation-don\.html$/), p.tap('#cy-mail-btn')])
    ok(true, 'tactile : 2e appui = simulation')
    await ctx.close()
  }

  console.log('6. page simulation (confirmation-don.html) : piège, révélation, leçon, ZÉRO COLLECTE')
  {
    const { CONFIG } = await import('./src/config.js')
    const feuilles = (o, pref = '') => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' ? feuilles(v, `${pref}${k}.`) : [`${pref}${k}`])
    const lire = (o, c) => c.split('.').reduce((x, k) => (x == null ? x : x[k]), o)
    const fr = feuilles(CONFIG.pages.piege)
    const manquants = fr.filter((c) => typeof lire(CONFIG.i18n.en.pages.piege, c) !== 'string')
    ok(manquants.length === 0, `pages.piege : ${fr.length} clés FR, toutes en anglais ${manquants.join(', ')}`)
    const src = await readFile(new URL('./src/pages/piege.js', import.meta.url), 'utf8')
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    ok(!/fetch|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|\.value\b|FormData/.test(code), 'piege.js : ni réseau, ni stockage, ni lecture de .value')

    for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const { ctx, p, erreurs } = await ouvrir({ vp, page: 'confirmation-don.html' })
      const n = vp.width
      ok(await p.title() === CONFIG.pages.piege.titreOnglet, `${n} : onglet imite l’arnaque`)
      ok(await p.locator('form').count() === 0, `${n} : aucun <form>`)
      const champs = await p.$$eval('#pg-site input', (els) => els.map((e) => ({ ro: e.readOnly, name: e.getAttribute('name'), ac: e.autocomplete })))
      ok(champs.length === 3 && champs.every((c) => c.ro && c.name === null && c.ac === 'off'), `${n} : 3 champs readonly, sans name, autocomplete=off`)
      ok(await p.isHidden('#pg-revele') && await p.$eval('.pg-tampon', (e) => getComputedStyle(e).opacity) === '0', `${n} : leçon cachée avant le piège`)
      ok(/^\d\d:\d\d:\d\d$/.test(await p.textContent('#pg-compteur')), `${n} : compte à rebours jusqu’à minuit`)
      ok(/aube-asso\.fr\.confirmation-don\.co\/connexion/.test(await p.textContent('#pg-url')), `${n} : barre d’adresse simulée`)
      await p.screenshot({ path: `/tmp/cyber-lane/piege-${n}.png`, fullPage: false })
      const stock0 = await p.evaluate(() => JSON.stringify([Object.keys(localStorage).sort(), Object.keys(sessionStorage).sort()]))
      const requetes = []
      p.on('request', (r) => requetes.push(r.method() + ' ' + r.url()))
      await p.click('#pg-mdp')
      await p.keyboard.type('hunter2-secret')
      await p.waitForTimeout(700)
      ok(await p.getAttribute('body', 'data-etat') === 'revele' && await p.isVisible('#pg-revele'), `${n} : saisie → révélation`)
      const vals = await p.$$eval('#pg-site input', (els) => els.map((e) => e.value))
      ok(vals.every((v) => v === ''), `${n} : aucun caractère entré dans les champs`)
      ok(/« Mot de passe »/.test(norm(await p.textContent('#pg-action'))), `${n} : la leçon nomme le champ visé`)
      ok(norm(await p.title()) === norm(CONFIG.pages.piege.titreRevele) && /Simulation pédagogique/.test(await p.textContent('.pg-bandeau')), `${n} : marquée simulation (onglet + bandeau)`)
      ok(await p.evaluate(() => document.getElementById('pg-fenetre').inert), `${n} : faux site inerte après révélation`)
      ok(requetes.length === 0, `${n} : 0 requête réseau pendant la saisie (${requetes.join(', ')})`)
      const stock1 = await p.evaluate(() => JSON.stringify([Object.keys(localStorage).sort(), Object.keys(sessionStorage).sort()]))
      ok(stock0 === stock1 && !/hunter2/.test(await p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))), `${n} : rien stocké`)
      ok(await p.locator('.pg-seg').count() === 4 && await p.locator('.pg-signal').count() === 4 && await p.locator('.pg-etape').count() === 5, `${n} : dissection (4) + signaux (4) + chronologie (5)`)
      const deb = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
      ok(!deb, `${n} : 0 débordement horizontal`)
      await p.waitForTimeout(500)
      await p.screenshot({ path: `/tmp/cyber-lane/revele-${n}.png`, fullPage: true })
      await p.click('#pg-rejouer'); await p.waitForTimeout(300)
      ok(await p.isHidden('#pg-revele') && await p.title() === CONFIG.pages.piege.titreOnglet, `${n} : « Revoir » remet le piège`)
      await p.click('#pg-confirmer'); await p.waitForTimeout(300)
      ok(/Confirmer et débloquer le don/.test(await p.textContent('#pg-action')), `${n} : bouton Confirmer → révélation`)
      ok(erreurs.length === 0, `${n} : aucune erreur JS (${erreurs.join(' | ')})`)
      await ctx.close()
    }
    {
      const { ctx, p, erreurs } = await ouvrir({ langue: 'en', page: 'confirmation-don.html' })
      ok(await p.title() === 'Sign in · AUBE Treasury' && await p.textContent('.pg-site-titre') === 'Confirm receipt of your donation', 'EN : fausse page')
      await p.click('#pg-email'); await p.waitForTimeout(300)
      ok(/“Login \(email address\)” field/.test(await p.textContent('#pg-action')) && /Stop\. That was the trap\./.test(await p.textContent('#pg-revele-titre')), 'EN : leçon')
      ok(erreurs.length === 0, `EN : aucune erreur JS (${erreurs.join(' | ')})`)
      await ctx.close()
    }
    {
      const { ctx, p } = await ouvrir({ js: false, page: 'confirmation-don.html' })
      ok(await p.isVisible('#pg-revele'), 'sans JS : la leçon est lisible d’emblée')
      await ctx.close()
    }
  }

  {
    const { ctx, p } = await ouvrir()
    await p.screenshot({ path: '/tmp/cyber-lane/desktop.png', fullPage: true })
    await p.click('#cy-e1-options .cy-mdp-opt[data-opt="3"]')
    for (const k of ['e2', 'e3', 'e4', 'e5', 'e6']) { await p.click(`#cy-${k}-indice`); await p.click(`#cy-${k}-indice`); await p.click(`#cy-${k}-indice`) }
    await p.locator('#cy-fin').screenshot({ path: '/tmp/cyber-lane/victoire.png' })
    await ctx.close()
  }
} finally {
  await browser.close()
}
console.log(echecs ? `\n${echecs} échec(s)` : '\nTout est vert.')
process.exit(echecs ? 1 : 0)
