/* ============================================================
   SECTION 3 — ÉDITORIAL (fond crème, esprit magazine)
   ------------------------------------------------------------
   • Titre géant révélé ligne par ligne (masque overflow:hidden).
   • 3 formes découpées par des masques ORGANIQUES (clip-path
     polygon recalculé à chaque frame à partir d'une courbe polaire).
   • Grand chiffre : compteur 0 → valeur piloté par le scroll.
   • Aucun texte en dur : tout vient de ctx.config (CONFIG.editorial).
   ============================================================ */
import '../styles/hero-editorial.css' // Vite injecte la feuille de la section

/* ------------------------------------------------------------
   1) Une courbe d'accélération « ressort critique » pour GSAP.
   ------------------------------------------------------------
   Apple anime avec des ressorts. Un ressort *critiquement amorti*
   (damping ratio = 1) rejoint sa cible le plus vite possible SANS
   la dépasser. Sa position (départ 0, cible 1) vaut :

       x(t) = 1 − (1 + ω·t) · e^(−ω·t)

   ω (oméga) = raideur angulaire : plus il est grand, plus c'est vif.
   Problème : x(1) n'est pas exactement 1 (l'exponentielle ne touche
   jamais zéro). On NORMALISE en divisant par x(1), pour que la
   courbe finisse pile à 1 à la fin de la durée GSAP. */
function ressortCritique(omega = 8) {
  const fin = 1 - (1 + omega) * Math.exp(-omega)
  return (t) => (1 - (1 + omega * t) * Math.exp(-omega * t)) / fin
}

/* ------------------------------------------------------------
   2) Le masque organique : une « goutte » en coordonnées polaires.
   ------------------------------------------------------------
   Un cercle, c'est r(θ) = constante. Pour le rendre vivant, on fait
   varier le rayon selon l'angle θ en ajoutant des sinusoïdes
   (une petite série de Fourier) :

       r(θ, t) = 1 + Σ  a_k · sin(k·θ + φ_k + ω_k·t)

   • k = nombre de « bosses » autour du contour (k=3 → 3 lobes).
     On commence à k=2 : le terme k=1 ne déforme pas, il DÉCALE
     juste le centre (c'est une translation déguisée).
   • a_k = amplitude de chaque harmonique. Si Σ a_k < 1, le rayon
     reste toujours positif → la forme ne se retourne jamais.
     Et comme r est une fonction de θ (une seule valeur par angle),
     le polygone obtenu ne se croise jamais lui-même.
   • φ_k = phase (décalage de départ) : chaque forme a la sienne.
   • ω_k·t = la phase avance avec le temps → les bosses « glissent »
     le long du contour : c'est la déformation douce continue.

   Ensuite on repasse en cartésien pour clip-path (en %) :
       x = 50 + 50 · R · r · cos θ
       y = 50 + 50 · R · r · sin θ
   R (< 1) garde une marge pour que les bosses ne sortent pas de
   la boîte : avec R = 0.8 et Σ a_k ≤ 0.24, max = 0.8 × 1.24 ≈ 0.99. */
const HARMONIQUES = [
  // une recette par forme : [k, amplitude, phase, vitesse (rad/s)]
  [[2, 0.09, 0.0, 0.31], [3, 0.08, 1.7, -0.23], [5, 0.04, 0.6, 0.41]],
  [[2, 0.07, 2.1, -0.27], [3, 0.10, 0.4, 0.19], [4, 0.05, 2.9, -0.36]],
  [[3, 0.08, 4.0, 0.25], [4, 0.07, 1.1, -0.21], [6, 0.03, 3.3, 0.47]]
]
const MARGE_R = 0.8

