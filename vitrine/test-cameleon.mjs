/* Test Caméléon N2 (attendus Decathlon niveau 2) : guide des tailles
   chaussette (pointure + séances → taille + lots) et vélo (taille → cadre
   + cintre), bloc Seconde vie sur les deux fiches, FR ↔ EN, mobile 390 px
   (saisie ≥ 16 px, pas de débordement). Captures : ../shots-pivot/cameleon-*.png
   + canevas marketing Decathlon (5 fiches : chaussettes, rs500, velo, grlvl,
   roller) : prix public, Avantages · Caractéristiques · Utilisation et
   entretien · Avis clients, guide propre à chaque fiche, produits similaires
   (2 liens internes, clic = changement de fiche), lien profond ?p=<id>, EN.
   + 5 produits UNIQUES : 5 visionneuses 3D distinctes (gabarit, empreinte
   géométrique, capture), bascule ×4 → 5 prix corrects FR/EN (initial barré,
   remise, prix à l'unité, relevé daté) même avec un JSON servi sans prix.
   Usage : npm run build && node test-cameleon.mjs (vite preview :8092, ou PORT=…). */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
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
      roller: { prix: /69,99\s€/, guide: ['34', /Modèle 32–35/], verbatims: 1 },
      // ajout 04/12 : 4 fiches sans guide des tailles (pas de gabarit de taille pertinent)
      tente: { prix: /109,99\s€/, verbatims: 3 },
      sac: { prix: /9,99\s€/, verbatims: 3 },
      ballon: { prix: /9,99\s€/, verbatims: 2 },
      montre: { prix: /139,99\s€/, verbatims: 1 }
    }
    verif(await p.locator('.seg:not(.seg--niveau) .seg-option').count() === 9, `${nom} : sélecteur à 9 produits`)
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
      if (F.guide) {
        await g.locator('input[type=number]').fill(F.guide[0])
        verif(F.guide[1].test(await g.locator('.guide-reponse').innerText()), `${nom} ${id} : guide ${F.guide[0]} → ${(await g.locator('.guide-reponse').innerText()).split('\n')[0]}`)
      }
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
  // lien profond ?p=roller : la fiche roller s'ouvre directement (photo en poster, 3D par-dessus si WebGL)
  {
    const p = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
    await p.goto(BASE + 'boutique.html?p=roller', { waitUntil: 'networkidle' }); await p.waitForTimeout(500)
    verif(await p.locator('#sw-roller').getAttribute('aria-pressed') === 'true' && /Swerve/.test(await p.locator('.prod-titre').innerText()), 'lien profond ?p=roller → fiche roller')
    verif(await p.locator('#produit-root .prod-media img').count() === 1, 'roller : photo présente (poster / repli de la 3D)')
    await p.screenshot({ path: `${SHOTS}cameleon-canevas-roller.png` })
    await p.close()
  }
  await browser.close()

  /* ---------- 5 produits UNIQUES : 5 visionneuses 3D distinctes + prix qui suit la bascule ----------
     WebGL logiciel (swiftshader) ; JSON servi simulé « ancien » (chaussettes + vélo SANS prix ni
     caractéristiques, comme la prod du 03/12) : les 5 fiches doivent quand même afficher LEUR prix. */
  const gl = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
  const PRIX = {
    fr: { chaussettes: ['3,99 €', null, null, '1,33 € la paire'], rs500: ['7,99 €', null, null, '2,67 € la paire'], velo: ['1 149,99 €', '1 349,99 €', '−15 %', null], grlvl: ['749,99 €', null, null, null], roller: ['69,99 €', '99,99 €', '−30 %', null] },
    en: { chaussettes: ['€3.99', null, null, '€1.33 per pair'], rs500: ['€7.99', null, null, '€2.67 per pair'], velo: ['€1,149.99', '€1,349.99', '−15%', null], grlvl: ['€749.99', null, null, null], roller: ['€69.99', '€99.99', '−30%', null] }
  }
  const MODELES = { chaussettes: 'chaussette-rs100', rs500: 'chaussette-rs500', velo: 'velo-apex', grlvl: 'velo-discover', roller: 'roller-swerve' }
  const norm = (x) => (x || '').replace(/[\u00a0\u202f]/g, ' ').trim()
  for (const reduit of [true, false]) {
    const ctx = await gl.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: reduit ? 'reduce' : 'no-preference', serviceWorkers: 'block' })
    const p = await ctx.newPage()
    const erreurs = []; p.on('pageerror', (e) => erreurs.push(e.message))
    const ancien = JSON.parse(readFileSync(new URL('../site/data/produits.json', import.meta.url), 'utf8'))
      .filter((x) => ['chaussettes', 'velo'].includes(x.id)).map(({ prix, caracteristiques, pastilles, ...x }) => x)
    await p.route('**/data/produits.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(ancien) }))
    await p.goto(BASE + 'boutique.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(400)
    const mode = reduit ? 'reduced-motion' : 'animé'
    const vues = {}, textes = {}
    for (const id of Object.keys(MODELES)) {   // chaussettes → rs500 → velo → grlvl → roller : 4 bascules
      if (id !== 'chaussettes') await p.locator('#sw-' + id).click()
      await p.waitForTimeout(reduit ? 150 : 450)
      await p.locator('#produit-root .prod-media').scrollIntoViewIfNeeded()
      const pret = await p.waitForSelector('#produit-root .vue3d-pret', { timeout: 10000 }).then(() => true, () => false)
      const v = await p.evaluate(() => { const c = document.querySelector('#produit-root .vue3d'); return c && { modele: c.dataset.modele, empreinte: c.dataset.empreinte, teinte: c.dataset.teinte } })
      verif(pret && v && v.modele === MODELES[id], `${mode} ${id} : visionneuse 3D ${v && v.modele} (${v && v.empreinte}, teinte #${v && v.teinte})`)
      if (v) vues[id] = { ...v, image: (await p.locator('#produit-root .vue3d').screenshot()).toString('base64') }
      textes[id] = await p.evaluate(() => ['.prod-titre', '#c-avantages', '#c-caracteristiques', '#c-usage', '.prod-media img'].map((s) => {
        const e = document.querySelector('#produit-root ' + s); return e ? (e.alt ?? e.textContent).trim() : '' }))
      if (reduit) await p.locator('#produit-root .vue3d').screenshot({ path: `${SHOTS}unique-3d-${id}.png` })
      for (const langue of ['fr', 'en']) {
        if (langue === 'en') { await p.evaluate(() => document.querySelector('[data-langue-choix="en"]')?.click()); await p.waitForTimeout(250) }
        const [val, init, rem, unit] = PRIX[langue][id]
        const lu = await p.evaluate(() => {
          const q = (s) => document.querySelector('#produit-root ' + s)?.textContent || null
          return { val: q('.prix-actuel'), init: document.querySelector('#produit-root .prix-initial')?.lastChild?.textContent || null, rem: q('.prix-remise'), unit: q('.prix-unite'), releve: q('.prix-releve') }
        })
        const ok = norm(lu.val) === val && norm(lu.init) === (init || '') && norm(lu.rem) === (rem || '') && (unit ? norm(lu.unit).includes(unit) : !lu.unit) &&
          (langue === 'fr' ? /relevé le 3 décembre 2026/ : /checked on 3 December 2026/).test(norm(lu.releve))
        verif(ok, `${mode} ${langue.toUpperCase()} ${id} : prix ${norm(lu.val)}${lu.init ? ' (au lieu de ' + norm(lu.init) + ' ' + norm(lu.rem) + ')' : ''}${lu.unit ? ' · ' + norm(lu.unit) : ''} · ${norm(lu.releve)}`)
        if (langue === 'en') { await p.evaluate(() => document.querySelector('[data-langue-choix="fr"]')?.click()); await p.waitForTimeout(250) }
      }
      // le modèle EN est bien re-monté sur la même fiche après l'aller-retour de langue
    }
    const ids = Object.keys(vues)
    const distincts = (k) => new Set(ids.map((i) => vues[i][k])).size
    verif(ids.length === 5 && distincts('modele') === 5, `${mode} : 5 gabarits 3D distincts (${ids.map((i) => vues[i].modele).join(', ')})`)
    verif(ids.length === 5 && distincts('empreinte') === 5, `${mode} : 5 empreintes géométriques distinctes (${ids.map((i) => vues[i].empreinte).join(' · ')})`)
    verif(ids.length === 5 && distincts('image') === 5, `${mode} : 5 rendus visuellement différents (captures deux à deux ≠)`)
    for (const [k, lib] of [[0, 'titres'], [1, 'avantages'], [2, 'caractéristiques'], [3, 'utilisation/entretien'], [4, 'textes alternatifs photo']]) {
      verif(new Set(Object.values(textes).map((x) => x[k])).size === 5 && Object.values(textes).every((x) => x[k]), `${mode} : 5 fiches aux ${lib} propres`)
    }
    // la recoloration reste PAR produit : RS 100 (4 coloris) recolorée, puis retour → coloris par défaut de la fiche
    await p.locator('#sw-chaussettes').click(); await p.waitForTimeout(reduit ? 150 : 450)
    await p.waitForSelector('#produit-root .vue3d-pret', { timeout: 10000 }).catch(() => {})
    const t0 = await p.evaluate(() => document.querySelector('#produit-root .vue3d')?.dataset.teinte)
    await p.locator('#produit-root .pastille').nth(1).click(); await p.waitForTimeout(300)
    const t1 = await p.evaluate(() => document.querySelector('#produit-root .vue3d')?.dataset.teinte)
    await p.locator('#sw-rs500').click(); await p.waitForTimeout(reduit ? 150 : 450)
    await p.waitForSelector('#produit-root .vue3d-pret', { timeout: 10000 }).catch(() => {})
    const t2 = await p.evaluate(() => document.querySelector('#produit-root .vue3d')?.dataset.teinte)
    verif(t0 && t1 && t0 !== t1 && t2 === vues.rs500.teinte, `${mode} : caméléon par produit (RS 100 #${t0} → #${t1}, RS 500 garde #${t2})`)
    verif(await p.locator('canvas.vue3d-canvas').count() === 1, `${mode} : un seul canvas WebGL dans la page`)
    verif(erreurs.length === 0, `${mode} : 0 erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }
  await gl.close()
} catch (e) { ko++; console.log('KO exception', e.message) } finally { srv.kill() }
console.log(ko ? `${ko} KO / ${ok} OK` : `${ok} tests OK`)
process.exit(ko ? 1 : 0)
