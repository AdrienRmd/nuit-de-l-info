# Skill — Caméléon 3D (visionneuses produits three.js)

Quand tu ajoutes une visionneuse 3D interactive à un produit de la boutique
(`boutique.html` : chaussettes, vélo) ou à toute vignette produit.

## Principe
La photo 2D reste le **poster et le repli** ; le 3D est une **couche
progressive** : chargé après le premier rendu, jamais bloquant. Si WebGL
échoue ou si le modèle manque → l'utilisateur voit l'image 2D, point final.

## Chargement (pattern du projet)
- three.js est déjà isolé dans son chunk : import DYNAMIQUE
  (`await import('three')`) au moment où la visionneuse entre dans le
  viewport (IntersectionObserver), jamais dans le bundle principal.
- Un seul renderer par page, `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`.
- Pause quand la vignette sort du viewport ou `document.hidden`
  (visibilitychange) — boucle rAF relancée au retour.

## Interaction (sobre, interruptible, style Apple)
- Glisser = rotation avec **inertie** amortie (pas d'autorotation par défaut ;
  une très lente dérive de départ ≤ 4 s max pour inviter au geste, stoppée au
  premier contact).
- Molette / pincer = zoom borné (0,8×–1,6×), curseurs `grab`/`grabbing`.
- Clavier : flèches = rotation (10°/pas), focus visible sur la carte.
- `prefers-reduced-motion` : rendu statique sous 2 angles, pas de dérive,
  pas d'inertie ; la rotation au drag reste autorisée (geste volontaire).
- Toucher mobile : un doigt = rotation, deux = zoom (L11 : aucune zone
  interactive < 44 px, `touch-action: none` sur le canvas uniquement).

## Look (charte)
- Matériaux : couleurs issues des variables Tokyo Night de
  `src/styles/variables.css` (lire les valeurs calculées au runtime,
  `getComputedStyle`) — ZÉRO teinte hors palette, dégradés de teintes admis
  par variations d'éclairage uniquement.
- Éclairage : une key light chaude + fill froid discret, fond transparent sur
  le matériau « carte » existant — le 3D vit DANS la carte, pas dans un cube
  étranger.
- Style low-poly assumé (flat shading OK) : cohérent avec un site sans
  dépendance et un chargement rapide. Pas de PBR lourd, pas d'HDRI externe.

## Modèles
- GLB locaux dans `vitrine/public/modeles-3d/` (≤ 400 Ko par modèle
  compressé, idéalement < 150 Ko). ZÉRO requête externe en prod.
- Sourcing (mission) : modèles libres (CC0/CC-BY, ex. low-poly bicycle) via
  `~/bin/pcurl` (IP du PC) ; vérifier la licence, la citer dans le rapport et
  `mentions-legales.html` si attribution requise.
- Chaussette (ou produit sans modèle correct) : **construction procédurale**
  acceptée (LatheGeometry/tube + ourlet, low-poly) — souvent plus charmante
  qu'un GLB médiocre.
- Charger via GLTFLoader importé dynamiquement depuis le même chunk.

## Interdits
- Pas de nouvelle dépendance npm (three est déjà là ; pas d'OrbitControls si
  un contrôle maison de 40 lignes suffit — sinon importer depuis three/addons
  dans le même chunk dynamique).
- Ne jamais casser les contrats JS existants (ids boutique/quiz/jeu) ni le
  calcul du score caméléon (`SCORE_MAX`, `SEUIL_TECH`) : le 3D est
  présentation, pas logique.
- Pas d'autoplay sonore, pas d'animation parasite hors reduced-motion.

## Vérifications avant de rendre
1. Boutique fonctionnelle identique sans WebGL (bloquer `WebGLRenderingContext`
   en test et confirmer le repli 2D).
2. Chunk three.js toujours lazy (pas de regression bundle : vérifier la taille
   du chunk principal).
3. Mobile réel ou émulation tactile : rotation 1 doigt, zoom 2 doigts.
4. reduced-motion : dérive nulle, drag OK.
5. Lighthouse/perf : la fiche produit ne doit pas perdre plus de ~5 points
   de perf par rapport à l'image seule.
