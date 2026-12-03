import { defineConfig } from 'vite'
import { resolve, basename } from 'node:path'
import { readFileSync, existsSync } from 'node:fs'
import { CONFIG } from './src/config.js'
import { rendrePage } from './src/lib/rendu.js'

// AUBE — Nuit de l'Info 2026 · site multi-pages
// base './' → build déployable n'importe où ; cible finale : https://aremond.ovh/ndi2026/
// (racine). Chemins relatifs partout : api/…, data/… servis par le backend PHP voisin.
const PAGES = ['index', 'jeu', 'quiz', 'boutique', 'a-propos', 'mentions-legales', 'jury']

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

export default defineConfig({
  base: './',
  root: '.',
  plugins: [aubeContenu()],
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
