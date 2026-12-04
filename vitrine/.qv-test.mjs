// Tests de l'espace joueur : niveaux (PHP), API api/joueur.php, crédit d'XP
// par api/verrou.php, cli.php, puis parcours navigateur (connexion → espace →
// quiz → espace). Banc autonome : ./banc.sh --preparer + php -S 127.0.0.1:8398
// (sessions dans .banc/tmp, données copiées : site/data n'est jamais touché).
// Usage : npm run build && node test-joueur.mjs     — code de sortie 1 si un test échoue.
import { spawn, execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { chromium } from 'playwright'

const ICI = new URL('.', import.meta.url).pathname
const PORT = 8398
const BASE = `http://127.0.0.1:${PORT}/ndi2026/`
const DATA = ICI + '.banc/ndi2026/data/'
const SESS = ICI + '.banc/tmp/aube-sessions/'
let echecs = 0, total = 0
const ok = (cond, msg) => { total++; console.log((cond ? '  OK ' : '  KO ') + msg); if (!cond) echecs++ }
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))
const resetRL = () => writeFileSync(DATA + '.ratelimit.json', '{}')

/* ---------- banc ---------- */
execFileSync(ICI + 'banc.sh', ['--preparer'], { stdio: 'inherit' })
const php = spawn('php', ['-d', `sys_temp_dir=${ICI}.banc/tmp`, '-S', `127.0.0.1:${PORT}`, '-t', ICI + '.banc'], { stdio: 'ignore' })
const arreter = () => { try { php.kill() } catch { /* déjà arrêté */ } }
process.on('exit', arreter)
for (let k = 0; k < 50; k++) { try { await fetch(BASE + 'api/joueur.php'); break } catch { await attendre(100) } }

/* ---------- client HTTP avec cookies (un « navigateur » par instance) ---------- */
class Client {
  constructor() { this.jar = {} }
  cookie() { return Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; ') }
  garder(r) {
    for (const c of r.headers.getSetCookie()) {
      const [kv] = c.split(';'); const i = kv.indexOf('=')
      const k = kv.slice(0, i), v = kv.slice(i + 1)
      if (v === '' || v === 'deleted') delete this.jar[k]; else this.jar[k] = v
    }
  }
  async req(url, body, opts = {}) {
    const headers = { Cookie: this.cookie(), ...(opts.headers || {}) }
    if (body !== undefined && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
    const r = await fetch(BASE + url, { method: body === undefined ? 'GET' : 'POST', headers, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) })
    this.garder(r)
    const texte = await r.text()
    let data = null
    try { data = JSON.parse(texte) } catch { /* non JSON */ }
    return { status: r.status, data, headers: r.headers, texte, setCookie: r.headers.getSetCookie() }
  }
  joueur(body) { return this.req('api/joueur.php', body) }
  verrou(body) { return this.req('api/verrou.php', body) }
}

const QUIZ = JSON.parse(readFileSync(DATA + 'quiz.json', 'utf8')).questions
const BONNES = QUIZ.map((q) => q.a)
const N = QUIZ.length
const REPONSES = JSON.parse(readFileSync(DATA + '.reponses.json', 'utf8'))
const MDP = 'une phrase de passe'

/* Partie complète d'escape game (6 verrous) ; le chrono est vieilli de 2 min
   dans le fichier de session (plancher serveur 60 s), sans toucher au code. */
async function partie(c, pseudo) {
  let r = await c.verrou({ action: 'start' })
  if (r.status !== 200) return r
  for (const e of REPONSES) {
    r = await c.verrou({ action: 'check', id: e.id, reponse: e.answer[0] })
    if (!r.data || !r.data.ok) return r
  }
  const f = SESS + 'sess_' + c.jar.aube_jeu
  writeFileSync(f, readFileSync(f, 'utf8').replace(/s:5:"debut";i:(\d+);/, (m, t) => `s:5:"debut";i:${Number(t) - 120};`))
  return c.verrou({ action: 'fin', pseudo })
}

try {
  /* ================= 1. niveaux (règles PHP) ================= */
  console.log('1. niveaux aux seuils')
  const niv = JSON.parse(execFileSync('php', ['-r', `require '${ICI}.banc/ndi2026/lib/joueur.php'; echo json_encode(array_map(fn($x) => [$x, joueur_niveau($x)['n'], joueur_niveau($x)['progression']], [0, 99, 100, 249, 250, 499, 500, 899, 900, 1399, 1400, 99999]));`]).toString())
  const attendu = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]
  niv.forEach(([xp, n], k) => ok(n === attendu[k], `${xp} XP → niveau ${n} (attendu ${attendu[k]})`))
  ok(niv[1][2] === 0.99 && niv[2][2] === 0 && niv[10][2] === 1 && niv[11][2] === 1, 'progression dans le palier (99 → 0,99 ; 100 → 0 ; max → 1)')

