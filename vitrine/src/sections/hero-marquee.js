/* ============================================================
   SECTION 2 — Bandeau typographique géant (noir & blanc brumeux)
   ------------------------------------------------------------
   Trois couches, de l'arrière vers l'avant :
     1. Paysage : collines SVG générées par une SOMME DE SINUS
        (périodiques → défilement infini sans couture) + brume
        dessinée une fois dans un <canvas> par BRUIT DE VALEUR (fBm).
     2. Bandeau : le mot config.marque répété, deux copies côte à
        côte, translateX bouclé MODULO la largeur d'une copie.
     3. Coins : quatre textes techniques (config.coins).
   La vitesse du bandeau suit la VÉLOCITÉ du scroll Lenis, lissée
   par un lerp indépendant du nombre d'images par seconde.
   Principes Apple appliqués : retour visuel dès pointer-down
   (on « retient » le bandeau), suivi 1:1 au glisser, passage de
   vitesse au relâcher (pas de couture), interruptible à tout instant,
   reduced-motion = scène statique.
   ============================================================ */
import { texte } from '../lib/langue.js'
import '../styles/hero-marquee.css' // Vite injecte la feuille (index.html ne la lie pas)

/* Libellés du bouton pause : config.js n'en fournit pas encore.
   On lit d'abord config.libelles.{pause,lecture} ; ces valeurs de
   repli ne servent que tant que la clé manque (cf. RAPPORT-marquee.md). */
const LIBELLES_REPLI = { pause: 'Mettre le bandeau en pause', lecture: 'Relancer le bandeau' }

/* ---------- réglages du mouvement (unités : pixels/seconde) ---------- */
const VITESSE_BASE = 42        // dérive au repos, sans scroll
const GAIN_SCROLL = 1.1        // 1 px de scroll/s → 1,1 px de bandeau/s
const VITESSE_MAX = 2600       // plafond (sinon illisible sur un grand coup de molette)
const LERP = 0.08              // fraction du chemin parcourue par image à 60 fps (spec)
const SEUIL_GLISSER = 10       // px avant de décider « glisser horizontal » (hystérésis Apple)
const INCLINAISON_MAX = 6      // degrés de skewX à vitesse max (« flou de bougé » suggéré)

