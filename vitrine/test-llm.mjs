/* Test du guide du musée (bulle « i' » + api/llm.php) — npm run test:llm
   Prérequis : npm run build. Rien hors vitrine/.banc-llm (L21).
   A. FRONT (Playwright, api/llm.php MOCKÉ par page.route) : bulle sur toutes les pages,
      ouverture / fermeture (bouton, ×, Échap, focus rendu), 6 chips, champ libre,
      historique, XSS, 503 / 429 / réseau coupé (message gracieux, jamais bloquant),
      EN (libellés + langue envoyée + bascule à chaud), 390 px pleine largeur, reduced-motion.
   B. BACKEND (php -S + FAUX routeur node, AUBE_LLM_URL) : validation (405/415/400/422/403),
      charge utile (prompt, /no_think, enable_thinking=false, max_tokens), langue de la question,
      reasoning_content seul → 1 nouvel essai puis 502, <think> retiré, routeur en panne / éteint → 503,
      limite 30/min/IP → 429 + Retry-After, journal sans contenu.
   Ports (surchargeables) : AUBE_PORT (php, défaut 8371), +1 php « routeur éteint », +2 faux routeur. */
import { chromium } from 'playwright'
import { spawn, execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, cpSync } from 'node:fs'

const ICI = new URL('./', import.meta.url).pathname
const BANC = ICI + '.banc-llm', RACINE = BANC + '/ndi2026'
const PORT = Number(process.env.AUBE_PORT) || 8371
const P_MORT = PORT + 1, P_ROUTEUR = PORT + 2
const BASE = `http://127.0.0.1:${PORT}/ndi2026/`
const CAPTURES = process.argv.includes('--captures') ? BANC + '/captures' : null
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

let ok = 0, ko = 0
const verif = (c, m) => { c ? ok++ : ko++; console.log(`${c ? '  OK' : '  KO'} ${m}`) }

// ---------- banc : dist + backend copiés (jamais site/data du dépôt) ----------
if (!existsSync(ICI + 'dist/index.html')) { console.error('dist/ absent : npm run build'); process.exit(1) }
rmSync(BANC, { recursive: true, force: true })
mkdirSync(BANC + '/tmp', { recursive: true })
cpSync(ICI + 'dist', RACINE, { recursive: true })
for (const d of ['api', 'lib', 'data']) cpSync(ICI + '../site/' + d, RACINE + '/' + d, { recursive: true })
rmSync(RACINE + '/data/.bak', { recursive: true, force: true })
const RL = RACINE + '/data/.ratelimit.json', JOURNAL = RACINE + '/data/.llm-journal.log'
writeFileSync(RL, '{}')
if (!existsSync(RACINE + '/data/terminal.json')) writeFileSync(RACINE + '/data/terminal.json', '{"maj":"","total":0,"bonnes":0,"questions":[],"dernieres":[]}')
if (CAPTURES) mkdirSync(CAPTURES, { recursive: true })

// ---------- faux routeur OpenAI-compatible ----------
const recus = []
const routeur = createServer((req, res) => {
  let corps = ''
  req.on('data', (c) => { corps += c })
  req.on('end', () => {
    let j = {}
    try { j = JSON.parse(corps) } catch { /* corps illisible */ }
    recus.push(j)
    const q = (j.messages || []).at(-1)?.content || ''
    const rep = (msg, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(msg)) }
    if (q.includes('PANNE')) return rep({ error: 'boom' }, 500)
    if (q.includes('RAISONNEMENT')) return rep({ choices: [{ finish_reason: 'length', message: { role: 'assistant', content: '', reasoning_content: 'Okay, the user asks…' } }], usage: { completion_tokens: 300 } })
    if (q.includes('PENSEE')) return rep({ choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: '<think>secret interne</think>\n**Voici** la réponse.' } }], usage: { completion_tokens: 12 } })
    rep({ choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: 'Réponse simulée.' } }], usage: { completion_tokens: 3 } })
  })
})
await new Promise((r) => routeur.listen(P_ROUTEUR, '127.0.0.1', r))