  /* ================= 2. état anonyme + garde-fous ================= */
  console.log('2. état anonyme et garde-fous HTTP')
  const anon = new Client()
  let r = await anon.joueur()
  ok(r.status === 200 && r.data.ok && r.data.connecte === false, 'GET sans session → connecte:false')
  ok(JSON.stringify(r.data.niveaux.map((x) => x.seuil)) === '[0,100,250,500,900,1400]', 'seuils exposés : 0/100/250/500/900/1400')
  ok(r.data.niveaux.length === 6 && r.data.niveaux.every((x) => x.nom && x.nom.length <= 8), '6 niveaux, noms courts : ' + r.data.niveaux.map((x) => x.nom).join(' → '))
  ok(r.data.regles.jeu === 300 && r.data.regles.top10 === 200 && r.data.regles.quiz === 20, 'barème exposé : 300 / +200 / 20')
  ok(r.setCookie.length === 0, 'GET anonyme : aucune session créée')
  ok(/no-store/.test(r.headers.get('cache-control')) && /application\/json/.test(r.headers.get('content-type')), 'JSON + Cache-Control: no-store')
  r = await anon.req('api/joueur.php', { action: 'connexion', pseudo: 'x', mdp: 'y' }, { headers: { Origin: 'https://evil.example' } })
  ok(r.status === 403, `Origin étrangère → 403 (${r.status})`)
  r = await anon.req('api/joueur.php', { action: 'connexion' }, { headers: { 'Sec-Fetch-Site': 'cross-site' } })
  ok(r.status === 403, `Sec-Fetch-Site cross-site → 403 (${r.status})`)
  r = await anon.req('api/joueur.php', 'action=connexion', { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
  ok(r.status === 415, `formulaire non JSON → 415 (${r.status})`)
  r = await anon.joueur({ action: 'connexion', pseudo: 'x'.repeat(1100), mdp: 'y' })
  ok(r.status === 413, `corps > 1 Kio → 413 (${r.status})`)
  r = await anon.joueur({ action: 'xp', xp: 9999 })
  ok(r.status === 400, `action « xp » inventée → 400 (${r.status})`)
  r = await anon.joueur({ action: 'quiz', reponses: BONNES })
  ok(r.status === 401, `quiz sans compte → 401 (${r.status})`)

  /* ================= 3. inscription ================= */
  console.log('3. inscription')
  const lea = new Client()
  r = await lea.joueur({ action: 'inscription', pseudo: 'Lé', mdp: MDP })
  ok(r.status === 422 && r.data.champ === 'pseudo', `pseudo de 2 caractères → 422 pseudo (${r.status})`)
  r = await lea.joueur({ action: 'inscription', pseudo: 'L'.repeat(31), mdp: MDP })
  ok(r.status === 422 && r.data.champ === 'pseudo', `pseudo de 31 caractères → 422 (${r.status})`)
  r = await lea.joueur({ action: 'inscription', pseudo: '<script>', mdp: MDP })
  ok(r.status === 422, `pseudo « <script> » → 422 (${r.status})`)
  r = await lea.joueur({ action: 'inscription', pseudo: 'Léa Aube', mdp: '123456789' })
  ok(r.status === 422 && r.data.champ === 'mdp', `mot de passe de 9 caractères → 422 mdp (${r.status})`)
  r = await lea.joueur({ action: 'inscription', pseudo: 'Léa Aube', mdp: MDP, email: 'pas-un-mail' })
  ok(r.status === 422 && r.data.champ === 'email', `e-mail invalide → 422 email (${r.status})`)
  r = await lea.joueur({ action: 'inscription', pseudo: 'Léa Aube', mdp: MDP, email: 'lea@example.org' })
  ok(r.status === 201 && r.data.connecte && r.data.joueur.pseudo === 'Léa Aube' && r.data.joueur.xp === 0, `inscription valide → 201, connectée, 0 XP (${r.status})`)
  const ck = r.setCookie.find((c) => c.startsWith('aube_joueur='))
  ok(!!ck && /HttpOnly/i.test(ck) && /SameSite=Strict/i.test(ck) && /path=\/ndi2026\/api\//i.test(ck), 'cookie aube_joueur HttpOnly, SameSite=Strict, limité à api/')
  ok(r.data.joueur.niveau.nom === 'Nuit' && r.data.joueur.niveau.suivant.seuil === 100, 'niveau 1 « Nuit », prochain seuil 100')
  ok(!('hash' in r.data.joueur) && !r.texte.includes('$2y$'), 'le hash ne sort jamais')
  r = await new Client().joueur({ action: 'inscription', pseudo: 'LÉA AUBE', mdp: MDP })
  ok(r.status === 409 && r.data.champ === 'pseudo', `même pseudo (casse différente) → 409 (${r.status})`)
  const fichier = readFileSync(DATA + '.joueurs.json', 'utf8')
  ok(fichier.includes('$2y$') && !fichier.includes(MDP), '.joueurs.json : bcrypt, jamais le mot de passe en clair')
  ok(JSON.parse(fichier).length === 1, '1 ligne par pseudo')
  r = await new Client().req('data/.joueurs.json')
  // php -S sert les fichiers cachés ; en prod, Apache les refuse (smoke de deploy-pivot.sh)
  ok(existsSync(DATA + '.joueurs.json'), 'stockage dans un fichier caché (data/.joueurs.json, refusé par Apache)')

  /* ================= 4. déconnexion / connexion ================= */
  console.log('4. connexion')
  const ancien = lea.jar.aube_joueur
  r = await lea.joueur({ action: 'deconnexion' })
  ok(r.status === 200 && r.data.connecte === false, 'déconnexion → 200')
  r = await new Client().req('api/joueur.php', undefined, { headers: { Cookie: 'aube_joueur=' + ancien } })
  ok(r.data.connecte === false, 'ancien cookie après déconnexion → plus connecté')
  r = await lea.joueur({ action: 'connexion', pseudo: 'Léa Aube', mdp: 'mauvais mot de passe' })
  const msgMauvais = r.data.error
  ok(r.status === 401, `mauvais mot de passe → 401 (${r.status})`)
  r = await lea.joueur({ action: 'connexion', pseudo: 'Personne Ici', mdp: 'mauvais mot de passe' })
  ok(r.status === 401 && r.data.error === msgMauvais, `pseudo inconnu → même 401, même message (« ${r.data.error} »)`)
  r = await lea.joueur({ action: 'connexion', pseudo: 'léa aube', mdp: MDP })
  ok(r.status === 200 && r.data.connecte && r.data.joueur.pseudo === 'Léa Aube', `bon mot de passe (casse libre) → 200 (${r.status})`)
  ok(lea.jar.aube_joueur && lea.jar.aube_joueur !== ancien, 'identifiant de session régénéré à la connexion')
  r = await new Client().req('api/joueur.php', undefined, { headers: { Cookie: 'aube_joueur=forgeforgeforgeforgeforge123' } })
  ok(r.data.connecte === false, 'identifiant de session forgé → refusé (strict mode)')

  /* ================= 5. XP quiz vérifiée serveur ================= */
  console.log('5. XP quiz')
  r = await lea.joueur({ action: 'quiz', reponses: BONNES.slice(1) })
  ok(r.status === 409, `nombre de réponses ≠ questions → 409 (${r.status})`)
  r = await lea.joueur({ action: 'quiz', reponses: BONNES.map(() => 'x') })
  ok(r.status === 422, `réponses non entières → 422 (${r.status})`)
  const moitie = BONNES.map((a, k) => (k < 2 ? a : (a + 1) % QUIZ[k].opts.length))
  r = await lea.joueur({ action: 'quiz', reponses: moitie, xp: 5000, gagne: 5000 })
  ok(r.status === 200 && r.data.quiz.bonnes === 2 && r.data.quiz.gagne === 40 && r.data.joueur.xp === 40, `2 bonnes sur ${N} → +40 XP, champs « xp » du client ignorés (${r.data && r.data.joueur && r.data.joueur.xp})`)
  r = await lea.joueur({ action: 'quiz', reponses: BONNES })
  ok(r.status === 429, `second envoi < 5 s → 429 (${r.status})`)
  await attendre(5200)
  r = await lea.joueur({ action: 'quiz', reponses: BONNES })
  ok(r.status === 200 && r.data.quiz.bonnes === N && r.data.quiz.gagne === (N - 2) * 20, `sans faute → seules les ${N - 2} nouvelles questions rapportent (+${r.data.quiz && r.data.quiz.gagne})`)
  const xpQuiz = N * 20
  ok(r.data.joueur.xp === xpQuiz && r.data.joueur.niveau.nom === joueurNiveau(xpQuiz), `XP = ${xpQuiz}, niveau ${r.data.joueur.niveau.nom}`)
  await attendre(5200)
  r = await lea.joueur({ action: 'quiz', reponses: BONNES })
  ok(r.status === 200 && r.data.quiz.gagne === 0 && r.data.joueur.xp === xpQuiz, 'quiz rejoué : 0 XP (pas de farming)')
  ok(r.data.joueur.stats.quiz_bonnes === N && r.data.joueur.stats.quiz_total === N && r.data.joueur.stats.quiz_parties === 3, `meilleur quiz ${N}/${N}, 3 quiz joués`)
  // parcours par catégorie : null = question hors parcours
  await attendre(5200)
  r = await lea.joueur({ action: 'quiz', reponses: BONNES.map(() => null) })
  ok(r.status === 422, `parcours vide (que des null) → 422 (${r.status})`)
  const partiel = BONNES.map((a, k) => (k < 5 ? a : null))
  r = await lea.joueur({ action: 'quiz', reponses: partiel })
  ok(r.status === 200 && r.data.quiz.bonnes === 5 && r.data.quiz.total === 5 && r.data.quiz.gagne === 0, `parcours partiel 5/5 → corrigé sur 5, 0 XP déjà acquise (${r.status})`)
  ok(r.data.joueur.stats.quiz_total === N && r.data.joueur.stats.quiz_parties === 4, 'parcours partiel : meilleur quiz complet inchangé')

  /* ================= 6. XP fin de jeu (verrou.php) ================= */
  console.log('6. XP escape game')
  r = await partie(lea, 'Léa')
  ok(r.status === 201 && r.data.xp && r.data.xp.gagne === 500 && r.data.xp.bonus === 200, `partie terminée, top 10 → +300 +200 = ${r.data && r.data.xp && r.data.xp.gagne} XP (${r.status})`)
  ok(r.data.xp.total === xpQuiz + 500, `total ${r.data.xp.total} (quiz + jeu)`)
  r = await lea.joueur()
  ok(r.data.joueur.xp === xpQuiz + 500 && r.data.joueur.stats.parties === 1 && r.data.joueur.stats.meilleur_jeu >= 120000, `espace à jour au rechargement : ${r.data.joueur.xp} XP, 1 partie, meilleur ${Math.round(r.data.joueur.stats.meilleur_jeu / 1000)} s`)
  ok(r.data.joueur.historique[0].type === 'jeu' && r.data.joueur.historique[0].xp === 500, 'historique : partie en tête')
  ok(r.data.joueur.niveau.nom === joueurNiveau(xpQuiz + 500), `niveau ${r.data.joueur.niveau.nom} cohérent avec ${xpQuiz + 500} XP`)
  r = await lea.verrou({ action: 'fin', pseudo: 'Léa' })
  ok(r.status === 409, `même partie inscrite deux fois → 409, pas de double XP (${r.status})`)
  r = await partie(lea, 'Léa')
  ok(r.status === 201 && r.data.xp && r.data.xp.gagne === 0, `2e partie < 10 min → comptée, 0 XP (${r.data && r.data.xp && r.data.xp.gagne})`)
  const sansCompte = new Client()
  r = await partie(sansCompte, 'Anonyme')
  ok(r.status === 201 && r.data.xp === null, `partie sans compte connecté → score inscrit, xp:null (${r.status})`)
  resetRL()

  /* ================= 7. rate-limit ================= */
  console.log('7. limites de débit')
  const brute = new Client()
  for (let k = 0; k < 5; k++) await brute.joueur({ action: 'connexion', pseudo: 'Léa Aube', mdp: 'essai ' + k })
  r = await brute.joueur({ action: 'connexion', pseudo: 'Léa Aube', mdp: MDP })
  ok(r.status === 429 && Number(r.headers.get('retry-after')) > 0, `6e tentative sur un pseudo après 5 échecs → 429 + Retry-After, même avec le bon mot de passe (${r.status})`)
  resetRL()
  let codes = []
  for (let k = 0; k < 11; k++) codes.push((await brute.joueur({ action: 'connexion', pseudo: 'p' + k, mdp: 'x' })).status)
  ok(codes.slice(0, 10).every((c) => c === 401) && codes[10] === 429, `11e connexion/min depuis une IP → 429 (${codes.join(',')})`)
  resetRL()

  /* ================= 8. cli.php ================= */
  console.log('8. cli.php page=joueurs')
  r = await anon.req('cli.php?page=joueurs')
  ok(r.status === 200 && r.texte.includes('Léa Aube') && r.texte.includes('Classement XP') && !r.texte.includes('lea@example.org'), 'classement terminal : pseudo + XP, jamais l\'e-mail')

  /* ================= 9. navigateur ================= */
  console.log('9. parcours navigateur')
  const browser = await chromium.launch()
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' })
    const page = await ctx.newPage()
    const erreurs = []
    page.on('pageerror', (e) => erreurs.push(e.message))
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()) })

