/* Test CSP navigateur rejouable : banc local servi par un Apache utilisateur (mod_php,
   mod_rewrite, mod_headers, AllowOverride All) => les en-têtes de site/.htaccess et
   admin/.htaccess s'appliquent comme en prod (php -S les ignore).
   Écoute securitypolicyviolation + erreurs console + exceptions sur les 10 pages + admin,
   en desktop et mobile. À relancer après tout ajout de script inline, d'image distante
   ou de fetch hors origine.
   Usage : npm run build && node test-csp.mjs   (prépare .banc via banc.sh --preparer,
   Apache sur 127.0.0.1:8096, aucun écrit hors vitrine/.banc). */
import { chromium, devices } from 'playwright'
import { spawn, execFileSync } from 'node:child_process'
import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs'

const ICI = new URL('.', import.meta.url).pathname
const BANC = ICI + '.banc', APA = BANC + '/apache'
const PORT = Number(process.env.AUBE_PORT) || 8096, BASE = `http://127.0.0.1:${PORT}/ndi2026/`
const ADMIN = { username: 'csp', password: 'banc-csp-local' }
const PAGES = ['index.html', 'a-propos.html', 'asso.html', 'boutique.html', 'connexion.html', 'espace.html',
  'jeu.html', 'jury.html', 'mentions-legales.html', 'quiz.html', 'traversee.html', 'cyber.html', 'stats.html', 'interdite.html', 'admin/']

// 1. banc : dist + backend copiés ; admin/.htaccess pointe sur un htpasswd de test
execFileSync(ICI + 'banc.sh', ['--preparer'], { stdio: 'inherit' })
mkdirSync(APA, { recursive: true })
const htAdmin = `${BANC}/ndi2026/admin/.htaccess`
writeFileSync(htAdmin, readFileSync(htAdmin, 'utf8').replace(/^AuthUserFile .*$/m, `AuthUserFile ${APA}/.htpasswd`))
execFileSync('htpasswd', ['-bcB', `${APA}/.htpasswd`, ADMIN.username, ADMIN.password], { stdio: 'ignore' })
const M = '/usr/lib/apache2/modules/'
const mods = ['mpm_prefork', 'authz_core', 'authz_host', 'authz_user', 'authn_core', 'authn_file', 'auth_basic',
  'mime', 'dir', 'rewrite', 'headers', 'env', 'setenvif']
  .filter((m) => existsSync(`${M}mod_${m}.so`)).map((m) => `LoadModule ${m}_module ${M}mod_${m}.so`)
writeFileSync(`${APA}/httpd.conf`, `ServerRoot ${APA}
ServerName 127.0.0.1
Listen 127.0.0.1:${PORT}
PidFile ${APA}/httpd.pid
Mutex file:${APA} default
ErrorLog ${APA}/error.log
LogLevel warn
${mods.join('\n')}
LoadModule php_module ${M}libphp8.3.so
StartServers 2
MinSpareServers 1
MaxSpareServers 4
TypesConfig /etc/mime.types
AddType application/javascript .mjs
AddDefaultCharset off
DocumentRoot ${BANC}
<Directory />
  AllowOverride None
  Require all denied
</Directory>
<Directory ${BANC}>
  AllowOverride All
  Require all granted
</Directory>
<FilesMatch "^\\.">
  Require all denied
</FilesMatch>
<FilesMatch "\\.php$">
  SetHandler application/x-httpd-php
</FilesMatch>
php_admin_value sys_temp_dir ${BANC}/tmp
php_admin_value session.save_path ${BANC}/tmp
php_admin_value error_log ${APA}/php.log
`)
const srv = spawn('/usr/sbin/apache2', ['-f', `${APA}/httpd.conf`, '-DFOREGROUND'], { stdio: ['ignore', 'ignore', 'inherit'], detached: true }) // groupe dédié : prefork tue son groupe à l'arrêt

let ok = 0, ko = 0
const verif = (c, m) => { c ? ok++ : ko++; console.log(`${c ? 'OK' : 'KO'} ${m}`) }
const VIEWS = { desktop: { viewport: { width: 1280, height: 900 } }, mobile: { ...devices['iPhone 13'], defaultBrowserType: undefined } }
delete VIEWS.mobile.defaultBrowserType

