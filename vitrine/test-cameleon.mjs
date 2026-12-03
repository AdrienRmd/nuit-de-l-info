/* Test Caméléon N2 (attendus Decathlon niveau 2) : guide des tailles
   chaussette (pointure + séances → taille + lots) et vélo (taille → cadre
   + cintre), bloc Seconde vie sur les deux fiches, FR ↔ EN, mobile 390 px
   (saisie ≥ 16 px, pas de débordement). Captures : ../shots-pivot/cameleon-*.png
   Usage : npm run build && node test-cameleon.mjs (vite preview :8092). */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const PORT = 8092, BASE = `http://127.0.0.1:${PORT}/`
const SHOTS = new URL('../shots-pivot/', import.meta.url).pathname
const srv = spawn(new URL('./node_modules/.bin/vite', import.meta.url).pathname, ['preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore' })
let ok = 0, ko = 0
const verif = (c, m) => { c ? ok++ : ko++; console.log(`${c ? 'OK' : 'KO'} ${m}`) }
try {
  for (let k = 0; k < 40; k++) { try { await fetch(BASE); break } catch { await new Promise((r) => setTimeout(r, 250)) } }
  const browser = await chromium.launch()
  for (const [nom, vp] of [['desktop', { width: 1280, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    const p = await browser.newPage({ viewport: vp, reducedMotion: 'reduce' })
    const erreurs = []; p.on('pageerror', (e) => erreurs.push(e.message))
    await p.goto(BASE + 'boutique.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(400)
    const g = p.locator('#produit-root .guide')
    const rep = () => g.locator('.guide-reponse').innerText()
    verif(await g.count() === 1, `${nom} chaussette : guide présent`)
    verif(/pointure/i.test(await rep()), `${nom} chaussette : invite avant saisie`)
    const fs = await g.locator('input[type=number]').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    verif(fs >= 16, `${nom} : saisie ${fs}px ≥ 16`)
    await g.locator('input[type=number]').fill('42')
    verif(/Taille 39–42/.test(await rep()) && /haut de la taille/.test(await rep()), `${nom} chaussette 42 → 39–42 + alerte limite haute`)
    await g.locator('input[type=number]').fill('40.5')
    verif(/Taille 39–42/.test(await rep()) && !/haut de la taille/.test(await rep()), `${nom} chaussette 40,5 → 39–42`)
    await g.locator('.guide-pilule').nth(2).click()
    verif(/Deux lots/.test(await rep()), `${nom} chaussette 4+ séances → deux lots`)
    await g.locator('input[type=number]').fill('12')
    verif(/27 au 46/.test(await rep()), `${nom} chaussette hors grille → message`)
    await g.locator('input[type=number]').fill('44')
    verif(await p.locator('#produit-root .seconde-vie li').count() === 3, `${nom} chaussette : seconde vie (3 items)`)
    await p.locator('#produit-root .guide').scrollIntoViewIfNeeded(); await p.waitForTimeout(450)
    await p.screenshot({ path: `${SHOTS}cameleon-chaussette-${nom}.png` })
    await p.locator('#produit-root .seconde-vie').scrollIntoViewIfNeeded()
    await p.screenshot({ path: `${SHOTS}cameleon-secondevie-chaussette-${nom}.png` })
    // EN
    await p.evaluate(() => document.querySelector('[data-langue-choix="en"]')?.click())
    await p.waitForTimeout(200)
    verif(/Size 43–46/.test(await rep()) && /Second life/.test(await p.locator('#produit-root .seconde-vie h3').innerText()), `${nom} EN : réponse + seconde vie traduites`)
    await p.evaluate(() => document.querySelector('[data-langue-choix="fr"]')?.click())
    await p.waitForTimeout(200)
    // vélo
    await p.locator('#sw-velo').click(); await p.waitForTimeout(500)
    const gv = p.locator('#produit-root .guide[data-guide="velo"]')
    verif(await gv.count() === 1, `${nom} vélo : guide présent`)
    await gv.locator('input').fill('175')
    const rv = await gv.locator('.guide-reponse').innerText()
    verif(/Cadre M/.test(rv) && /440 mm/.test(rv), `${nom} vélo 175 → M, cintre 440 mm`)
    await gv.locator('input').fill('169')
    verif(/Cadre S/.test(await gv.locator('.guide-reponse').innerText()) && /Entre deux tailles/.test(await gv.locator('.guide-reponse').innerText()), `${nom} vélo 169 → S + entre deux tailles`)
    verif(await p.locator('#produit-root .seconde-vie li').count() === 3 && /Atelier/.test(await p.locator('#produit-root .seconde-vie').innerText()), `${nom} vélo : seconde vie (atelier)`)
    await gv.scrollIntoViewIfNeeded(); await p.waitForTimeout(450)
    await p.screenshot({ path: `${SHOTS}cameleon-velo-${nom}.png` })
    await p.locator('#produit-root .seconde-vie').scrollIntoViewIfNeeded()
    await p.screenshot({ path: `${SHOTS}cameleon-secondevie-velo-${nom}.png` })
    const deborde = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    verif(!deborde, `${nom} : pas de débordement horizontal`)
    verif(erreurs.length === 0, `${nom} : 0 erreur JS (${erreurs.join(' | ')})`)
    await p.close()
  }
  await browser.close()
} catch (e) { ko++; console.log('KO exception', e.message) } finally { srv.kill() }
console.log(ko ? `${ko} KO / ${ok} OK` : `${ok} tests OK`)
process.exit(ko ? 1 : 0)