    await page.goto(BASE + 'espace.html')
    await page.waitForURL(/connexion\.html\?retour=espace/, { timeout: 5000 }).catch(() => {})
    ok(/connexion\.html/.test(page.url()), 'espace sans compte → redirection douce vers connexion.html')

    await page.click('.cx-mode[data-mode="inscription"]')
    ok(await page.isVisible('#cx-email'), 'bascule inscription : champ e-mail visible')
    await page.fill('#cx-pseudo', 'ab')
    await page.fill('#cx-mdp', 'court')
    await page.locator('#cx-pseudo').blur()
    ok((await page.textContent('#cx-pseudo-aide')).includes('3 à 30'), 'validation inline du pseudo au départ du champ')
    await page.click('#cx-envoyer')
    ok(await page.getAttribute('#cx-mdp', 'aria-invalid') === 'true', 'mot de passe trop court signalé avant envoi')
    await page.fill('#cx-pseudo', 'Léa Aube')
    await page.fill('#cx-mdp', MDP)
    await page.click('#cx-envoyer')
    await page.waitForSelector('#cx-pseudo-aide.est-erreur', { timeout: 4000 }).catch(() => {})
    ok((await page.textContent('#cx-pseudo-aide')).includes('déjà pris'), 'pseudo déjà pris : erreur serveur sur le champ')
    await page.fill('#cx-pseudo', 'Noé')
    await page.click('#cx-envoyer')
    await page.waitForURL(/espace\.html/, { timeout: 5000 }).catch(() => {})
    ok(/espace\.html/.test(page.url()), 'inscription → espace.html')
    await page.waitForSelector('#es-contenu:not([hidden])', { timeout: 5000 }).catch(() => {})
    ok((await page.textContent('#es-titre')).includes('Noé'), 'espace : « Bonjour, Noé. »')
    ok((await page.textContent('#es-rang')) === 'Nuit', 'carte profil : rang Nuit')
    ok((await page.textContent('.barre-compte')).includes('Noé'), 'barre : pseudo à la place de « Espace »')