try {
  let pret = false
  for (let k = 0; k < 40 && !pret; k++) { try { await fetch(BASE); pret = true } catch { await new Promise((r) => setTimeout(r, 250)) } }
  if (!pret) throw new Error(`Apache du banc injoignable (voir ${APA}/error.log)`)

  // Le banc doit émettre la CSP du .htaccess (sinon le test ne prouverait rien)
  const h = await fetch(BASE + 'index.html', { headers: { Accept: 'text/html' } })
  const csp = h.headers.get('content-security-policy') || ''
  verif(/script-src 'self' 'sha256-/.test(csp), `en-tête CSP publique servie par le banc (${csp.slice(0, 60)}…)`)
  const ha = await fetch(BASE + 'admin/', { headers: { Authorization: 'Basic ' + Buffer.from(`${ADMIN.username}:${ADMIN.password}`).toString('base64') } })
  verif(ha.status === 200 && /frame-ancestors 'none'/.test(ha.headers.get('content-security-policy') || ''), `admin : 200 + CSP stricte PHP (${ha.status})`)
  verif((await fetch(BASE + 'admin/')).status === 401, 'admin sans identifiants : 401')
  // Conforme by design : compteur d'audience sous Apache (.htaccess réel)
  const pa = await fetch(BASE + 'api/audience.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"page":"jury"}' })
  verif(pa.status === 204, `audience : POST même origine → 204 (${pa.status})`)
  const sj = await fetch(BASE + 'api/stats.php')
  const sd = sj.ok ? await sj.json() : {}
  verif(sj.status === 200 && (sd.pages || []).some((x) => x.page === 'jury' && x.vues >= 1), `stats.php : 200 + vue jury lisible (${sj.status})`)
  verif((await fetch(BASE + 'data/.audience.json')).status === 403, 'data/.audience.json (agrégats bruts) : 403')

  const browser = await chromium.launch()
  for (const [vue, opts] of Object.entries(VIEWS)) {
    const ctx = await browser.newContext({ ...opts, httpCredentials: ADMIN })
    await ctx.addInitScript(() => {
      window.__csp = []
      document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(
        `${e.effectiveDirective} bloque ${e.blockedURI || '(inline)'} @${(e.sourceFile || '').split('/').pop()}:${e.lineNumber}`), true)
    })
    for (const page of PAGES) {
      const p = await ctx.newPage()
      const console_ = [], exc = [], horsOrigine = new Set()
      p.on('console', (m) => { if (m.type() === 'error') console_.push(m.text()) })
      p.on('pageerror', (e) => exc.push(e.message))
      p.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:')) horsOrigine.add(new URL(u).host) })
      const rep = await p.goto(BASE + page, { waitUntil: 'networkidle' })
      // défile toute la page (sections paresseuses, images, 3D) puis laisse les timers courir
      await p.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)) }
        scrollTo(0, 0)
      })
      await p.waitForTimeout(800)
      const viol = await p.evaluate(() => window.__csp)
      const cspConsole = console_.filter((t) => /Content Security Policy/i.test(t))
      const autres = console_.filter((t) => !/Content Security Policy/i.test(t))
      const nom = `${vue} ${page}`
      verif(rep && rep.status() === 200, `${nom} : HTTP ${rep && rep.status()}`)
      verif(viol.length === 0 && cspConsole.length === 0, `${nom} : 0 violation CSP${viol.length ? ' — ' + viol.join(' | ') : ''}${cspConsole.length ? ' — console: ' + cspConsole.join(' | ') : ''}`)
      verif(autres.length === 0 && exc.length === 0, `${nom} : 0 erreur console/JS${autres.length ? ' — ' + autres.join(' | ') : ''}${exc.length ? ' — exc: ' + exc.join(' | ') : ''}`)
      if (horsOrigine.size) console.log(`   info ${nom} : requêtes hors origine → ${[...horsOrigine].join(', ')}`)
      await p.close()
    }
    await ctx.close()
  }
  await browser.close()
} finally {
  srv.kill('SIGTERM')
  await new Promise((r) => srv.exitCode !== null ? r() : srv.once('exit', r))
}
console.log(`\n${ok} OK, ${ko} KO`)
process.exit(ko ? 1 : 0)