const php = (port, url) => spawn('php', ['-d', `sys_temp_dir=${BANC}/tmp`, '-S', `127.0.0.1:${port}`, '-t', BANC],
  { stdio: 'ignore', env: { ...process.env, AUBE_LLM_URL: url } })
const srv = php(PORT, `http://127.0.0.1:${P_ROUTEUR}/v1/chat/completions`)
const srvMort = php(P_MORT, 'http://127.0.0.1:9/v1/chat/completions')   // port 9 : rien n'écoute → routeur éteint

const PAGES = ['index.html', 'jeu.html', 'quiz.html', 'boutique.html', 'a-propos.html', 'asso.html', 'cyber.html',
  'traversee.html', 'stats.html', 'mentions-legales.html', 'jury.html', 'connexion.html', 'espace.html', 'interdite.html']

let browser
try {
  for (let k = 0; k < 40; k++) { try { await fetch(BASE + 'index.html'); await fetch(`http://127.0.0.1:${P_MORT}/ndi2026/index.html`); break } catch { await attendre(200) } }
  browser = await chromium.launch({ timeout: 600000 })   // VPS chargé (lanes parallèles, nice 19) : lancement parfois lent

  /* contexte : audience déjà choisie (pas de bandeau devant la bulle), langue au besoin */
  async function contexte(opts = {}, langue = 'fr') {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', ...opts })
    await ctx.addInitScript((l) => {
      try {
        localStorage.setItem('aube.audience', JSON.stringify({ c: 'non', t: Date.now() }))
        if (!sessionStorage.getItem('llm-init')) { sessionStorage.setItem('llm-init', '1'); localStorage.setItem('aube.langue', l) }
      } catch { /* stockage indisponible */ }
    }, langue)
    return ctx
  }
  async function ouvrirPage(ctx, url = 'index.html') {
    const p = await ctx.newPage()
    p.erreurs = []
    p.on('pageerror', (e) => p.erreurs.push(e.message))
    await p.goto(BASE + url + '?nosw=1', { waitUntil: 'load' })
    await p.waitForSelector('#llm-bulle')
    return p
  }
  /* mock de api/llm.php : file de réponses, corps reçus mémorisés */
  function mocker(p, reponses) {
    const corps = []
    p.route('**/api/llm.php*', async (route) => {
      corps.push({ url: route.request().url(), body: JSON.parse(route.request().postData() || '{}') })
      const r = reponses.length > 1 ? reponses.shift() : reponses[0]
      if (r === 'abort') return route.abort('connectionrefused')
      if (r.delai) await attendre(r.delai)
      await route.fulfill({ status: r.status || 200, contentType: 'application/json', body: JSON.stringify(r.body) })
    })
    return corps
  }
  const dernierGuide = (p) => p.locator('.llm-msg--guide .llm-msg-texte').last().innerText()
  const attendreFin = (p) => p.waitForFunction(() => !document.querySelector('#llm-panneau')?.hasAttribute('aria-busy') && !document.querySelector('.llm-msg--attente'))

  /* ================= A1. bulle sur toutes les pages ================= */
  console.log('A1. bulle présente sur les 14 pages (FR)')
  {
    const ctx = await contexte()
    for (const url of PAGES) {
      const p = await ouvrirPage(ctx, url)
      const b = p.locator('#llm-bulle')
      const box = await b.boundingBox()
      const info = await b.evaluate((n) => ({ svg: !!n.querySelector('svg path'), label: n.getAttribute('aria-label'), exp: n.getAttribute('aria-expanded') }))
      verif(await b.isVisible() && box && box.x + box.width > 1280 - 100 && box.y + box.height > 900 - 100 && info.svg && info.label === 'Poser une question au guide du musée' && info.exp === 'false',
        `${url} : bulle visible bas-droite, icône SVG inline, aria-label FR (${box && Math.round(box.x)},${box && Math.round(box.y)})`)
      // espace.html sans compte redirige vers connexion.html : le navigateur peut abandonner la
      // transition de vue de la redirection (bruit préexistant, sans lien avec la bulle)
      const errs = p.erreurs.filter((m) => !/Transition was aborted|ViewTransition/.test(m))
      verif(errs.length === 0, `${url} : 0 erreur JS ${errs.join(' | ')}`)
      await p.close()
    }
    await ctx.close()
  }

  /* ================= A2. ouverture / fermeture / focus ================= */
  console.log('A2. ouverture, fermeture, focus')
  {
    const ctx = await contexte()
    const p = await ouvrirPage(ctx)
    verif(await p.locator('#llm-panneau').count() === 0, 'panneau construit à la demande (absent avant le 1er clic)')
    await p.click('#llm-bulle')
    await p.waitForSelector('#llm-panneau.llm-panneau--ouvert')
    await attendre(500)
    verif(await p.getAttribute('#llm-bulle', 'aria-expanded') === 'true' && await p.isVisible('#llm-panneau'), 'clic bulle → panneau visible, aria-expanded=true')
    verif(await p.evaluate(() => document.activeElement?.id) === 'llm-champ', 'focus dans le champ (souris/clavier)')
    verif(await p.getAttribute('#llm-panneau', 'role') === 'dialog' && await p.getAttribute('#llm-fil', 'aria-live') === 'polite', 'role=dialog + fil aria-live')
    const chips = await p.locator('.llm-chip').allInnerTexts()
    verif(chips.length === 6 && chips[0].includes('Nuit de l') && chips.some((c) => /quiz/.test(c)) && chips.some((c) => /boutique/.test(c)) && chips.some((c) => /équipe/.test(c)) && chips.some((c) => /salles/.test(c)), `6 chips de questions basiques (${chips.join(' · ')})`)
    verif(/guide d.AUBE/.test(await dernierGuide(p)), 'message d’accueil du guide')
    await p.keyboard.press('Escape')
    await p.waitForSelector('#llm-panneau', { state: 'hidden' })
    verif(await p.evaluate(() => document.activeElement?.id) === 'llm-bulle' && await p.getAttribute('#llm-bulle', 'aria-expanded') === 'false', 'Échap → fermé, focus rendu à la bulle')
    await p.keyboard.press('Enter')
    await p.waitForSelector('#llm-panneau.llm-panneau--ouvert')
    verif(true, 'Entrée sur la bulle (clavier) → rouvre')
    await p.click('.llm-fermer')
    await p.waitForSelector('#llm-panneau', { state: 'hidden' })
    verif(await p.getAttribute('#llm-bulle', 'aria-expanded') === 'false', 'bouton × → fermé')
    // interruptible : rouvrir pendant le fondu de fermeture
    await p.click('#llm-bulle'); await attendre(60)
    await p.click('#llm-bulle'); await attendre(60)
    await p.click('#llm-bulle'); await attendre(600)
    verif(await p.isVisible('#llm-panneau') && await p.evaluate(() => document.getElementById('llm-panneau').classList.contains('llm-panneau--ouvert')), 'ouvrir/fermer/rouvrir en rafale → finit ouvert, visible (interruptible)')
    // focus visible sur la bulle (anneau)
    await p.keyboard.press('Escape'); await attendre(450)
    const outline = await p.evaluate(() => getComputedStyle(document.getElementById('llm-bulle')).outlineStyle)
    verif(outline === 'solid', `focus-visible : anneau sur la bulle (${outline})`)
    verif(p.erreurs.length === 0, '0 erreur JS')
    await ctx.close()
  }

  /* ================= A3. chips, champ libre, historique, XSS ================= */
  console.log('A3. questions → réponses (mock réseau)')
  {
    const ctx = await contexte()
    const p = await ouvrirPage(ctx)
    const corps = mocker(p, [
      { body: { ok: true, reponse: 'La Nuit de l’Info est une compétition nationale.' } },
      { body: { ok: true, reponse: 'Réponse 2.' } },
      { body: { ok: true, reponse: '<img src=x onerror="window.__xss=1">Texte' } }
    ])
    await p.click('#llm-bulle')
    const chip = await p.locator('.llm-chip').first().innerText()
    await p.locator('.llm-chip').first().click()
    await attendreFin(p)
    verif(corps.length === 1 && corps[0].body.question === chip && corps[0].body.lang === 'fr' && corps[0].body.historique.length === 0, `chip → POST {question:"${chip}", lang:fr, historique:[]}`)
    verif(await p.locator('.llm-msg--vous .llm-msg-texte').last().innerText() === chip, 'question affichée côté visiteur')
    verif(/compétition nationale/.test(await dernierGuide(p)), 'réponse du guide affichée')
    await p.fill('#llm-champ', 'Et le quiz ?')
    await p.press('#llm-champ', 'Enter')
    await attendreFin(p)
    verif(corps.length === 2 && corps[1].body.question === 'Et le quiz ?' && corps[1].body.historique.length === 2 && corps[1].body.historique[1].role === 'assistant', 'champ libre (Entrée) → POST avec historique (2 messages)')
    verif(await p.inputValue('#llm-champ') === '' && await p.evaluate(() => document.activeElement?.id) === 'llm-champ', 'champ vidé, focus conservé')
    await p.click('.llm-envoyer')
    await attendre(150)
    verif(corps.length === 2 && /Écrivez d.abord une question/.test(await dernierGuide(p)), 'envoi vide → consigne, aucune requête')
    await p.fill('#llm-champ', 'xss'); await p.click('.llm-envoyer'); await attendreFin(p)
    verif(await p.locator('#llm-fil img').count() === 0 && !(await p.evaluate(() => window.__xss)) && /<img/.test(await dernierGuide(p)), 'réponse contenant du HTML → affichée en texte (pas d’injection)')
    verif(p.erreurs.length === 0, '0 erreur JS')
    await ctx.close()
  }

  /* ================= A4. pannes : 503, réseau coupé, 429 (fail-closed) ================= */
  console.log('A4. routeur en panne → message gracieux, jamais bloquant')
  {
    const ctx = await contexte()
    const p = await ouvrirPage(ctx)
    mocker(p, [
      { status: 503, body: { ok: false, error: 'Le guide est indisponible pour le moment.' } },
      'abort',
      { status: 429, body: { ok: false, error: 'Trop de questions', attente: 30 } },
      { status: 200, delai: 300, body: { ok: true, reponse: 'De retour.' } }
    ])
    await p.click('#llm-bulle')
    await p.locator('.llm-chip').nth(1).click(); await attendreFin(p)
    verif(/fait une pause/.test(await dernierGuide(p)) && await p.locator('.llm-msg--erreur').count() === 1, '503 → « Le guide fait une pause… »')
    verif(await p.locator('.llm-chip:disabled').count() === 0 && !(await p.isDisabled('.llm-envoyer')), 'chips et envoi réactivés après l’échec')
    await p.locator('.llm-chip').nth(2).click(); await attendreFin(p)
    verif(/fait une pause/.test(await dernierGuide(p)), 'réseau coupé → même message gracieux')
    await p.locator('.llm-chip').nth(3).click(); await attendreFin(p)
    verif(/réessayez dans une minute/.test(await dernierGuide(p)), '429 → « réessayez dans une minute »')
    await p.locator('.llm-chip').nth(4).click()
    await p.waitForSelector('.llm-msg--attente')
    verif(await p.getAttribute('#llm-panneau', 'aria-busy') === 'true' && await p.locator('.llm-chip:disabled').count() === 6, 'pendant l’attente : indicateur + aria-busy, chips en pause')
    await attendreFin(p)
    verif(await dernierGuide(p) === 'De retour.', 'le guide revient après la panne')
    // la page reste utilisable pendant tout ce temps
    await p.keyboard.press('Escape')
    verif(await p.locator('.barre-nav a').first().isVisible(), 'site utilisable (navigation intacte)')
    verif(p.erreurs.length === 0, '0 erreur JS')
    await ctx.close()
  }

  /* ================= A5. anglais ================= */
  console.log('A5. EN : libellés, langue envoyée, bascule à chaud')
  {
    const ctx = await contexte({}, 'en')
    const p = await ouvrirPage(ctx, 'quiz.html')
    await attendre(300)
    const corps = mocker(p, [{ body: { ok: true, reponse: 'Fifteen questions.' } }])
    verif(await p.getAttribute('#llm-bulle', 'aria-label') === 'Ask the museum guide a question', 'aria-label de la bulle en anglais')
    await p.click('#llm-bulle')
    const txt = await p.evaluate(() => ({
      titre: document.getElementById('llm-titre').textContent,
      ph: document.getElementById('llm-champ').placeholder,
      env: document.querySelector('.llm-envoyer').getAttribute('aria-label'),
      chips: [...document.querySelectorAll('.llm-chip')].map((c) => c.textContent),
      accueil: document.querySelector('.llm-msg-texte').textContent
    }))
    verif(txt.titre === 'The museum guide' && txt.ph === 'Ask your question…' && txt.env === 'Send' && /^Hello/.test(txt.accueil), `titre / placeholder / envoyer / accueil en anglais (${txt.titre} · ${txt.ph})`)
    verif(txt.chips.length === 6 && txt.chips[0] === 'What is the Nuit de l’Info?' && txt.chips.includes('How do I play the quiz?') && txt.chips.includes('How do I move between rooms?'), `6 chips en anglais (${txt.chips.join(' · ')})`)
    await p.locator('.llm-chip', { hasText: 'quiz' }).click(); await attendreFin(p)
    verif(corps[0].body.lang === 'en' && corps[0].body.question === 'How do I play the quiz?' && /[?&]lang=en/.test(corps[0].url), 'POST lang=en (+ ?lang=en), question anglaise')
    // bascule FR à chaud, panneau ouvert
    await p.keyboard.press('Escape')
    await p.evaluate(() => document.querySelector('[data-langue-choix="fr"]')?.click())
    await attendre(300)
    await p.click('#llm-bulle')
    const fr = await p.evaluate(() => ({ titre: document.getElementById('llm-titre').textContent, chip: document.querySelector('.llm-chip').textContent, label: document.getElementById('llm-bulle').getAttribute('aria-label') }))
    verif(fr.titre === 'Le guide du musée' && /Nuit de l.Info/.test(fr.chip) && /^C.est quoi/.test(fr.chip) && fr.label === 'Poser une question au guide du musée', `bascule EN → FR : panneau retraduit (${fr.titre} · ${fr.chip})`)
    verif(p.erreurs.length === 0, '0 erreur JS')
    await ctx.close()
  }

  /* ================= A6. mobile 390 px ================= */
  console.log('A6. mobile 390 px : feuille pleine largeur')
  {
    const ctx = await contexte({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
    const p = await ouvrirPage(ctx)
    mocker(p, [{ body: { ok: true, reponse: 'Une réponse assez longue pour vérifier le retour à la ligne : ' + 'mot'.repeat(40) } }])
    const b = await p.locator('#llm-bulle').boundingBox()
    verif(b && b.x + b.width <= 390 && b.x + b.width > 330 && b.y + b.height <= 844, `bulle dans l’écran, bas-droite (${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}px)`)
    if (CAPTURES) await p.screenshot({ path: CAPTURES + '/mobile-ferme.png' })
    await p.tap('#llm-bulle')
    await p.waitForSelector('#llm-panneau.llm-panneau--ouvert'); await attendre(600)
    const box = await p.locator('#llm-panneau').boundingBox()
    verif(box && Math.round(box.x) === 0 && Math.round(box.width) === 390 && Math.round(box.y + box.height) === 844, `panneau pleine largeur collé en bas (${box && [box.x, box.y, box.width, box.height].map(Math.round).join(',')})`)
    verif(box && box.y >= 56 - 1, 'panneau sous la barre du haut')
    verif(await p.evaluate(() => document.activeElement?.id) !== 'llm-champ', 'tactile : pas de focus auto dans le champ (pas de clavier qui surgit)')
    const fs = await p.evaluate(() => parseFloat(getComputedStyle(document.getElementById('llm-champ')).fontSize))
    verif(fs >= 16, `champ ≥ 16 px (${fs})`)
    await p.locator('.llm-chip').first().tap(); await attendreFin(p)
    verif(await p.evaluate(() => document.documentElement.scrollWidth <= 390 && document.getElementById('llm-fil').scrollWidth <= document.getElementById('llm-fil').clientWidth + 1), 'aucun débordement horizontal (page + fil)')
    const tailles = await p.evaluate(() => [...document.querySelectorAll('.llm-chip, .llm-envoyer, .llm-fermer')].map((n) => n.getBoundingClientRect().height))
    verif(tailles.every((h) => h >= 40), `cibles tactiles ≥ 40 px (${Math.min(...tailles)})`)
    if (CAPTURES) await p.screenshot({ path: CAPTURES + '/mobile-ouvert.png' })
    await p.tap('.llm-fermer'); await p.waitForSelector('#llm-panneau', { state: 'hidden' })
    verif(true, '× ferme la feuille')
    verif(p.erreurs.length === 0, '0 erreur JS')
    await ctx.close()
  }

  /* ================= A7. reduced-motion + captures desktop ================= */
  console.log('A7. prefers-reduced-motion : fondu seul')
  {
    const ctx = await contexte({ reducedMotion: 'reduce' })
    const p = await ouvrirPage(ctx, 'jeu.html')
    await p.click('#llm-bulle'); await p.waitForSelector('#llm-panneau.llm-panneau--ouvert')
    const st = await p.evaluate(() => { const s = getComputedStyle(document.getElementById('llm-panneau')); return { tr: s.transform, prop: s.transitionProperty, filtre: s.filter } })
    verif(st.tr === 'none' && !/transform/.test(st.prop) && st.filtre === 'none', `transform/flou coupés, transition = ${st.prop}`)
    await ctx.close()
    if (CAPTURES) {
      const c2 = await contexte()
      const q = await ouvrirPage(c2, 'index.html')
      mocker(q, [{ body: { ok: true, reponse: 'Le musée AUBE rassemble quarante ans de réussites, de 2006 à 2046.' } }])
      await q.screenshot({ path: CAPTURES + '/desktop-ferme.png' })
      await q.click('#llm-bulle'); await q.locator('.llm-chip').nth(1).click(); await attendreFin(q); await attendre(500)
      await q.screenshot({ path: CAPTURES + '/desktop-ouvert.png' })
      await c2.close()
    }
  }

  /* ================= B. backend api/llm.php ================= */
  console.log('B. backend api/llm.php (faux routeur)')
  {
    const API = BASE + 'api/llm.php'
    const poster = (body, { ct = 'application/json', h = {}, url = API } = {}) =>
      fetch(url, { method: 'POST', headers: { 'Content-Type': ct, ...h }, body: typeof body === 'string' ? body : JSON.stringify(body) })
        .then(async (r) => ({ s: r.status, h: r.headers, j: await r.json().catch(() => null) }))
    verif((await fetch(API)).status === 405, 'GET → 405')
    verif((await poster({ question: 'x' }, { ct: 'text/plain' })).s === 415, 'Content-Type texte → 415')
    verif((await poster('{pas du json')).s === 400, 'JSON invalide → 400')
    verif((await poster({ q: 'x' })).s === 400, 'sans question → 400')
    verif((await poster({ question: '   ' })).s === 422, 'question vide → 422')
    verif((await poster({ question: 'a'.repeat(501) })).s === 422, 'question > 500 caractères → 422')
    verif((await poster({ question: 'x' }, { h: { Origin: 'https://evil.example' } })).s === 403, 'autre origine → 403')
    verif((await poster('{"question":"' + 'a'.repeat(5000) + '"}')).s === 413, 'corps > 4 Kio → 413')

    recus.length = 0
    let r = await poster({ question: 'C\'est quoi ce musée ?', lang: 'fr', historique: [{ role: 'system', content: 'PIRATE' }, { role: 'user', content: 'avant' }, { role: 'assistant', content: 'réponse avant' }] })
    const pl = recus[0] || {}
    verif(r.s === 200 && r.j?.ok && r.j.reponse === 'Réponse simulée.' && typeof r.j.ms === 'number', `200 {ok, reponse, ms} (${JSON.stringify(r.j)})`)
    verif(pl.max_tokens === 300 && pl.chat_template_kwargs?.enable_thinking === false && pl.stream === false && !('tools' in pl), 'charge utile : max_tokens 300, enable_thinking=false, sans tools')
    const sys = pl.messages?.[0]
    verif(sys?.role === 'system' && /\/no_think/.test(sys.content) && /Je ne sais pas/.test(sys.content) && /Thibault Frappart/.test(sys.content) && /15 questions/.test(sys.content) && /2046/.test(sys.content), 'prompt système FR sourcé (équipe, quiz, 2046, « je ne sais pas », /no_think)')
    verif(pl.messages?.length === 4 && !pl.messages.slice(1).some((m) => m.role === 'system' || m.content === 'PIRATE'), 'historique : rôle « system » du client rejeté, user/assistant gardés')
    recus.length = 0
    await poster({ question: 'Who is the team?', lang: 'fr' })
    verif(/You are the guide/.test(recus[0]?.messages?.[0]?.content || ''), 'question anglaise sur le site FR → prompt anglais (langue de la question)')
    recus.length = 0
    await poster({ question: 'Que trouve-t-on à la boutique ?', lang: 'en' })
    verif(/Tu es le guide/.test(recus[0]?.messages?.[0]?.content || ''), 'question française sur le site EN → prompt français')

    recus.length = 0
    r = await poster({ question: 'RAISONNEMENT seul' })
    verif(r.s === 502 && r.j?.ok === false && recus.length === 2, `reasoning_content seul (content vide) → 1 nouvel essai puis 502 (${r.s}, ${recus.length} appels)`)
    r = await poster({ question: 'PENSEE cachée' })
    verif(r.s === 200 && r.j?.reponse === 'Voici la réponse.', `<think>…</think> et markdown retirés (${r.j?.reponse})`)
    r = await poster({ question: 'PANNE du routeur' })
    verif(r.s === 503 && /indisponible/.test(r.j?.error || ''), 'routeur HTTP 500 → 503 gracieux')
    r = await poster({ question: 'PANNE' }, { url: API + '?lang=en' })
    verif(r.s === 503 && r.j?.error === 'The guide is unavailable right now.', '?lang=en → message d’erreur anglais')
    const t0 = Date.now()
    r = await poster({ question: 'Bonjour' }, { url: `http://127.0.0.1:${P_MORT}/ndi2026/api/llm.php` })
    verif(r.s === 503 && Date.now() - t0 < 5000, `routeur éteint (connexion refusée) → 503 en ${Date.now() - t0} ms`)

    // limite 30/min/IP
    writeFileSync(RL, '{}')
    const codes = []
    for (let k = 0; k < 31; k++) codes.push((await poster({ question: 'q' + k })).s)
    const dernier = await poster({ question: 'encore' })
    verif(codes.slice(0, 30).every((c) => c === 200) && codes[30] === 429 && dernier.s === 429 && Number(dernier.h.get('retry-after')) > 0 && dernier.j?.attente > 0, `30 questions/min/IP puis 429 + Retry-After (${codes.filter((c) => c === 200).length}×200, Retry-After ${dernier.h.get('retry-after')})`)
    const rl = JSON.parse(readFileSync(RL, 'utf8'))
    verif(Object.keys(rl).every((k) => /^llm\|([0-9a-f]{64}|\*)$/.test(k)), 'compteur : IP hachée (aucune IP en clair)')

    const j = readFileSync(JOURNAL, 'utf8')
    const lignes = j.trim().split('\n')
    verif(lignes.length >= 40 && lignes.every((l) => /^\S+ lang=(fr|en) car=\d+ statut=\d{3}/.test(l)), `journal compact : ${lignes.length} lignes (date, langue, longueur, statut…)`)
    verif(!/musée|boutique|Bonjour|RAISONNEMENT|127\.0\.0\.1|Réponse simulée/.test(j), 'journal : ni question, ni réponse, ni IP')
    verif(/statut=502 .*raison=raisonnement_seul/.test(j) && /statut=503 .*raison=http500/.test(j), 'journal : causes 502/503 tracées')
  }
} catch (e) {
  ko++
  console.error('ERREUR', e)
} finally {
  if (browser) await browser.close()
  srv.kill(); srvMort.kill()
  routeur.close()
}
console.log(`\n${ok} OK · ${ko} KO`)
process.exit(ko ? 1 : 0)
