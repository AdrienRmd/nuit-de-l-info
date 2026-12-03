/* ============================================================
   CONFIG — source unique de TOUT le contenu du vitrine.
   Souplesse : pour adapter le site au sujet national (révélation
   03/12 16h39), on ne touche QUE ce fichier. Aucun texte en dur
   dans les sections : tout vient d'ici.
   ============================================================ */

export const CONFIG = {
  meta: {
    titre: 'AUBE — Vitrine',
    description: 'Cinq sections hero immersives. Nuit de l\'Info 2026, IUT du Littoral Côte d\'Opale.',
    policeDisplay: '"Fraunces", Georgia, serif',   // élégante (titres géants)
    policeSans: '"Space Grotesk", system-ui, sans-serif' // neutre (UI, labels)
  },

  /* ---------- Section 1 : galerie courbée ---------- */
  galerie: {
    kicker: 'COLLECTION · N°01',
    titre: 'Chapitres d\'aube',
    accroche: 'Douze fragments d\'un monde qui se réveille, alignés sur une courbe infinie.',
    boutons: [
      { libelle: 'Explorer', action: '#hero-2' },
      { libelle: 'Notre approche', action: '#hero-3' }
    ],
    nbCartes: 14,        // cartes de la courbe
    vitesseBase: 0.12,   // vitesse de défilement (px/frame de référence)
    texteCartes: ['Aube', 'Brume', 'Corps', 'Écho', 'Faille', 'Givre', 'Horizon', 'Icare', 'Jade', 'Kaléi', 'Lueur', 'Mistral', 'Nocturne', 'Onde']
  },

  /* ---------- Section 2 : bandeau typographique ---------- */
  marquee: {
    marque: 'VIGILANCE',      // le mot géant répété
    separateur: '✦',
    lignes: 1,                 // lignes de bandeau
    coins: {
      hautGauche: '50.5105° N — 3.2017° E',
      hautDroite: 'NIGHT SESSION 2026',
      basGauche: 'SECTION 02 / 05',
      basDroite: '03.DÉC — 16:39'
    }
  },

  /* ---------- Section 3 : éditorial ---------- */
  editorial: {
    surtitre: 'MAISON ÉDITORIALE — ÉTÉ 2026',
    titreLignes: ['UNE MAISON', 'POUR LES ÂMES', 'INSAISISSABLES'],
    texte: 'Nous fabriquons des objets narratifs pour celles et ceux qui refusent les éditions reproductibles. Chaque pièce est une variation unique.',
    bouton: 'Découvrir la maison',
    chiffre: { valeur: 12, suffixe: '', libelle: 'collections éphémères par an' },
    nbFormes: 3
  },

  /* ---------- Section 4 : paysage 3D brumeux ---------- */
  paysage: {
    texte: 'L\'aube se mérite. Elle commence ici, sous la brume, à hauteur de données.',
    etiquette: 'TERRAIN 04 — PERLIN/SIMPLEX',
    repere: { coordonnees: '48.5734° N · 7.7521° E', alt: 'ALT 1 240 M' },
    particulesDesktop: 9000,
    particulesMobile: 1800,
    brume: 0.028   // densité exponentielle du FogExp2
  },

  /* ---------- Section 5 : scène nocturne ---------- */
  nuit: {
    mot: 'VEILLEUR',     // mot géant révélé lettre par lettre
    texteGauche: 'LA LUMIÈRE NE DORT JAMAIS TOUT À FAIT. ELLE ATTEND, PATIENTE, QU\'ON LA RÉVEILLE.',
    navigation: ['Entrée', 'Galerie', 'Maison', 'Paysage', 'Veille']
  },

  /* ---------- Global : curseur, transitions ---------- */
  global: {
    glitchDuree: 340,     // ms
    pointsNavigation: true,
    curseurPersonnalise: true
  }
}