    await page.goto(BASE + 'quiz.html')
    // 5 bonnes réponses exactement (les autres fausses) : 100 XP = pile le seuil « Veille »
    for (let k = 0; k < N; k++) {
      await page.click(`#q-options .quiz-opt >> nth=${k < 5 ? QUIZ[k].a : (QUIZ[k].a + 1) % QUIZ[k].opts.length}`)
      await page.click('#q-next')
    }
    await page.waitForSelector('#quiz-xp:not([hidden])', { timeout: 5000 }).catch(() => {})
    const xpTxt = await page.textContent('#quiz-xp')
    ok(xpTxt.includes(`+${5 * 20} XP`), `fin du quiz : « ${xpTxt.trim()} »`)
    await page.goto(BASE + 'espace.html')
    await page.waitForSelector('#es-contenu:not([hidden])', { timeout: 5000 }).catch(() => {})
    await page.waitForFunction((v) => document.getElementById('es-xp').textContent.replace(/\s/g, '') === String(v), 5 * 20, { timeout: 3000 }).catch(() => {})
    ok((await page.textContent('#es-xp')).replace(/\s/g, '') === String(5 * 20), `espace rechargé : ${5 * 20} XP`)
    ok((await page.$$('.es-palier')).length === 6, '6 paliers affichés')
    ok((await page.$$('#es-histo .es-ligne')).length >= 2, 'historique récent rempli')
    // 100 XP = pile le seuil « Veille » : barre à 0, prochain seuil 250
    const suivant = await page.textContent('#es-suivant')
    ok(suivant.includes('150') && suivant.includes('Lueur') && await page.getAttribute('#es-barre', 'aria-valuenow') === '0', `seuil exact : « ${suivant} »`)

