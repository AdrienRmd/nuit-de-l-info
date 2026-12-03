/* Captures Caméléon N3 (lecture épurée) : normal vs épuré, chaussette + vélo,
   desktop + mobile → ../shots-pivot/cameleon-n3-*.png (vite preview :8091). */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const PORT = 8091, BASE = `http://127.0.0.1:${PORT}/`
const SHOTS = new URL('../shots-pivot/', import.meta.url).pathname
const srv = spawn(new URL('./node_modules/.bin/vite', import.meta.url).pathname, ['preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore' })
try {
  for (let k = 0; k < 40; k++) { try { await fetch(BASE); break } catch { await new Promise((r) => setTimeout(r, 250)) } }
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
  for (const [nom, vp] of [['desktop', { width: 1280, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    for (const mode of ['normal', 'epure']) {
      const p = await b.newPage({ viewport: vp })
      if (mode === 'epure') await p.addInitScript(() => localStorage.setItem('aube.lecture-epuree', '1'))
      await p.goto(BASE + 'boutique.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(600)
      await p.screenshot({ path: `${SHOTS}cameleon-n3-tete-${mode}-${nom}.png` })
      for (const prod of ['chaussettes', 'velo']) {
        if (prod === 'velo') { await p.click('#sw-velo'); await p.waitForTimeout(700) }
        await p.locator('#produit-root .prod-info').scrollIntoViewIfNeeded(); await p.waitForTimeout(1500)
        await p.evaluate(() => scrollTo(0, document.getElementById('produit-root').offsetTop))
        await p.waitForTimeout(800)
        await p.screenshot({ path: `${SHOTS}cameleon-n3-${prod}-${mode}-${nom}.png` })
      }
      await p.close()
    }
  }
  await b.close()
} finally { srv.kill() }
