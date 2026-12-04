/* Test visuels produits locaux (boucle 5) : la boutique sert public/produits/*.webp
   (0 requête vers contents.mediadecathlon.com), repli distant si le local manque,
   URL inconnue (admin) laissée distante. Le distant est simulé (aucun réseau).
   Usage : npm run build && node test-images-produits.mjs (sert dist/ via vite preview). */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
const PORT = 8379, BASE = `http://127.0.0.1:${PORT}/`
const srv = spawn(new URL('./node_modules/.bin/vite', import.meta.url).pathname, ['preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore' })
const STUB = readFileSync(new URL('./public/produits/velo-1.webp', import.meta.url))
let ok = 0, ko = 0
const verif = (c, m) => { c ? ok++ : ko++; console.log(`${c ? 'OK' : 'KO'} ${m}`) }
// [0] = visuel principal, puis les vignettes du sélecteur (ordre fixe)
const etat = (p) => p.evaluate(() => ['#produit-root .prod-media img', '#img-chaussettes', '#img-velo']
  .map((q) => document.querySelector(q)).filter(Boolean)
  .map((i) => ({ src: i.getAttribute('src'), w: i.naturalWidth, repli: i.dataset.distant || '' })))
try {
  for (let k = 0; k < 40; k++) { try { await fetch(BASE); break } catch { await new Promise((r) => setTimeout(r, 250)) } }
  const browser = await chromium.launch()
  const neuve = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' })
    const p = await ctx.newPage(); p.erreurs = []; p.distants = []
    p.on('pageerror', (e) => p.erreurs.push(e.message))
    await p.route('**/contents.mediadecathlon.com/**', (r) => { p.distants.push(r.request().url()); r.fulfill({ contentType: 'image/webp', body: STUB }) })
    if (opts.sansLocal) await p.route('**/produits/*.webp', (r) => r.fulfill({ status: 404, body: '' }))
    if (opts.json) await p.route('**/data/produits.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(opts.json) }))
    return p
  }
  const charge = async (p) => { await p.goto(BASE + 'boutique.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(600) }

  // 1. nominal : tout en local, rien de distant
  let p = await neuve(); await charge(p)
  let e = await etat(p)
  verif(e.length === 3 && e.every((i) => /^produits\/[a-z]+-\d\.webp$/.test(i.src) && i.w > 0), `nominal : 3 visuels locaux chargés (${e.map((i) => i.src + ':' + i.w).join(' ')})`)
  verif(p.distants.length === 0, `nominal : 0 requête mediadecathlon (${p.distants.length})`)
  verif(p.erreurs.length === 0, `nominal : 0 erreur JS ${p.erreurs.join(' | ')}`)
  await p.screenshot({ path: '../shots-pivot/boutique-images-locales-chaussettes.png' })
  await p.click('#sw-velo'); await p.waitForTimeout(700)
  e = await etat(p)
  verif(/^produits\/velo-1\.webp$/.test(e[0].src) && e[0].w > 0 && p.distants.length === 0, 'vélo : visuel local, 0 distant')
  await p.screenshot({ path: '../shots-pivot/boutique-images-locales-velo.png' })
  await p.context().close()

  // 2. repli : fichiers locaux absents → URL distante, une seule tentative
  p = await neuve({ sansLocal: true }); await charge(p)
  e = await etat(p)
  verif(e.every((i) => /^https:\/\/contents\.mediadecathlon\.com\//.test(i.src) && i.w > 0 && !i.repli), `repli : 3 visuels basculés sur le distant et chargés`)
  verif(p.erreurs.length === 0, 'repli : 0 erreur JS')
  await p.context().close()

  // 3. admin : image inconnue → laissée distante (pas de data-distant)
  const base = JSON.parse(readFileSync(new URL('../site/data/produits.json', import.meta.url)))
  base[0].images = ['https://contents.mediadecathlon.com/p999/k$inconnue/picture.jpg']
  p = await neuve({ json: base }); await charge(p)
  e = await etat(p)
  verif(e[0].src === base[0].images[0] && !e[0].repli && e[0].w > 0, 'admin : URL inconnue conservée distante')
  verif(p.erreurs.length === 0, 'admin : 0 erreur JS')
  await browser.close()
} finally { srv.kill() }
console.log(`\n${ok} OK, ${ko} KO`)
process.exit(ko ? 1 : 0)
