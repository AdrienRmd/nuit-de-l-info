import { defineConfig } from 'vite'
import { resolve, basename } from 'node:path'
import { readFileSync, existsSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { CONFIG } from './src/config.js'
import { rendrePage } from './src/lib/rendu.js'

// AUBE — Nuit de l'Info 2026 · site multi-pages
// base './' → build déployable n'importe où ; cible finale : https://aremond.ovh/ndi2026/
// (racine). Chemins relatifs partout : api/…, data/… servis par le backend PHP voisin.
const PAGES = ['index', 'jeu', 'quiz', 'boutique', 'a-propos', 'mentions-legales', 'jury', 'traversee', 'connexion', 'espace', 'cyber', 'stats', 'asso', 'interdite', 'confirmation-don']

// Plugin maison : rend les textes de CONFIG dans le HTML au build
// (barre, pied, {{pages.x.y}}) → premier écran lisible sans JS.
function aubeContenu() {
  return {
    name: 'aube-contenu',
    transformIndexHtml: { order: 'pre', handler: (html, ctx) => rendrePage(html, CONFIG, basename(ctx.filename || '')) },
    // l'og:image (générée par `npm run og`) doit exister et faire 1200×630
    buildStart() { verifierOgImage(this) }
  }
}

function verifierOgImage(ctx) {
  const f = resolve(import.meta.dirname, 'public', CONFIG.meta.og.image)
  if (!existsSync(f)) ctx.error(`og-image absente : ${f} — lancer « npm run og »`)
  const b = readFileSync(f)
  // PNG : signature + IHDR (largeur/hauteur en big-endian aux octets 16 et 20)
  const png = b.readUInt32BE(0) === 0x89504e47
  if (!png || b.readUInt32BE(16) !== 1200 || b.readUInt32BE(20) !== 630) ctx.error(`og-image invalide (PNG 1200×630 attendu) : ${f}`)
}

/* Plugin maison : service worker (défi Getlink). Après l'écriture du dist,
   src/sw/sw.js devient dist/sw.js avec :
   • la liste de pré-cache (pages HTML + assets JS/CSS/polices du build + visuels produits/*.webp) ;
   • une VERSION de cache = empreinte (sha256) du modèle + de ces fichiers :
     chaque build qui change quoi que ce soit change la version → l'ancien
     cache est purgé à l'activation. Build identique → même version. */
const SW_MODELE = resolve(import.meta.dirname, 'src/sw/sw.js')
function lister(dir, pref = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? lister(resolve(dir, d.name), pref + d.name + '/') : [pref + d.name])
}
function aubeServiceWorker() {
  let outDir = ''
  let echec = false
  return {
    name: 'aube-service-worker',
    apply: 'build',
    configResolved(c) { outDir = resolve(c.root, c.build.outDir) },
    buildEnd(err) { echec = !!err },
    closeBundle() {
      if (echec) return   // build raté : ne pas écrire un sw.js dans un dist périmé
      const modele = readFileSync(SW_MODELE, 'utf8')
      const JV = "const VERSION = '__AUBE_VERSION__'", JP = 'const PRECACHE = __AUBE_PRECACHE__'
      if (!modele.includes(JV) || !modele.includes(JP)) this.error(`sw.js : lignes « ${JV} » / « ${JP} » absentes du modèle`)
      const fichiers = lister(outDir)
        .filter((f) => /^[^/]+\.html$/.test(f) || /^assets\/[^/]+\.(js|css|woff2)$/.test(f) || /^produits\/[^/]+\.webp$/.test(f))
        .sort()
      if (!fichiers.includes('index.html')) this.error('sw.js : dist/index.html absent')
      const h = createHash('sha256').update(modele)
      for (const f of fichiers) h.update(f).update(readFileSync(resolve(outDir, f)))
      const version = h.digest('hex').slice(0, 12)
      const sw = modele.replace(JV, `const VERSION = '${version}'`).replace(JP, `const PRECACHE = ${JSON.stringify(fichiers)}`)
      writeFileSync(resolve(outDir, 'sw.js'), sw)
      console.log(`[aube] sw.js : cache aube-${version}, ${fichiers.length} fichiers pré-cachés`)
    }
  }
}

export default defineConfig({
  base: './',
  root: '.',
  plugins: [aubeContenu(), aubeServiceWorker()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020',
    // three.js seul pèse ~550 kB (import * as THREE dans 2 sections) ; il est
    // isolé dans son propre chunk, chargé APRÈS le premier écran (import
    // dynamique, src/main.js) et uniquement sur la vitrine.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      input: Object.fromEntries(PAGES.map((p) => [p, resolve(import.meta.dirname, `${p}.html`)]))
    }
  },
  server: { port: 5180 }
})