export function initMarquee(el, ctx) {
  const cfg = ctx.config || {}
  const gsap = ctx.gsap
  const reduit = !!ctx.reduit
  const mobile = !!ctx.mobile
  const marque = String(cfg.marque ?? '')
  const separateur = String(cfg.separateur ?? '')
  const nbLignes = Math.max(1, Math.min(3, Math.round(Number(cfg.lignes) || 1)))
  const coins = cfg.coins || {}
  const libelles = { ...LIBELLES_REPLI, ...(cfg.libelles || {}) }
  // aria-label selon l'état, dans la langue courante ; data-ta-aria-label → relu à la bascule FR | EN
  const etiqueter = (b, cle) => {
    const v = cfg.libelles && cfg.libelles[cle] ? texte(`marquee.libelles.${cle}`) : libelles[cle]
    if (cfg.libelles && cfg.libelles[cle]) b.setAttribute('data-ta-aria-label', `marquee.libelles.${cle}`)
    b.setAttribute('aria-label', v)
  }

  el.classList.add('mq')
  if (reduit) el.classList.add('mq--reduit')
  el.textContent = '' // le shell est vide : on construit tout ici

  /* ============================================================
     1. PAYSAGE
     ============================================================ */
  const scene = creer('div', 'mq-scene')
  scene.setAttribute('aria-hidden', 'true') // pur décor
  el.appendChild(scene)

  /* Générateur pseudo-aléatoire « à graine » (mulberry32) : mêmes
     collines à chaque visite, mais pas dessinées à la main. */
  const alea = mulberry32(2026)

  /* Couches de collines, de la plus lointaine (1) à la plus proche (4).
     PERSPECTIVE ATMOSPHÉRIQUE : plus une colline est loin, plus il y a
     d'air (de brume) entre elle et nous → elle paraît plus claire et
     moins contrastée. Les teintes sont dans le CSS (.mq-colline--N).
     PARALLAXE : la vitesse apparente d'un objet est ∝ 1 / distance,
     donc les couches proches dérivent plus vite (facteur `parallaxe`). */
  const COUCHES = [
    { niveau: 0.52, amplitude: 0.09, harmoniques: [1, 2, 3, 5], parallaxe: 0.18 },
    { niveau: 0.62, amplitude: 0.08, harmoniques: [1, 2, 4, 7], parallaxe: 0.32 },
    { niveau: 0.74, amplitude: 0.07, harmoniques: [2, 3, 5, 9], parallaxe: 0.55 },
    { niveau: 0.86, amplitude: 0.06, harmoniques: [2, 4, 6, 11], parallaxe: 0.9 }
  ]
  const PERIODE = 1000 // largeur d'UNE période dans le viewBox SVG
  const HAUTEUR = 600

  /* Chaque élément animé de la scène : { noeud, phase ∈ [0,1), parallaxe } */
  const couchesAnimees = []
  const rgbBrume = lireRgb(el, '--brume-claire', [245, 245, 242])

  COUCHES.forEach((c, i) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('class', `mq-couche mq-colline mq-colline--${i + 1}`)
    // Le SVG contient 2 périodes et fait 200 % de large : décaler de 50 %
    // revient à décaler d'exactement une période → raccord invisible.
    svg.setAttribute('viewBox', `0 0 ${PERIODE * 2} ${HAUTEUR}`)
    svg.setAttribute('preserveAspectRatio', 'none')
    const chemin = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    chemin.setAttribute('d', cheminColline(alea, c, PERIODE, HAUTEUR, mobile ? 16 : 8))
    svg.appendChild(chemin)
    scene.appendChild(svg)
    couchesAnimees.push({ noeud: svg, phase: alea(), parallaxe: c.parallaxe })

    // Une nappe de brume entre la 2e et la 3e colline, une autre devant tout.
    if (i === 1 || i === 3) {
      const devant = i === 3
      const toile = textureBrume({
        periode: mobile ? 192 : 384,
        hauteur: mobile ? 72 : 128,
        octaves: mobile ? 3 : 4,
        alea,
        rgb: rgbBrume,
        opaciteMax: devant ? 0.34 : 0.42,
        centre: devant ? 0.88 : 0.66,   // hauteur (0 = haut, 1 = bas) où la brume est la plus dense
        etalement: devant ? 0.16 : 0.2
      })
      toile.className = `mq-couche mq-brume${devant ? ' mq-brume--devant' : ''}`
      // cadre immobile porteur du masque (le canvas, lui, défile dedans)
      const cadre = creer('div', 'mq-brume-cadre')
      cadre.appendChild(toile)
      scene.appendChild(cadre)
      couchesAnimees.push({ noeud: toile, phase: alea(), parallaxe: devant ? 1.25 : 0.42 })
    }
  })

  /* ============================================================
     2. BANDEAU (marquee)
     ============================================================ */
  // Pour les lecteurs d'écran : le mot UNE seule fois (les copies sont décoratives).
  const titre = creer('h2', 'mq-titre-lecteur')
  titre.textContent = marque
  el.appendChild(titre)

  const zone = creer('div', 'mq-zone apparait')
  zone.setAttribute('aria-hidden', 'true')
  el.appendChild(zone)

  /* Une « ligne » = bande > piste > 2 copies > n unités « MOT ✦ ».
     `sens` alterne si config.lignes > 1 (une ligne sur deux à contre-sens). */
  const lignes = []
  for (let i = 0; i < nbLignes; i++) {
    const bande = creer('div', 'mq-bande')
    const piste = creer('div', 'mq-piste')
    const copies = [creer('div', 'mq-copie'), creer('div', 'mq-copie')]
    copies.forEach((cp) => { cp.appendChild(unite(marque, separateur)); piste.appendChild(cp) })
    bande.appendChild(piste)
    zone.appendChild(bande)
    lignes.push({ bande, piste, copies, nbUnites: 1, largeur: 0, x: 0, sens: i % 2 === 0 ? 1 : -1 })
  }

  /* ============================================================
     3. COINS techniques
     ============================================================ */
  const POSITIONS = [['hautGauche', 'hg'], ['hautDroite', 'hd'], ['basGauche', 'bg'], ['basDroite', 'bd']]
  const blocCoins = []
  for (const [cle, abr] of POSITIONS) {
    if (!coins[cle]) continue
    const p = creer('p', `mq-coin mq-coin--${abr} apparait`)
    p.textContent = coins[cle]
    p.dataset.t = `marquee.coins.${cle}`   // bascule FR | EN
    el.appendChild(p)
    blocCoins.push(p)
  }

  /* Bouton pause (WCAG 2.2.2 : tout contenu qui bouge > 5 s doit pouvoir
     être arrêté). Vrai <button>, aria-pressed, icône dessinée en CSS. */
  let enPause = false
  let bouton = null
  if (!reduit) {
    bouton = creer('button', 'mq-pause')
    bouton.type = 'button'
    bouton.setAttribute('aria-pressed', 'false')
    etiqueter(bouton, 'pause')
    bouton.appendChild(creer('span', 'mq-pause-icone'))
    el.appendChild(bouton)
  }

  /* ============================================================
     MESURES (au chargement, au redimensionnement, polices prêtes)
     ============================================================ */
  let largeurScene = el.clientWidth || innerWidth

  function mesurer() {
    largeurScene = el.clientWidth || innerWidth
    for (const L of lignes) {
      const u = L.copies[0].firstElementChild
      const largeurUnite = u ? u.offsetWidth : 0
      if (!largeurUnite) continue
      // Chaque copie doit couvrir au moins l'écran : sinon, quand la 1re
      // copie sort à gauche, un trou apparaît avant que la 2e n'arrive.
      const n = Math.ceil(largeurScene / largeurUnite) + 1
      if (n !== L.nbUnites) {
        L.copies.forEach((cp) => {
          cp.textContent = ''
          for (let k = 0; k < n; k++) cp.appendChild(unite(marque, separateur))
        })
        L.nbUnites = n
      }
      L.largeur = L.copies[0].offsetWidth // offsetWidth ignore les transforms : mesure fiable
      if (reduit) {
        // Statique : on centre le premier mot à l'écran.
        L.x = modulo(largeurUnite / 2 - largeurScene / 2, L.largeur)
      } else {
        L.x = modulo(L.x, L.largeur)
      }
    }
    dessiner()
  }

  /* ============================================================
     MOUVEMENT
     ============================================================ */
  let vitesse = reduit ? 0 : VITESSE_BASE // px/s, positive = le texte part vers la gauche
  let direction = 1                       // garde le sens du dernier scroll (s'inverse en remontant)
  let appui = null                        // état du pointeur (voir plus bas)

  function tick(_temps, deltaMs) {
    // dt en secondes, borné : après un onglet en arrière-plan, deltaMs peut
    // valoir plusieurs secondes → le bandeau « téléporterait ».
    const dt = Math.min((deltaMs || 16.67) / 1000, 0.05)

    if (!appui || !appui.glisse) {
      /* Lenis.velocity = pixels parcourus PENDANT la dernière image
         (≈ 1/60 s). ×60 → pixels par seconde. Positif en descendant. */
      const vScroll = (ctx.lenis && ctx.lenis.velocity) || 0
      if (Math.abs(vScroll) > 0.1) direction = Math.sign(vScroll)

      let cible = direction * VITESSE_BASE + vScroll * 60 * GAIN_SCROLL
      if (enPause || appui) cible = 0 // retenu par le doigt, ou en pause
      cible = borner(cible, -VITESSE_MAX, VITESSE_MAX)

      /* LERP indépendant des fps.
         Un lerp classique « v += (cible − v) × 0,08 » par image dépend
         du nombre d'images : à 120 Hz il converge 2× plus vite qu'à 60 Hz.
         Après N images, l'écart restant vaut (1 − 0,08)^N. En une durée dt,
         il y a dt × 60 « images de référence », donc l'écart restant vaut
         (1 − 0,08)^(dt×60) et la fraction parcourue :
              k = 1 − (1 − 0,08)^(dt × 60)
         → même ressenti à 30, 60 ou 144 Hz. C'est une décroissance
         exponentielle, l'équivalent discret d'un ressort sur-amorti :
         jamais de dépassement, jamais d'à-coup. */
      const k = 1 - Math.pow(1 - LERP, dt * 60)
      vitesse += (cible - vitesse) * k

      for (const L of lignes) L.x += vitesse * L.sens * dt
    }

    /* Dérive du paysage : une couche avance de (vitesse × parallaxe) px/s.
       La phase est une fraction de la largeur d'écran (= une période),
       donc Δphase = px parcourus / largeurScene. Le bandeau entraîne un
       peu les collines (0,12) : le décor « répond » au scroll, sans voler
       la vedette au texte. */
    const vDecor = enPause ? 0 : (direction * 9 + vitesse * 0.12)
    for (const c of couchesAnimees) {
      c.phase = modulo(c.phase + (vDecor * c.parallaxe * dt) / largeurScene, 1)
    }

    dessiner()
  }

  function dessiner() {
    /* Boucle infinie par MODULO : x ∈ [0, largeur d'une copie).
       Quand la copie 1 est entièrement sortie (x = largeur), la copie 2
       occupe exactement sa place de départ → on revient à x = 0 sans que
       l'œil ne voie rien. Le nombre ne grandit jamais (pas de dérive
       de précision flottante après des heures). */
    const inclinaison = borner((vitesse / VITESSE_MAX) * INCLINAISON_MAX * 2.2, -INCLINAISON_MAX, INCLINAISON_MAX)
    for (const L of lignes) {
      if (!L.largeur) continue
      L.x = modulo(L.x, L.largeur)
      // skewX proportionnel à la vitesse : suggère le flou de bougé (skill §11).
      L.piste.style.transform = `translate3d(${-L.x}px,0,0) skewX(${(inclinaison * L.sens).toFixed(2)}deg)`
    }
    // 200 % de large → translateX(−50 %) = une période : phase 1 ≡ phase 0.
    for (const c of couchesAnimees) {
      c.noeud.style.transform = `translate3d(${(-c.phase * 50).toFixed(3)}%,0,0)`
    }
  }

  /* ============================================================
     POINTEUR : retenir, glisser, lancer
     ============================================================ */
  const ecouteurs = []
  function ecouter(cible, type, fn, opts) {
    cible.addEventListener(type, fn, opts)
    ecouteurs.push(() => cible.removeEventListener(type, fn, opts))
  }

  if (!reduit) {
    ecouter(zone, 'pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      // Retour IMMÉDIAT au pointer-down (skill §1) : le bandeau ralentit
      // vers 0 tant qu'on appuie, comme une main posée sur un tapis roulant.
      appui = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dernierX: e.clientX, glisse: false, histo: [{ x: e.clientX, t: e.timeStamp }] }
      el.classList.add('mq--appui')
    })

    ecouter(zone, 'pointermove', (e) => {
      if (!appui || e.pointerId !== appui.id) return
      const dx = e.clientX - appui.x0
      const dy = e.clientY - appui.y0
      if (!appui.glisse) {
        if (Math.abs(dx) > SEUIL_GLISSER && Math.abs(dx) > Math.abs(dy)) {
          // Intention horizontale confirmée → on capture le pointeur pour
          // continuer le suivi même hors de la bande (skill §2).
          appui.glisse = true
          appui.dernierX = e.clientX
          try { zone.setPointerCapture(e.pointerId) } catch (_) { /* pointeur déjà relâché */ }
          el.classList.add('mq--glisse')
        } else if (Math.abs(dy) > SEUIL_GLISSER) {
          relacher() // geste vertical = scroll de page : on s'efface
        }
        return
      }
      // Suivi 1:1 : le texte bouge d'autant de pixels que le doigt.
      const delta = e.clientX - appui.dernierX
      appui.dernierX = e.clientX
      for (const L of lignes) L.x -= delta
      appui.histo.push({ x: e.clientX, t: e.timeStamp })
      // On ne garde que les 100 dernières ms : la vitesse au relâcher
      // doit refléter le geste final, pas le début du glisser.
      while (appui.histo.length > 2 && e.timeStamp - appui.histo[0].t > 100) appui.histo.shift()
      vitesse = -vitesseDoigt(appui.histo) // le skew suit aussi le doigt
      dessiner()
    })

    const finAppui = (e) => {
      if (!appui || e.pointerId !== appui.id) return
      if (appui.glisse) {
        /* PASSAGE DE VITESSE (skill §5) : au relâcher, le bandeau repart
           EXACTEMENT à la vitesse du doigt, puis le lerp le ramène
           doucement vers la dérive. Aucune couture entre geste et animation. */
        vitesse = borner(-vitesseDoigt(appui.histo), -VITESSE_MAX, VITESSE_MAX)
        if (Math.abs(vitesse) > 1) direction = Math.sign(vitesse)
      }
      relacher()
    }
    ecouter(zone, 'pointerup', finAppui)
    ecouter(zone, 'pointercancel', finAppui)
    ecouter(zone, 'lostpointercapture', finAppui)
    // Souris qui sort sans glisser : on relâche (pas de bandeau « coincé »).
    ecouter(zone, 'pointerleave', (e) => { if (appui && !appui.glisse && e.pointerId === appui.id) relacher() })
  }

  function relacher() {
    appui = null
    el.classList.remove('mq--appui', 'mq--glisse')
  }

  if (bouton) {
    // État pressé posé au pointer-down (plus réactif que :active sur iOS).
    ecouter(bouton, 'pointerdown', () => bouton.classList.add('presse'))
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) {
      ecouter(bouton, t, () => bouton.classList.remove('presse'))
    }
    ecouter(bouton, 'click', () => {
      enPause = !enPause
      bouton.setAttribute('aria-pressed', String(enPause))
      etiqueter(bouton, enPause ? 'lecture' : 'pause')
      el.classList.toggle('mq--pause', enPause)
    })
  }

  /* ============================================================
     CYCLE DE VIE : visible → anime ; hors écran → pause totale
     ============================================================ */
  let actif = false
  function demarrer() {
    if (actif || reduit) return
    actif = true
    if (gsap) gsap.ticker.add(tick) // UNE boucle rAF pour tout le site (main.js)
  }
  function arreter() {
    if (!actif) return
    actif = false
    if (gsap) gsap.ticker.remove(tick)
  }

  const revele = [zone, ...blocCoins, ...(bouton ? [bouton] : [])]
  const observateur = new IntersectionObserver((entrees) => {
    for (const en of entrees) {
      if (en.isIntersecting) {
        demarrer()
        // Apparition échelonnée (classe .apparait de base.css, transition spring).
        revele.forEach((n, i) => setTimeout(() => n.classList.add('dedans'), reduit ? 0 : 60 * i))
      } else {
        arreter()
      }
    }
  }, { threshold: 0 })
  observateur.observe(el)

  const redim = new ResizeObserver(() => mesurer())
  redim.observe(el)

  mesurer()
  // Fraunces arrive en font-display: swap → la largeur du mot change
  // une fois la police chargée : on re-mesure.
  const policesPretes = document.fonts && document.fonts.ready ? document.fonts.ready.then(mesurer) : Promise.resolve()

  return {
    destroy() {
      arreter()
      observateur.disconnect()
      redim.disconnect()
      ecouteurs.forEach((retirer) => retirer())
      ecouteurs.length = 0
    },
    initiales() {
      return [policesPretes]
    }
  }
}

