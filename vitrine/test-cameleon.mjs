/* Test Caméléon N2 (attendus Decathlon niveau 2) : guide des tailles
   chaussette (pointure + séances → taille + lots) et vélo (taille → cadre
   + cintre), bloc Seconde vie sur les deux fiches, FR ↔ EN, mobile 390 px
   (saisie ≥ 16 px, pas de débordement). Captures : ../shots-pivot/cameleon-*.png
   + canevas marketing Decathlon (5 fiches : chaussettes, rs500, velo, grlvl,
   roller) : prix public, Avantages · Caractéristiques · Utilisation et
   entretien · Avis clients, guide propre à chaque fiche, produits similaires
   (2 liens internes, clic = changement de fiche), lien profond ?p=<id>, EN.
   Usage : npm run build && node test-cameleon.mjs (vite preview :8092, ou PORT=…). */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const PORT = Number(process.env.PORT) || 8092, BASE = `http://127.0.0.1:${PORT}/`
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

    // ---------- canevas marketing : 5 fiches ----------
    const FICHES = {
      chaussettes: { prix: /3,99\s€/, guide: ['42', /Taille 39–42/] },
      rs500: { prix: /7,99\s€/, guide: ['44', /Taille 43–46/], verbatims: 3 },
      velo: { prix: /1\s149,99\s€/, guide: ['175', /Cadre M/] },
      grlvl: { prix: /749,99\s€/, guide: ['166', /Cadre S/], verbatims: 3 },
      roller: { prix: /69,99\s€/, guide: ['34', /Modèle 32–35/], verbatims: 1 }
    }
    verif(await p.locator('.seg:not(.seg--niveau) .seg-option').count() === 5, `${nom} : sélecteur à 5 produits`)
    for (const [id, F] of Object.entries(FICHES)) {
      await p.locator('#sw-' + id).click(); await p.waitForTimeout(450)
      verif(await p.locator('#sw-' + id).getAttribute('aria-pressed') === 'true', `${nom} ${id} : bouton actif`)
      verif(F.prix.test(await p.locator('#produit-root .prix-actuel').innerText()), `${nom} ${id} : prix ${await p.locator('#produit-root .prix-actuel').innerText()}`)
      const titres = await p.locator('#produit-root .canevas-titre').allInnerTexts()
      verif(titres.join('|').toLowerCase() === 'avantages|caractéristiques|utilisation et entretien|avis clients', `${nom} ${id} : canevas ${titres.join(' · ')}`)
      verif(await p.locator('#produit-root #c-avantages :is(.prod-benefices li, .specs tr)').count() >= 2 && await p.locator('#produit-root .avantages-pastilles li').count() === 4, `${nom} ${id} : avantages + 4 pastilles`)
      verif(await p.locator('#produit-root #c-caracteristiques tr').count() >= 6, `${nom} ${id} : caractéristiques`)
      verif(await p.locator('#produit-root #c-usage .seconde-vie li').count() === 3, `${nom} ${id} : utilisation et entretien + seconde vie`)
      if (F.verbatims) verif(await p.locator('#produit-root .verbatim').count() === F.verbatims && await p.locator('#produit-root .repartition li').count() === 5, `${nom} ${id} : ${F.verbatims} verbatim(s) réel(s) + répartition`)
      const g = p.locator('#produit-root .guide')
      await g.locator('input[type=number]').fill(F.guide[0])
      verif(F.guide[1].test(await g.locator('.guide-reponse').innerText()), `${nom} ${id} : guide ${F.guide[0]} → ${(await g.locator('.guide-reponse').innerText()).split('\n')[0]}`)
      const sim = p.locator('#produit-root .sim-carte')
      verif(await sim.count() === 2, `${nom} ${id} : 2 produits similaires`)
      verif(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nom} ${id} : pas de débordement`)
    }
    // cross-sell : le lien change la fiche sur place (et l'URL)
    const cible = await p.locator('#produit-root .sim-carte').first().getAttribute('data-produit')
    await p.locator('#produit-root .sim-carte').first().click(); await p.waitForTimeout(700)
    verif(await p.locator('#sw-' + cible).getAttribute('aria-pressed') === 'true' && p.url().includes('p=' + cible), `${nom} : clic similaire → fiche ${cible} (${p.url().split('/').pop()})`)
    await p.locator('#produit-root #c-avis').scrollIntoViewIfNeeded(); await p.waitForTimeout(300)
    await p.screenshot({ path: `${SHOTS}cameleon-canevas-avis-${nom}.png` })
    // EN : canevas et similaires traduits
    await p.evaluate(() => document.querySelector('[data-langue-choix="en"]')?.click()); await p.waitForTimeout(250)
    const titresEn = await p.locator('#produit-root .canevas-titre').allInnerTexts()
    verif(titresEn.join('|').toLowerCase() === 'benefits|specifications|use and care|customer reviews', `${nom} EN : canevas ${titresEn.join(' · ')}`)
    verif(/Similar products/i.test(await p.locator('#produit-root .similaires h3').innerText()) && !/Vélo|Chaussettes/.test(await p.locator('#produit-root .similaires').innerText()), `${nom} EN : similaires en anglais`)
    verif(/€/.test(await p.locator('#produit-root .prix-actuel').innerText()) && /checked on 3 December 2026/.test(await p.locator('#produit-root .prix-releve').innerText()), `${nom} EN : prix + relevé`)
    await p.evaluate(() => document.querySelector('[data-langue-choix="fr"]')?.click()); await p.waitForTimeout(200)
    verif(erreurs.length === 0, `${nom} : 0 erreur JS (${erreurs.join(' | ')})`)
    await p.close()
  }
  // lien profond ?p=roller : la fiche roller s'ouvre directement, photo seule (pas de 3D)
  {
    const p = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
    await p.goto(BASE + 'boutique.html?p=roller', { waitUntil: 'networkidle' }); await p.waitForTimeout(500)
    verif(await p.locator('#sw-roller').getAttribute('aria-pressed') === 'true' && /Swerve/.test(await p.locator('.prod-titre').innerText()), 'lien profond ?p=roller → fiche roller')
    verif(await p.locator('#produit-root .vue3d').count() === 0 && await p.locator('#produit-root .prod-media img').count() === 1, 'roller : photo seule (pas de modèle 3D)')
    await p.screenshot({ path: `${SHOTS}cameleon-canevas-roller.png` })
    await p.close()
  }
  await browser.close()
} catch (e) { ko++; console.log('KO exception', e.message) } finally { srv.kill() }
console.log(ko ? `${ko} KO / ${ok} OK` : `${ok} tests OK`)
process.exit(ko ? 1 : 0)
