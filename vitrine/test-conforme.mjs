// Défi « Conforme by design » : bandeau d'audience (consentement), compteur
// maison (api/audience.php → api/stats.php), boutons de partage, mentions FR/EN.
// Banc autonome : ./banc.sh --preparer + php -S 127.0.0.1:$PORT (défaut 8191 ;
// 8094/8097 réservés). Données copiées : site/data du dépôt jamais touché.
// Usage : npm run build && node test-conforme.mjs [--captures]   — sortie 1 si échec.
import { spawn, execFileSync } from 'node:child_process'
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const ICI = new URL('.', import.meta.url).pathname
const PORT = Number(process.env.PORT || 8191)
const BASE = `http://127.0.0.1:${PORT}/ndi2026/`
const DATA = ICI + '.banc/ndi2026/data/'
const CAPTURES = process.argv.includes('--captures')
let echecs = 0, total = 0
const ok = (cond, msg) => { total++; console.log((cond ? '  OK ' : '  KO ') + msg); if (!cond) echecs++ }
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

execFileSync(ICI + 'banc.sh', ['--preparer'], { stdio: 'inherit' })
const php = spawn('php', ['-d', `sys_temp_dir=${ICI}.banc/tmp`, '-S', `127.0.0.1:${PORT}`, '-t', ICI + '.banc'], { stdio: 'ignore' })
process.on('exit', () => { try { php.kill() } catch { /* */ } })
for (let k = 0; k < 50; k++) { try { await fetch(BASE + 'api/stats.php'); break } catch { await attendre(100) } }
const stats = async () => (await fetch(BASE + 'api/stats.php')).json()
const vues = (s, page) => (s.pages.find((p) => p.page === page) || {}).vues || 0

/* ---------- 1. API ---------- */
console.log('API')
{
  const s0 = await stats()
  ok(s0.total === 0 && Array.isArray(s0.pages) && Array.isArray(s0.jours), 'stats.php : JSON public, vide au départ')
  const rg = await fetch(BASE + 'api/audience.php')
  ok(rg.status === 405, 'audience.php GET → 405')
  const post = (body, headers = {}) => fetch(BASE + 'api/audience.php', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body })
  ok((await post('{"page":"inconnue"}')).status === 400, 'page hors liste → 400')
  ok((await post('{"page":"jeu"}', { 'Content-Type': 'text/plain' })).status === 415, 'Content-Type non JSON → 415')
  ok((await post('{"page":"jeu"}', { Origin: 'https://evil.example' })).status === 403, 'autre origine → 403')
  ok((await post('{"page":"jeu"}', { 'Sec-Fetch-Site': 'cross-site' })).status === 403, 'Sec-Fetch-Site cross-site → 403')
  const r = await post('{"page":"jeu"}')
  ok(r.status === 204 && !r.headers.get('set-cookie'), 'POST valide → 204, aucun cookie posé')
  const s1 = await stats()
  ok(vues(s1, 'jeu') === 1 && s1.aujourdhui.total === 1, 'la vue apparaît dans stats.php (jeu = 1)')
  const brut = readFileSync(DATA + '.audience.json', 'utf8')
  ok(!/\d+\.\d+\.\d+\.\d+|ip|agent|referer|cookie|session/i.test(brut), 'fichier d\'audience : aucune IP / UA / référent / cookie')
  ok(Object.keys(JSON.parse(brut)).sort().join() === 'depuis,jours,v', 'fichier d\'audience : uniquement {v, depuis, jours}')
  // php -S ignore .htaccess : le refus de data/.* se vérifie sous Apache (test-csp.mjs)
  console.log('  -- data/.audience.json : refus vérifié par test:csp (banc Apache, .htaccess réel)')
}

/* ---------- 2. Navigateur ---------- */
const nav = await chromium.launch()
async function contexte(opts = {}) {
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 860 }, serviceWorkers: 'block', ...opts })
  const p = await ctx.newPage()
  p.envois = []
  p.horsOrigine = new Set()
  p.on('request', (q) => {
    const u = q.url()
    if (u.includes('api/audience.php')) p.envois.push(u)
    if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:')) p.horsOrigine.add(new URL(u).host)
  })
  return { ctx, p }
}
const visible = (p) => p.evaluate(() => { const b = document.getElementById('aud-bandeau'); return !!b && !b.hidden && getComputedStyle(b).display !== 'none' })