/* ============================================================
   OUTILS
   ============================================================ */

function creer(balise, classe) {
  const n = document.createElement(balise)
  if (classe) n.className = classe
  return n
}

/* Une unité « MOT ✦ » (le séparateur est un span à part pour l'espacer en CSS). */
function unite(marque, separateur) {
  const u = creer('span', 'mq-unite')
  const mot = creer('span', 'mq-mot')
  mot.textContent = marque
  u.appendChild(mot)
  if (separateur) {
    const s = creer('span', 'mq-sep')
    s.textContent = separateur
    u.appendChild(s)
  }
  return u
}

/* Modulo MATHÉMATIQUE : toujours dans [0, m).
   En JS, -3 % 10 = -3 (signe du dividende) ; on veut 7. */
function modulo(a, m) {
  return m ? ((a % m) + m) % m : 0
}

function borner(v, min, max) {
  return v < min ? min : v > max ? max : v
}

/* Vitesse du doigt en px/s = pente entre le plus ancien et le plus récent
   point de l'historique (différence finie sur ~100 ms, plus stable qu'entre
   deux événements consécutifs, très bruités). */
function vitesseDoigt(histo) {
  if (histo.length < 2) return 0
  const a = histo[0]
  const b = histo[histo.length - 1]
  const dt = b.t - a.t
  return dt > 0 ? ((b.x - a.x) / dt) * 1000 : 0
}

