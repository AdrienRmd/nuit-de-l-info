import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { CONFIG } from './src/config.js'
import { rendrePage } from './src/lib/rendu.js'

// AUBE — Nuit de l'Info 2026 · site multi-pages
// base './' → build déployable n'importe où ; cible finale : https://aremond.ovh/ndi2026/
// (racine). Chemins relatifs partout : api/…, data/… servis par le backend PHP voisin.
const PAGES = ['index', 'jeu', 'quiz', 'boutique', 'a-propos', 'mentions-legales']

// Plugin maison : rend les textes de CONFIG dans le HTML au build
// (barre, pied, {{pages.x.y}}) → premier écran lisible sans JS.
function aubeContenu() {
  return {
    name: 'aube-contenu',
    transformIndexHtml: { order: 'pre', handler: (html) => rendrePage(html, CONFIG) }
  }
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