console.log('Bandeau : refus')
{
  const { ctx, p } = await contexte()
  await p.goto(BASE + 'index.html', { waitUntil: 'networkidle' })
  ok(await visible(p), '1er chargement : bandeau visible')
  ok(p.envois.length === 0, 'aucune requête de mesure AVANT le choix')
  const [a, r] = await Promise.all(['#aud-accepter', '#aud-refuser'].map((s) => p.locator(s).boundingBox()))
  ok(a && r && Math.abs(a.width - r.width) < 1 && Math.abs(a.height - r.height) < 1, `Accepter et Refuser : même taille (${a && a.width.toFixed(0)}×${a && a.height.toFixed(0)} / ${r && r.width.toFixed(0)}×${r && r.height.toFixed(0)})`)
  const st = await p.evaluate(() => ['#aud-accepter', '#aud-refuser'].map((s) => { const c = getComputedStyle(document.querySelector(s)); return [c.backgroundColor, c.color, c.fontSize, c.fontWeight, c.borderRadius].join('|') }))
  ok(st[0] === st[1], 'Accepter et Refuser : même style (fond, couleur, police)')
  ok(await p.evaluate(() => document.activeElement === document.body || !document.activeElement.closest('#aud-bandeau')), 'pas de vol de focus au chargement')
  if (CAPTURES) await p.screenshot({ path: ICI + '../docs/conforme/captures/bandeau-desktop.png' })
  await p.click('#aud-refuser')
  ok(!(await visible(p)), 'Refuser : 1 clic, bandeau fermé')
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('aube.audience')).c)) === 'non', 'choix « non » mémorisé localement')
  await p.goto(BASE + 'jeu.html', { waitUntil: 'networkidle' })
  await p.reload({ waitUntil: 'networkidle' })
  ok(!(await visible(p)) && p.envois.length === 0, 'refus : plus de bandeau, ZÉRO requête de mesure sur 3 pages')
  ok(p.horsOrigine.size === 0, `aucune requête hors origine (${[...p.horsOrigine].join(', ') || 'aucune'})`)
  // retrait / changement aussi simple : lien du pied
  await p.click('#aud-gerer')
  ok(await visible(p), 'pied « Mesure d\'audience : votre choix » rouvre le bandeau')
  ok((await p.textContent('#aud-etat')).includes('refusé'), 'le bandeau rouvert affiche le choix actuel')
  const avant = vues(await stats(), 'jeu')
  await p.click('#aud-accepter')
  await attendre(400)
  ok(p.envois.length === 1 && vues(await stats(), 'jeu') === avant + 1, 'Accepter → la page courante est comptée tout de suite')
  await ctx.close()
}

console.log('Visite témoin du jury')
{
  const { ctx, p } = await contexte()
  await p.goto(BASE + 'quiz.html', { waitUntil: 'networkidle' })
  await p.click('#aud-accepter')
  await attendre(300)
  await p.goto(BASE + 'boutique.html', { waitUntil: 'networkidle' })
  ok(!(await visible(p)), 'choix accepté : plus de bandeau ensuite')
  const s = await stats()
  ok(vues(s, 'quiz') === 1 && vues(s, 'boutique') === 1, 'quiz et boutique visibles dans stats.php')
  await p.goto(BASE + 'stats.html', { waitUntil: 'networkidle' })
  await p.waitForFunction(() => document.getElementById('aud-total').textContent !== '–')
  const total = (await stats()).total
  ok((await p.textContent('#aud-total')).replace(/\D/g, '') === String(total), `stats.html affiche le total (${total}), sa propre vue comprise`)
  ok((await p.locator('#aud-pages tr').count()) >= 4, 'stats.html : table par page remplie')
  ok((await p.textContent('#aud-choix-stats')).includes('accepté'), 'stats.html : rappelle le choix du visiteur')
  if (CAPTURES) await p.screenshot({ path: ICI + '../docs/conforme/captures/stats.png', fullPage: true })
  // FR → EN
  await p.click('[data-langue-choix="en"]')
  await attendre(200)
  ok((await p.textContent('h1')).startsWith('What we count'), 'stats.html en anglais')
  await p.click('#aud-gerer')
  ok((await p.textContent('#aud-refuser')) === 'Decline' && (await p.textContent('#aud-accepter')) === 'Accept', 'bandeau en anglais (Accept / Decline)')
  ok((await p.textContent('#aud-etat')).includes('accepted'), 'état du choix en anglais')
  await p.click('#aud-refuser')
  await p.goto(BASE + 'jeu.html', { waitUntil: 'networkidle' })
  const n = p.envois.length
  await p.goto(BASE + 'quiz.html', { waitUntil: 'networkidle' })
  ok(p.envois.length === n, 'retrait du consentement : plus aucun comptage')
  await ctx.close()
}