function polygoneOrganique(recette, t, nbPoints) {
  const points = []
  for (let i = 0; i < nbPoints; i++) {
    const theta = (i / nbPoints) * Math.PI * 2 // angles régulièrement espacés
    let r = 1
    for (const [k, a, phi, w] of recette) r += a * Math.sin(k * theta + phi + w * t)
    const x = 50 + 50 * MARGE_R * r * Math.cos(theta)
    const y = 50 + 50 * MARGE_R * r * Math.sin(theta)
    points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`)
  }
  return `polygon(${points.join(',')})`
}

/* ------------------------------------------------------------
   Petit utilitaire DOM : crée un élément, classe + texte.
   textContent (jamais innerHTML) → aucun risque d'injection
   même si quelqu'un met du HTML dans config.js. */
function el(tag, classe, texte) {
  const n = document.createElement(tag)
  if (classe) n.className = classe
  if (texte != null) n.textContent = texte
  return n
}

export function initEditorial(section, ctx) {
  const { gsap, ScrollTrigger, reduit, mobile } = ctx
  const cfg = ctx.config || {}
  const lignes = Array.isArray(cfg.titreLignes) ? cfg.titreLignes : []
  const nbFormes = Math.max(0, Math.min(cfg.nbFormes ?? 3, HARMONIQUES.length))
  const chiffre = cfg.chiffre || { valeur: 0 }
  const valeurFinale = Number(chiffre.valeur) || 0

  /* ---------- 1. DOM, construit depuis la config ---------- */
  const racine = el('div', 'ed')

  const tete = el('header', 'ed-tete')
  if (cfg.surtitre) tete.appendChild(el('p', 'ed-surtitre', cfg.surtitre)).dataset.t = 'editorial.surtitre'   // data-t : bascule FR | EN
  const titre = el('h2', 'ed-titre')
  const interieurs = [] // les spans qui glissent
  lignes.forEach((texte, n) => {
    const masque = el('span', 'ed-ligne')        // overflow:hidden = la fenêtre
    const interieur = el('span', 'ed-ligne-in', texte) // ce qui glisse dedans
    interieur.dataset.t = `editorial.titreLignes.${n}`
    masque.appendChild(interieur)
    titre.appendChild(masque)
    interieurs.push(interieur)
  })
  tete.appendChild(titre)

  // colonne gauche : formes + plaque translucide du chiffre
  const scene = el('div', 'ed-scene')
  scene.dataset.formes = String(nbFormes) // la CSS agrandit la forme quand elle est seule
  const formes = []
  for (let i = 0; i < nbFormes; i++) {
    const porteur = el('div', `ed-porteur ed-porteur--${i + 1}`) // reçoit la parallaxe
    const forme = el('div', `ed-forme ed-forme--${i + 1}`)        // reçoit le clip-path
    forme.setAttribute('aria-hidden', 'true')
    // Photo optionnelle (config.photo) dans la 1re forme : le masque organique
    // découpe la photo. Passée par variable CSS, chemin encodé (pas d'injection).
    if (i === 0 && cfg.photo) {
      forme.classList.add('ed-forme--photo')
      forme.style.setProperty('--ed-photo', `url("${encodeURI(cfg.photo)}")`)
    }
    porteur.appendChild(forme)
    scene.appendChild(porteur)
    formes.push({ porteur, forme, recette: HARMONIQUES[i] })
  }

  const plaque = el('div', 'ed-chiffre')
  const nombre = el('span', 'ed-chiffre-valeur', reduit ? String(valeurFinale) : '0')
  const ligneNombre = el('p', 'ed-chiffre-ligne')
  ligneNombre.setAttribute('aria-hidden', 'true') // le lecteur d'écran lit la version figée ci-dessous
  ligneNombre.appendChild(nombre)
  if (chiffre.suffixe) ligneNombre.appendChild(el('span', 'ed-chiffre-suffixe', chiffre.suffixe))
  plaque.appendChild(ligneNombre)
  if (chiffre.libelle) plaque.appendChild(el('p', 'ed-chiffre-libelle', chiffre.libelle)).dataset.t = 'editorial.chiffre.libelle'
  const sr = plaque.appendChild(el('span', 'ed-sr', valeurFinale + (chiffre.suffixe || '') + (chiffre.libelle ? ' ' : '')))
  if (chiffre.libelle) sr.appendChild(el('span', '', chiffre.libelle)).dataset.t = 'editorial.chiffre.libelle'   // bascule FR | EN
  scene.appendChild(plaque)

  // colonne droite : texte + bouton pilule
  const corps = el('div', 'ed-corps')
  if (cfg.texte) corps.appendChild(el('p', 'ed-texte', cfg.texte)).dataset.t = 'editorial.texte'
  let bouton = null
  if (cfg.bouton) {
    // lien si la config fournit une cible, sinon vrai <button>
    bouton = cfg.lienBouton ? el('a', 'ed-bouton') : el('button', 'ed-bouton')
    if (cfg.lienBouton) bouton.href = cfg.lienBouton
    else bouton.type = 'button'
    bouton.appendChild(el('span', 'ed-bouton-texte', cfg.bouton)).dataset.t = 'editorial.bouton'
    const fleche = el('span', 'ed-bouton-fleche')
    fleche.setAttribute('aria-hidden', 'true')
    fleche.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    bouton.appendChild(fleche)
    corps.appendChild(bouton)
  }

  racine.append(tete, scene, corps)
  section.replaceChildren(racine)

  /* ---------- 2. Press state au pointer-down (pas au clic) ----------
     :active est capricieux sur iOS ; on pose une classe dès que le
     doigt touche, on l'enlève au relâchement/annulation/sortie. */
  const ecouteurs = []
  const ecoute = (cible, type, fn) => { cible.addEventListener(type, fn); ecouteurs.push([cible, type, fn]) }
  if (bouton) {
    const presse = () => bouton.classList.add('est-presse')
    const relache = () => bouton.classList.remove('est-presse')
    ecoute(bouton, 'pointerdown', presse)
    ;['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => ecoute(bouton, t, relache))
  }

  /* ---------- 3. Masques organiques animés ---------- */
  const nbPoints = mobile ? 28 : 44 // moins de sommets sur mobile = moins de calcul
  const dessiner = (t) => formes.forEach((f) => { f.forme.style.clipPath = polygoneOrganique(f.recette, t, nbPoints) })
  dessiner(0) // première frame tout de suite (et seule frame si reduit)

  let tourne = false
  // gsap.ticker = LA boucle rAF unique du site (main.js y branche Lenis)
  const tick = (temps) => dessiner(temps)
  const demarrer = () => { if (!tourne && !reduit) { gsap.ticker.add(tick); tourne = true } }
  const arreter = () => { if (tourne) { gsap.ticker.remove(tick); tourne = false } }

  // Hors écran → on coupe : zéro calcul pour une section invisible
  const observateur = new IntersectionObserver(([entree]) => {
    entree.isIntersecting ? demarrer() : arreter()
  }, { rootMargin: '120px 0px' })
  observateur.observe(section)

  /* ---------- 4. ScrollTrigger (dans un gsap.context pour tout annuler) ---------- */
  let dernier = reduit ? valeurFinale : 0
  const gctx = gsap.context(() => {
    // 4a. Révélation du titre, ligne par ligne
    if (reduit) {
      // mouvement réduit : simple fondu, aucune translation
      gsap.from(interieurs, {
        opacity: 0, duration: 0.4, stagger: 0.09, ease: 'power1.out',
        scrollTrigger: { trigger: section, start: 'top 70%', once: true }
      })
    } else {
      // translateY(110%) → 0 : la ligne part SOUS sa fenêtre (cachée
      // par overflow:hidden) et remonte dedans. 110 % plutôt que 100 %
      // pour que les jambages (Q, ç…) ne dépassent pas au départ.
      gsap.fromTo(interieurs, { yPercent: 110 }, {
        yPercent: 0, duration: 1.1, stagger: 0.09, ease: ressortCritique(8),
        scrollTrigger: { trigger: section, start: 'top 70%', once: true }
      })
      // Corps + plaque : apparition discrète après le titre
      gsap.from([corps, plaque], {
        opacity: 0, y: 18, duration: 0.9, stagger: 0.08, ease: ressortCritique(7),
        scrollTrigger: { trigger: section, start: 'top 55%', once: true }
      })
    }

    // 4b. Compteur 0 → valeur lié à la progression du scroll.
    //     progress p ∈ [0,1] ; on applique un ease-out cubique
    //     1 − (1 − p)³ : ça monte vite au début puis « se pose »
    //     sur la valeur, comme un ressort qui arrive à destination.
    //     Math.round → entiers seulement ; on n'écrit dans le DOM
    //     que si le nombre a changé (pas de travail inutile).
    if (!reduit) {
      ScrollTrigger.create({
        trigger: section,
        start: 'top 80%',
        end: 'center 55%',
        onUpdate: (st) => {
          const p = st.progress
          const v = Math.round(valeurFinale * (1 - Math.pow(1 - p, 3)))
          if (v !== dernier) { dernier = v; nombre.textContent = String(v) }
        }
      })

      // 4c. Parallaxe douce : chaque forme se déplace à sa propre
      //     vitesse (profondeur différente) pendant la traversée.
      //     scrub: true → position = fonction directe du scroll,
      //     donc réversible et jamais « en retard » sur le doigt.
      formes.forEach((f, i) => {
        gsap.fromTo(f.porteur, { yPercent: 6 + i * 5 }, {
          yPercent: -(6 + i * 5), ease: 'none',
          scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true }
        })
      })
    }
  }, section)

  return {
    destroy() {
      arreter()
      observateur.disconnect()
      ecouteurs.forEach(([c, t, fn]) => c.removeEventListener(t, fn))
      gctx.revert() // tue tweens + ScrollTriggers créés dans le contexte
    }
  }
}
