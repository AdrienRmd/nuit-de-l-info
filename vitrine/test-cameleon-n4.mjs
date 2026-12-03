/* Test Caméléon N4 (attendus Decathlon niveau 4 bonus) : lecture adaptée
   au niveau (bascule #niv-debutant / #niv-expert, défaut proposé par le
   moteur, choix persisté) + tri intelligent des avis (filtres note / vécu
   terrain / niveau / thème, ordre par utilité, raisons affichées), FR ↔ EN,
   clavier, mobile 390 px, reduced-motion. Captures : ../shots-pivot/n4-*.png
   Usage : npm run build && node test-cameleon-n4.mjs (vite preview :8097). */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const PORT = 8097, BASE = `http://127.0.0.1:${PORT}/`
const SHOTS = new URL('../shots-pivot/', import.meta.url).pathname
const srv = spawn(new URL('./node_modules/.bin/vite', import.meta.url).pathname, ['preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore' })
let ok = 0, ko = 0
const verif = (c, m) => { c ? ok++ : ko++; console.log(`${c ? 'OK' : 'KO'} ${m}`) }
const attendre = (p, ms = 350) => p.waitForTimeout(ms)
try {
  for (let k = 0; k < 40; k++) { try { await fetch(BASE); break } catch { await new Promise((r) => setTimeout(r, 250)) } }
  const browser = await chromium.launch()
  for (const [nom, vp, rm] of [['desktop', { width: 1280, height: 900 }, 'no-preference'], ['mobile', { width: 390, height: 844 }, 'reduce']]) {
    const ctx = await browser.newContext({ viewport: vp, reducedMotion: rm })
    const p = await ctx.newPage()
    const erreurs = []; p.on('pageerror', (e) => erreurs.push(e.message))
    await p.goto(BASE + 'boutique.html', { waitUntil: 'networkidle' }); await attendre(p, 500)
    const reg = (r) => p.locator(`#niv-bloc .niv-registre[data-registre="${r}"]`)
    const visible = async (r) => !(await reg(r).evaluate((e) => e.hidden))
    const liste = () => p.locator('#tri-liste .avis')
    const auteurs = () => p.locator('#tri-liste .avis .avis-qui strong').allInnerTexts()

    /* ---- 1. niveau : défaut proposé par le moteur ---- */
    verif(await p.locator('#niv-debutant').getAttribute('aria-pressed') === 'true' && await visible('debutant') && !(await visible('expert')), `${nom} chaussette : registre débutant proposé par défaut`)
    verif(/proposée d.après le produit/.test(await p.locator('#niv-source').innerText()), `${nom} : source « proposée d'après le produit »`)
    await p.locator('#sw-velo').click(); await attendre(p, 600)
    verif(await p.locator('#niv-expert').getAttribute('aria-pressed') === 'true' && await visible('expert'), `${nom} vélo : registre expert proposé (produit confirmé)`)
    verif(/1×12/.test(await reg('expert').innerText()) && /160 mm/.test(await reg('expert').innerText()), `${nom} vélo expert : données techniques (1×12, 160 mm)`)

    /* ---- 2. bascule : clic, persistance, clavier, focus conservé ---- */
    await p.locator('#niv-debutant').click(); await attendre(p)
    verif(await visible('debutant') && /partout/.test(await reg('debutant').innerText()), `${nom} vélo → débutant : phrases vulgarisées`)
    verif(await p.evaluate(() => localStorage.getItem('aube.niveau')) === 'debutant', `${nom} : choix persisté (localStorage aube.niveau)`)
    verif(/votre choix/.test(await p.locator('#niv-source').innerText()), `${nom} : source « votre choix »`)
    await p.locator('#sw-chaussettes').click(); await attendre(p, 600)
    verif(await visible('debutant'), `${nom} chaussette : le choix débutant suit le produit`)
    await p.locator('#niv-expert').focus(); await p.keyboard.press('Enter'); await attendre(p)
    verif(await visible('expert') && /79 % coton|79 % coton/.test(await reg('expert').innerText()), `${nom} clavier → expert chaussette (composition détaillée)`)
    verif(await p.evaluate(() => document.activeElement?.id) === 'niv-expert', `${nom} : focus conservé sur la bascule`)
    await p.reload({ waitUntil: 'networkidle' }); await attendre(p, 500)
    verif(await p.locator('#niv-expert').getAttribute('aria-pressed') === 'true' && await visible('expert'), `${nom} rechargement : expert conservé`)
    await p.locator('#niv-bloc').scrollIntoViewIfNeeded(); await attendre(p, 450)
    await p.screenshot({ path: `${SHOTS}n4-niveau-expert-chaussette-${nom}.png` })
    await p.locator('#niv-debutant').click(); await attendre(p, 450)
    await p.locator('#niv-bloc').scrollIntoViewIfNeeded()
    await p.screenshot({ path: `${SHOTS}n4-niveau-debutant-chaussette-${nom}.png` })

    /* ---- 3. avis : tri par utilité, raisons, filtres ---- */
    verif(await liste().count() === 8, `${nom} chaussette : 8 avis`)
    let a = await auteurs()
    verif(a.indexOf('Camille') < a.indexOf('Hugo') && a.at(-1) !== 'Camille' && ['Hugo', 'Nadia'].includes(a.at(-1)), `${nom} utilité : avis vécu (Camille) devant « Top » (Hugo/Nadia en queue) [${a.join(',')}]`)
    verif(/Vécu terrain/i.test(await liste().first().locator('.avis-raisons').innerText()), `${nom} : 1er avis justifié (raison « vécu terrain »)`)
    // le niveau du lecteur change le classement (bonus « votre niveau »)
    const scoreDeb = await p.locator('#tri-liste .avis', { hasText: 'Camille' }).locator('.avis-score').innerText()
    await p.locator('#niv-expert').click(); await attendre(p)
    const scoreExp = await p.locator('#tri-liste .avis', { hasText: 'Camille' }).locator('.avis-score').innerText()
    verif(scoreDeb !== scoreExp, `${nom} : score de Camille dépend du niveau (${scoreDeb} → ${scoreExp})`)
    a = await auteurs()
    verif(a[0] === 'Inès', `${nom} expert : avis confirmé nuancé en tête (${a[0]})`)
    await p.locator('#tri-terrain').click(); await attendre(p)
    verif(await liste().count() === 4 && await p.locator('#tri-terrain').getAttribute('aria-pressed') === 'true', `${nom} filtre vécu terrain → 4 avis`)
    await p.locator('#tri-note [data-note="5"]').click(); await attendre(p)
    verif(await liste().count() === 1 && (await auteurs())[0] === 'Camille', `${nom} terrain + 5 ★ → Camille seule`)
    await p.locator('#tri-niveau').click(); await attendre(p)
    verif(await liste().count() === 0 && await p.locator('#tri-vide').isVisible(), `${nom} filtres incompatibles → message + réinitialiser`)
    await p.locator('#tri-reinit').click(); await attendre(p)
    verif(await liste().count() === 8 && await p.locator('#tri-terrain').getAttribute('aria-pressed') === 'false', `${nom} réinitialiser → 8 avis`)
    await p.locator('#tri-themes [data-theme="taille"]').click(); await attendre(p)
    verif(await liste().count() === 1 && (await auteurs())[0] === 'Thomas', `${nom} thème taille → Thomas`)
    await p.locator('#tri-themes [data-theme="taille"]').click(); await attendre(p)
    await p.locator('#tri-ordre').selectOption('basse'); await attendre(p)
    verif((await auteurs())[0] === 'Thomas', `${nom} ordre notes basses → Thomas (2 ★) en tête`)
    await p.locator('#tri-ordre').selectOption('recents'); await attendre(p)
    a = await auteurs()
    verif(['Hugo', 'Nadia'].includes(a[0]) && a.at(-1) === 'Sofia', `${nom} ordre récents → nov. 2026 en tête, déc. 2025 en queue`)
    await p.locator('#tri-ordre').selectOption('utilite'); await attendre(p)
    const fsSel = await p.locator('#tri-ordre').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    verif(fsSel >= 16, `${nom} : select ${fsSel}px ≥ 16`)
    await p.locator('#tri-bloc').scrollIntoViewIfNeeded(); await attendre(p, 450)
    await p.screenshot({ path: `${SHOTS}n4-avis-chaussette-${nom}.png`, fullPage: false })

    /* ---- 4. vélo : thèmes du produit ---- */
    await p.locator('#sw-velo').click(); await attendre(p, 600)
    verif(await liste().count() === 8 && await p.locator('#tri-themes [data-theme="freinage"]').count() === 1, `${nom} vélo : 8 avis + thème freinage`)
    a = await auteurs()
    verif(a[0] === 'Claire' && a.at(-1) !== 'Claire', `${nom} vélo expert : Claire (bikepacking, nuancé) en tête`)
    await p.locator('#tri-bloc .tri').scrollIntoViewIfNeeded(); await attendre(p, 450)
    await p.screenshot({ path: `${SHOTS}n4-avis-velo-${nom}.png` })

    /* ---- 5. EN ---- */
    await p.evaluate(() => document.querySelector('[data-langue-choix="en"]')?.click()); await attendre(p)
    verif(await p.locator('#niv-expert').innerText() === 'Expert' && await p.locator('#niv-debutant').innerText() === 'Beginner', `${nom} EN : bascule Beginner / Expert`)
    verif(/Expert sheet/i.test(await reg('expert').innerText()) && /Drivetrain/.test(await reg('expert').innerText()), `${nom} EN : fiche expert traduite`)
    verif(/your choice/.test(await p.locator('#niv-source').innerText()), `${nom} EN : source traduite`)
    verif(/bikepacking in the Vercors/.test(await liste().first().innerText()) && /Real-world use/i.test(await liste().first().locator('.avis-raisons').innerText()), `${nom} EN : avis + raisons traduits`)
    verif(/of 8 reviews, sorted by usefulness/.test(await p.locator('#tri-compte').innerText()), `${nom} EN : compte traduit`)
    verif(await p.locator('#tri-niveau').innerText() === 'Experienced reviews' && /Braking/.test(await p.locator('#tri-themes').innerText()), `${nom} EN : filtres traduits`)
    await p.locator('#niv-debutant').click(); await attendre(p)
    verif(/rides everywhere/.test(await reg('debutant').innerText()), `${nom} EN : registre débutant traduit`)
    await p.locator('#niv-bloc').scrollIntoViewIfNeeded(); await attendre(p, 450)
    await p.screenshot({ path: `${SHOTS}n4-niveau-debutant-velo-en-${nom}.png` })
    await p.evaluate(() => document.querySelector('[data-langue-choix="fr"]')?.click()); await attendre(p)
    verif(/partout/.test(await reg('debutant').innerText()) && /classés par utilité/.test(await p.locator('#tri-compte').innerText()), `${nom} retour FR`)

    /* ---- 6. lecture épurée (N3) cohabite ---- */
    await p.locator('#lecture-epuree').click(); await attendre(p)
    await p.locator('#niv-expert').click(); await attendre(p)
    verif(await visible('expert'), `${nom} lecture épurée + bascule expert`)
    await p.locator('#lecture-epuree').click(); await attendre(p)

    const deborde = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    verif(!deborde, `${nom} : pas de débordement horizontal`)
    verif(erreurs.length === 0, `${nom} : 0 erreur JS (${erreurs.join(' | ')})`)
    await ctx.close()
  }
  await browser.close()
} catch (e) { ko++; console.log('KO exception', e.message) } finally { srv.kill() }
console.log(ko ? `${ko} KO / ${ok} OK` : `${ok} tests OK`)
process.exit(ko ? 1 : 0)
