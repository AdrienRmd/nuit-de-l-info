import { defineConfig } from 'vite'

// Vitrine AUBE — Nuit de l'Info 2026
// base './' → build déployable n'importe où (ex : https://aremond.ovh/ndi2026/v2/)
export default defineConfig({
  base: './',
  root: '.',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020' // largement suffisant (rAF, WebGL, ES modules)
  },
  server: { port: 5180 }
})