    await page.click('#es-deconnexion')
    await page.waitForURL(/connexion\.html/, { timeout: 5000 }).catch(() => {})
    ok(/connexion\.html/.test(page.url()) && !(await page.textContent('.barre-compte')).includes('Noé'), 'déconnexion → connexion.html, barre neutre')
    ok(erreurs.length === 0, `aucune erreur console (${erreurs.join(' | ')})`)

    // mobile L11 : pas de débordement horizontal, champs ≥ 16 px
    const mob = await browser.newContext({ viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' })
    const m = await mob.newPage()
    for (const p of ['connexion.html', 'connexion.html?mode=inscription']) {
      await m.goto(BASE + p)
      const d = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, fs: [...document.querySelectorAll('input')].map((i) => parseFloat(getComputedStyle(i).fontSize)) }))
      ok(d.sw <= d.w && d.fs.every((f) => f >= 16), `mobile ${p} : pas de débordement (${d.sw}/${d.w}), champs ≥ 16 px (${d.fs.join(',')})`)
    }
    const mc = new Client()
    await mc.joueur({ action: 'inscription', pseudo: 'Un pseudo assez long pour voir', mdp: MDP })
    await mc.joueur({ action: 'quiz', reponses: BONNES.map((a, k) => (k < 2 ? a : (a + 1) % QUIZ[k].opts.length)) })   // 40 XP → 40 % du palier Nuit
    await mob.addCookies([{ name: 'aube_joueur', value: mc.jar.aube_joueur, url: BASE + 'api/' }])
    await m.goto(BASE + 'espace.html')
    await m.waitForSelector('#es-contenu:not([hidden])', { timeout: 5000 }).catch(() => {})
    const d = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth }))
    ok(d.sw <= d.w, `mobile espace (pseudo de 30 car.) : pas de débordement (${d.sw}/${d.w})`)
    await m.waitForTimeout(1500)   // ressort terminé
    const sc = await m.evaluate(() => getComputedStyle(document.getElementById('es-barre-remplie')).transform)
    ok(/^matrix\(0\.4,/.test(sc), `barre d'XP à 40 % après le ressort (${sc})`)
    resetRL()

    // reduced-motion : barre posée sans transition
    const rm = await browser.newContext({ reducedMotion: 'reduce', serviceWorkers: 'block' })
    await rm.addCookies([{ name: 'aube_joueur', value: mc.jar.aube_joueur, url: BASE + 'api/' }])
    const pr = await rm.newPage()
    await pr.goto(BASE + 'espace.html')
    await pr.waitForSelector('#es-contenu:not([hidden])', { timeout: 5000 }).catch(() => {})
    ok(await pr.evaluate(() => getComputedStyle(document.getElementById('es-barre-remplie')).transitionDuration) === '0s', 'prefers-reduced-motion : barre sans animation')
  } finally { await browser.close() }
} catch (e) {
  console.error(e); echecs++
} finally {
  arreter()
}

function joueurNiveau(xp) { return [[1400, 'Lever'], [900, 'Aube'], [500, 'Aurore'], [250, 'Lueur'], [100, 'Veille'], [0, 'Nuit']].find(([s]) => xp >= s)[1] }

console.log(`\n${total - echecs}/${total} tests OK`)
process.exit(echecs ? 1 : 0)
