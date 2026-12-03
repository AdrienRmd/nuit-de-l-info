/* ============================================================
   CONFIG — source unique de TOUT le contenu du vitrine.
   Souplesse : pour adapter le site au sujet national (révélation
   03/12 16h39), on ne touche QUE ce fichier. Aucun texte en dur
   dans les sections : tout vient d'ici.
   ============================================================ */

export const CONFIG = {
  meta: {
    titre: 'AUBE · Nuit de l\'Info 2026',
    description: 'AUBE : l\'équipe de l\'IUT du Littoral Côte d\'Opale à la Nuit de l\'Info 2026 (16h39 → 08h01).',
    policeDisplay: '"Fraunces", Georgia, serif',   // élégante (titres géants)
    policeSans: '"Space Grotesk", system-ui, sans-serif' // neutre (UI, labels)
  },

  /* ---------- Section 1 : galerie courbée ----------
     Rôle après 16h39 : visuels / faits du partenaire (1 carte = 1 fait). */
  galerie: {
    kicker: 'NUIT DE L\'INFO 2026 · CALAIS',
    titre: 'On ne connaît pas encore le sujet',
    accroche: 'Mais on sait déjà qu\'on le rendra à 08h01.',
    // action = URL (relative à /ndi2026/v2/) ou ancre '#hero-n'
    boutons: [
      { libelle: 'Tester le quiz', action: '../quiz.html' },
      { libelle: 'Jouer à l\'Escape game', action: '../jeu.html' }
    ],
    nbCartes: 14,        // cartes de la courbe
    vitesseBase: 0.12,   // degrés/frame à 60 fps (0,12 → 1 tour en 50 s)
    texteCartes: ['16h39', 'Sujet', 'Café', 'Défis', 'Premier commit', 'Pizza', '00h00', 'Bug', 'Fix', '03h12', 'Café', 'Figé', '08h01', 'Jury']
  },

  /* ---------- Section 2 : bandeau typographique ----------
     Rôle après 16h39 : le mot-clé du sujet. */
  marquee: {
    marque: 'NUIT DE L\'INFO',  // le mot géant répété
    separateur: '✦',
    lignes: 1,                 // lignes de bandeau
    coins: {
      hautGauche: '50.95° N · 1.86° E · Calais',
      hautDroite: 'Coucher du soleil à Mulhouse : 16h39',
      basGauche: '2 / 5',
      basDroite: 'Lever : 08h01'
    },
    // bouton pause (WCAG 2.2.2) : aria-label selon l'état
    libelles: { pause: 'Mettre le bandeau en pause', lecture: 'Relancer le bandeau' }
  },

  /* ---------- Section 3 : éditorial ----------
     Rôle après 16h39 : le problème + LE chiffre clé (compteur). */
  editorial: {
    surtitre: 'IUT DU LITTORAL CÔTE D\'OPALE · ÉQUIPE AUBE',
    titreLignes: ['UNE NUIT,', 'UNE ASSO,', 'UNE APPLI'],
    texte: 'À 16h39, une association nous confie un vrai problème. On a 15 h 22 pour lui rendre un outil qui marche.',
    bouton: 'Faire le quiz',
    lienBouton: '../quiz.html',         // URL ou ancre ; vide → <button> sans action
    chiffre: { valeur: 922, suffixe: ' min', libelle: 'entre le sujet (16h39) et le figeage (08h01)' },
    nbFormes: 1,         // 1 forme pleine (V6) ; 2-3 = compositions
    photo: ''            // ex. 'content/equipe.jpg' → remplit la forme (masque organique conservé)
  },

  /* ---------- Section 4 : paysage 3D brumeux ----------
     Rôle après 16h39 : le terrain (où ça se passe, données). */
  paysage: {
    texte: 'En 2025, 6 177 étudiants ont fait pareil, dans 79 hubs.',
    etiquette: 'HUB · IUT DU LITTORAL',
    repere: { coordonnees: '47.75° N · 7.34° E · Mulhouse', alt: 'COUCHER 16H39 · LEVER 08H01' },
    particulesDesktop: 9000,
    particulesMobile: 1800,
    brume: 0.028,  // densité exponentielle du FogExp2
    // bouton pause de l'animation continue (WCAG 2.2.2)
    libelles: { pause: 'Mettre le paysage en pause', lecture: 'Relancer le paysage' }
  },

  /* ---------- Section 5 : scène nocturne ----------
     Rôle après 16h39 : appel à l'action + navigation vers les modules. */
  nuit: {
    mot: 'AUBE',         // mot géant révélé lettre par lettre
    texteGauche: 'RENDU À 08H01. ON DORMIRA APRÈS.',
    navLabel: 'Modules de l\'application AUBE',   // aria-label du <nav>
    // chaîne → ancre #hero-(i+1) ; objet { libelle, action } → lien direct
    navigation: [
      // mêmes libellés et même ordre que la nav de la v1 (V8)
      { libelle: 'L\'appli', action: '../index.html' },
      { libelle: 'Quiz', action: '../quiz.html' },
      { libelle: 'Caméléon', action: '../boutique.html' },
      { libelle: 'Escape game', action: '../jeu.html' },
      { libelle: 'L\'équipe', action: '../a-propos.html' }
    ]
  },

  /* ---------- Global ----------
     Restraint (charte Apple) : ni curseur custom ni glitch. */
  global: {
    glitchDuree: 340,          // ms (utilisé seulement si glitch: true)
    glitch: false,             // transition RVB entre sections
    pointsNavigation: true,
    curseurPersonnalise: false
  }
}