console.log('Expiration du choix (6 mois)')
{
  const { ctx, p } = await contexte()
  await p.goto(BASE + 'a-propos.html')
  await p.evaluate(() => localStorage.setItem('aube.audience', JSON.stringify({ c: 'oui', t: Date.now() - 200 * 864e5 })))
  await p.reload({ waitUntil: 'networkidle' })
  ok(await visible(p) && p.envois.length === 0, 'choix de plus de 6 mois : redemandé, rien compté')
  await ctx.close()
}

console.log('Partage')
for (const page of ['index.html', 'jeu.html']) {
  const { ctx, p } = await contexte()
  await p.goto(BASE + page, { waitUntil: 'networkidle' })
  const liens = await p.$$eval('.partage a', (as) => as.map((a) => ({ h: new URL(a.href).host, t: a.target, r: a.rel, u: decodeURIComponent(a.href) })))
  const hotes = new Set(liens.map((l) => l.h))
  ok(hotes.size >= 2, `${page} : ${hotes.size} réseaux (${[...hotes].join(', ')})`)
  ok(liens.every((l) => l.t === '_blank' && l.r.includes('noopener')), `${page} : target _blank + rel noopener`)
  ok(liens.every((l) => l.u.includes('https://aremond.ovh/ndi2026/' + (page === 'index.html' ? '' : page))), `${page} : URL absolue de la page partagée`)
  ok(p.horsOrigine.size === 0, `${page} : aucun réseau contacté avant clic`)
  await p.click('[data-langue-choix="en"]')
  ok((await p.textContent('.partage-titre')) === 'Share this page', `${page} : partage en anglais`)
  if (CAPTURES && page === 'jeu.html') { await p.click('#aud-refuser'); await p.locator('.partage').screenshot({ path: ICI + '../docs/conforme/captures/partage.png' }) }
  await ctx.close()
}

console.log('Mentions / confidentialité')
{
  const { ctx, p } = await contexte()
  await p.goto(BASE + 'mentions-legales.html', { waitUntil: 'networkidle' })
  ok(await p.isVisible('#audience'), 'ancre #audience (lien « En savoir plus » du bandeau)')
  const fr = await p.textContent('main')
  for (const m of ['OVH SAS', 'Gravelines', 'aube_joueur', 'bcrypt', '13 mois', '4 mars 2027', 'LinkedIn', 'CNIL']) ok(fr.includes(m), `mentions FR : « ${m} »`)
  await p.click('[data-langue-choix="en"]')
  const en = await p.textContent('main')
  ok(en.includes('Player accounts') && en.includes('13 months') && !en.includes('Comptes joueurs'), 'mentions entièrement en anglais')
  await ctx.close()
}

console.log('Mobile 375 px')
{
  const { ctx, p } = await contexte({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true })
  await p.goto(BASE + 'jeu.html', { waitUntil: 'networkidle' })
  const m = await p.evaluate(() => {
    const b = document.getElementById('aud-bandeau').getBoundingClientRect()
    const n = document.querySelector('.barre-nav').getBoundingClientRect()
    return { deb: document.documentElement.scrollWidth - innerWidth, gauche: b.left, droite: innerWidth - b.right, chevauche: b.bottom > n.top && b.top < n.bottom }
  })
  ok(m.deb <= 0 && m.gauche >= 0 && m.droite >= 0, 'bandeau dans l\'écran, aucun débordement horizontal')
  ok(!m.chevauche, 'bandeau au-dessus de la barre d\'onglets (pas de chevauchement)')
  if (CAPTURES) await p.screenshot({ path: ICI + '../docs/conforme/captures/bandeau-mobile.png' })
  await ctx.close()
}

await nav.close()
console.log(`\n${total - echecs}/${total} vérifications OK`)
process.exit(echecs ? 1 : 0)