/* mulberry32 : générateur pseudo-aléatoire 32 bits minuscule.
   Même graine → même suite de nombres dans [0, 1). */
function mulberry32(graine) {
  let a = graine >>> 0
  return function () {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ---------- Collines : somme de sinus PÉRIODIQUE ----------
   y(x) = niveau − Σ aₖ · sin(2π · k · x / P + φₖ)
   • k ENTIER (harmonique) : chaque sinus fait exactement k oscillations
     sur la période P, donc y(x + P) = y(x). C'est ce qui permet de
     coller deux périodes bout à bout sans marche visible.
   • aₖ décroît avec k (≈ 1/k) : les grandes ondulations dominent, les
     petites ajoutent du détail — comme un vrai relief (spectre « rose »).
   • φₖ aléatoire : décale chaque sinus pour casser la régularité.
   On trace 2 périodes (0 → 2P), puis on ferme le polygone par le bas. */
function cheminColline(alea, couche, P, H, pas) {
  const termes = couche.harmoniques.map((k) => ({
    k,
    a: (couche.amplitude / Math.pow(k, 0.85)) * (0.65 + 0.35 * alea()),
    phi: alea() * Math.PI * 2
  }))
  let d = `M0 ${H} `
  for (let x = 0; x <= P * 2; x += pas) {
    let y = couche.niveau
    for (const t of termes) y -= t.a * Math.sin((2 * Math.PI * t.k * x) / P + t.phi)
    d += `L${x} ${(y * H).toFixed(1)} `
  }
  return d + `L${P * 2} ${H} Z`
}

/* ---------- Brume : bruit de valeur fractal (fBm), calculé UNE fois ----------
   1. BRUIT DE VALEUR : on pose une valeur aléatoire sur chaque nœud d'une
      grille entière, puis on interpole entre les 4 nœuds voisins.
      L'interpolation utilise s(t) = t²(3 − 2t) (« smoothstep ») au lieu de t :
      sa dérivée est nulle en 0 et en 1 → pas d'arêtes visibles aux nœuds.
   2. fBm (mouvement brownien fractionnaire) : on additionne plusieurs
      « octaves » ; à chaque octave la fréquence double et l'amplitude
      est divisée par 2. Résultat : des volutes grossières + des détails fins.
   3. TUILABLE en x : les indices de grille sont pris modulo la période
      (période × fréquence de l'octave), donc la texture se raccorde à
      elle-même → elle peut défiler à l'infini comme les collines.
   4. PROFIL VERTICAL : on multiplie par une gaussienne exp(−((v − c)/σ)²)
      pour concentrer la brume en nappe autour de la hauteur c.
   Le canvas est petit (≤ 768 × 128) et agrandi par le CSS : l'interpolation
   bilinéaire du navigateur fait office de flou gratuit. */
function textureBrume({ periode, hauteur, octaves, alea, rgb, opaciteMax, centre, etalement }) {
  const toile = document.createElement('canvas')
  toile.width = periode * 2
  toile.height = hauteur
  const c2d = toile.getContext('2d')
  if (!c2d) return toile

  const graine = Math.floor(alea() * 1e9)
  // Valeur pseudo-aléatoire stable pour le nœud (ix, iy) : hachage entier.
  const noeud = (ix, iy) => {
    let h = (ix * 374761393 + iy * 668265263 + graine) | 0
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  const lisse = (t) => t * t * (3 - 2 * t)
  const ECHELLE = 0.035 // nœuds par pixel à l'octave 1 (grandes volutes)
  const nbNoeuds = Math.max(1, Math.round(periode * ECHELLE)) // nœuds sur une période (entier → tuilable)

  function bruit(x, y, per) {
    const ix = Math.floor(x), iy = Math.floor(y)
    const fx = lisse(x - ix), fy = lisse(y - iy)
    const x0 = modulo(ix, per), x1 = modulo(ix + 1, per)
    const a = noeud(x0, iy), b = noeud(x1, iy)
    const c = noeud(x0, iy + 1), d = noeud(x1, iy + 1)
    // interpolation bilinéaire : d'abord en x (haut et bas), puis en y
    const haut = a + (b - a) * fx
    const bas = c + (d - c) * fx
    return haut + (bas - haut) * fy
  }

  const img = c2d.createImageData(toile.width, hauteur)
  const px = img.data
  for (let y = 0; y < hauteur; y++) {
    const v = y / (hauteur - 1)
    const profil = Math.exp(-Math.pow((v - centre) / etalement, 2))
    for (let x = 0; x < periode; x++) {
      let somme = 0, amp = 0.5, total = 0
      for (let o = 0; o < octaves; o++) {
        const f = 1 << o // 1, 2, 4, 8 : la fréquence double
        // Décalage propre à chaque octave : sans lui, toutes les octaves
        // ont leurs nœuds alignés sur les mêmes colonnes (u entier) et ces
        // lignes de grille se renforcent → bandes verticales à bords droits.
        // En x le décalage est un nombre ENTIER de nœuds (7·o) : le modulo
        // de bruit() garde donc la texture tuilable. En y il est quelconque.
        const u = (x / periode) * nbNoeuds * f + 7 * o
        somme += amp * bruit(u, y * ECHELLE * f + 17.37 * o, nbNoeuds * f)
        total += amp
        amp *= 0.5
      }
      let n = somme / total            // ∈ [0, 1]
      n = lisse(borner((n - 0.32) / 0.6, 0, 1)) // contraste : on creuse des trous dans la nappe
      const alpha = Math.round(255 * opaciteMax * n * profil)
      // on écrit le même pixel en x et x + période (texture doublée → défilement 50 %)
      for (const xx of [x, x + periode]) {
        const i = (y * toile.width + xx) * 4
        px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2]; px[i + 3] = alpha
      }
    }
  }
  c2d.putImageData(img, 0, 0)
  return toile
}

/* Lit une variable CSS (#rrggbb) → [r, g, b]. La brume du canvas prend
   ainsi sa couleur dans variables.css, jamais une teinte codée ici. */
function lireRgb(el, nom, repli) {
  const brut = getComputedStyle(el).getPropertyValue(nom).trim()
  const m = /^#([0-9a-f]{6})$/i.exec(brut)
  if (!m) return repli
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
