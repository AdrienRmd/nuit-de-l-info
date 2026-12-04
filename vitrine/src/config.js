/* ============================================================
   CONFIG — source unique de TOUT le contenu du vitrine.
   Souplesse : pour adapter le site au sujet national (révélation
   03/12 16h39), on ne touche QUE ce fichier (+ data/*.json pour les
   données métier, éditables depuis l'admin). Aucun texte en dur dans
   les sections ni dans les pages : tout vient d'ici.
   • Vitrine (index.html) : sections galerie → nuit ci-dessous.
   • Pages (jeu, quiz, boutique, a-propos, mentions) : site + pages.
   Typographie : espaces insécables avant ? ! ; : et dans « » posées
   automatiquement (src/lib/typo.js) — écrire avec des espaces normales.
   Correctif à chaud sans rebuild : public/content/vitrine.json ({} par
   défaut) est fusionné par-dessus au chargement.
   ============================================================ */

export const CONFIG = {
  meta: {
    titre: 'AUBE · Musée des réussites de l\'Humanité · Nuit de l\'Info 2026',
    description: 'AUBE, le musée des réussites de l\'Humanité, 2006 → 2046 : revenus de 2046, nous transmettons ce que nous y avons vu. Visites, salles, collections, ouvert à toutes et tous. IUT du Littoral Côte d\'Opale, Nuit de l\'Info 2026.',
    policeDisplay: '"Fraunces", Georgia, serif',   // élégante (titres géants)
    policeSans: '"Space Grotesk", system-ui, sans-serif', // neutre (UI, labels)
    // Aperçu de partage (Open Graph / Twitter), injecté au build sur les 6 pages
    // (src/lib/rendu.js → metaOg). og:title / og:description = <title> et
    // <meta description> de chaque page. L'image (1200×630) est générée en code :
    // `npm run og` (src/lib/og-image.js → public/og-image.png) — à relancer si
    // les textes ci-dessous changent (16h39 : nom d'équipe / sujet).
    og: {
      urlBase: 'https://aremond.ovh/ndi2026/', // absolue : exigée par les robots de partage
      nomSite: 'AUBE',
      locale: 'fr_FR',
      image: 'og-image.png',
      imageAlt: 'AUBE, Nuit de l\'Info 2026 : un soleil levant sur la nuit, de 16h39 à 08h01.',
      // textes DESSINÉS dans l'image
      visuel: {
        marque: 'AUBE',
        sousTitre: 'Nuit de l\'Info 2026',
        lieu: 'IUT du Littoral Côte d\'Opale · Calais',
        horaire: '16h39 → 08h01',
        // 16h39 : remplir puis `npm run og && npm run build` (vide = non dessiné)
        equipe: 'Équipe AEIC',
        sujet: 'Réussites de l\'Humanité'
      }
    }
  },

  /* ---------- Section 1 : galerie courbée ----------
     Rôle après 16h39 : visuels / faits du partenaire (1 carte = 1 fait). */
  galerie: {
    kicker: 'MUSÉE DES RÉUSSITES DE L\'HUMANITÉ · 2006 → 2046',
    titre: 'Nous revenons de 2046.',
    accroche: 'Nous y avons vu ce que l\'Humanité réussira. Avant que le souvenir s\'efface, voici le musée : visites, salles, collections. Ouvert à toutes et tous.',
    // action = URL relative à la racine du site (/ndi2026/) ou ancre '#hero-n'
    boutons: [
      { libelle: 'Commencer la visite', action: './traversee.html' },
      { libelle: 'Salle des énigmes', action: './jeu.html' }
    ],
    nbCartes: 14,        // cartes de la courbe
    vitesseBase: 0.12,   // degrés/frame à 60 fps (0,12 → 1 tour en 50 s)
    texteCartes: ['2006', 'Hall', 'Salles', 'Collections', '2016', 'Énigmes', 'Traversée', '2026', 'Retour', 'Transmettre', '2036', 'Inspirer', 'Visites', '2046']
  },

  /* ---------- Section 2 : bandeau typographique ----------
     Rôle après 16h39 : le mot-clé du sujet. */
  marquee: {
    marque: '2006 → 2046',  // le mot géant répété (neutre : identique FR | EN)
    separateur: '✦',
    lignes: 1,                 // lignes de bandeau
    coins: {
      hautGauche: '50.95° N · 1.86° E · Calais',
      hautDroite: 'Musée des réussites de l\'Humanité',
      basGauche: '2 / 5',
      basDroite: 'Ouvert à toutes et tous'
    },
    // bouton pause (WCAG 2.2.2) : aria-label selon l'état
    libelles: { pause: 'Mettre le bandeau en pause', lecture: 'Relancer le bandeau' }
  },

  /* ---------- Section 3 : éditorial ----------
     Rôle après 16h39 : le problème + LE chiffre clé (compteur). */
  editorial: {
    surtitre: 'LE HALL · MUSÉE DES RÉUSSITES DE L\'HUMANITÉ',
    titreLignes: ['UN VOYAGE,', 'UN MUSÉE,', 'HUIT SALLES'],
    texte: 'Une IA nous a projetés en 2046. Retour en 2026, à quelques minutes de la vingtième Nuit de l\'Info : il faut transmettre ce que nous avons vu, avant de l\'oublier. Huit salles, à visiter dans l\'ordre ou au hasard.',
    bouton: 'Commencer la visite',
    lienBouton: './traversee.html',         // URL ou ancre ; vide → <button> sans action
    chiffre: { valeur: 2046, suffixe: '', libelle: 'l\'année d\'où nous revenons, avec quarante ans de réussites à transmettre' },
    nbFormes: 1,         // 1 forme pleine (V6) ; 2-3 = compositions
    photo: ''            // ex. 'content/equipe.jpg' → remplit la forme (masque organique conservé)
  },

  /* ---------- Section 4 : paysage 3D brumeux ----------
     Rôle après 16h39 : le terrain (où ça se passe, données). */
  paysage: {
    texte: 'Quarante ans de réussites, de 2006 à 2046. Le musée les garde pour celles et ceux qui viennent.',
    etiquette: 'HUB · CALAIS',
    repere: { coordonnees: '50.95° N · 1.86° E', alt: '2046 → 2026' },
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
    texteGauche: 'LE MUSÉE EST OUVERT. ENTREZ.',
    navLabel: 'Salles du musée AUBE',   // aria-label du <nav>
    // chaîne → ancre #hero-(i+1) ; objet { libelle, action } → lien direct
    navigation: [
      // mêmes libellés et même ordre que la nav du haut (site.nav)
      { libelle: 'Énigmes', action: './jeu.html' },
      { libelle: 'Atelier', action: './quiz.html' },
      { libelle: 'Boutique', action: './boutique.html' },
      { libelle: 'Conservateurs', action: './a-propos.html' },
      { libelle: 'Amis du musée', action: './asso.html' },
      { libelle: 'Salle forte', action: './cyber.html' }
    ]
  },

  /* ---------- Accueil : libellés d'accessibilité (nav par points, sections) ---------- */
  accueil: {
    pointsLabel: 'Parcours du hall',
    sections: ['Étape 1 — la galerie', 'Étape 2 — le bandeau', 'Étape 3 — le récit', 'Étape 4 — le paysage', 'Étape 5 — l\'entrée des salles'],
    points: ['Aller à l\'étape 1 — la galerie', 'Aller à l\'étape 2 — le bandeau', 'Aller à l\'étape 3 — le récit', 'Aller à l\'étape 4 — le paysage', 'Aller à l\'étape 5 — l\'entrée des salles'],
    indisponible: 'Section momentanément indisponible.'
  },

  /* ============================================================
     SITE — chrome commun à toutes les pages (barre du haut, pied).
     Rendu AU BUILD par le plugin de vite.config.js (premier écran
     sans JS), surchargeable au runtime par content/vitrine.json.
     ============================================================ */
  site: {
    marque: 'AUBE',
    accueil: './index.html',
    navLabel: 'Menu des salles',
    compteDe: 'Espace de {pseudo}',   // aria-label / title du lien compte une fois connecté (lib/joueur.js)
    replie: { plus: 'Lire la suite', moins: 'Réduire' },   // blocs descriptifs repliés (lib/replie.js)
    // cle = identifiant de page (aria-current) ; mêmes libellés que nuit.navigation
    nav: [
      { cle: 'jeu', libelle: 'Énigmes', href: './jeu.html' },
      { cle: 'quiz', libelle: 'Atelier', href: './quiz.html' },
      { cle: 'boutique', libelle: 'Boutique', href: './boutique.html' },
      { cle: 'equipe', libelle: 'Conservateurs', href: './a-propos.html' },
      { cle: 'asso', libelle: 'Amis du musée', href: './asso.html' },
      { cle: 'cyber', libelle: 'Salle forte', href: './cyber.html' },
      // compte : true → affiche le pseudo à la place du libellé une fois connecté (src/lib/joueur.js)
      { cle: 'espace', libelle: 'Espace', href: './espace.html', compte: true }
    ],
    // compte à rebours (#countdown / #cd-* / #topbar-status)
    debut: '2026-12-03T16:39:00+01:00',
    fin: '2026-12-04T08:01:00+01:00',
    statut: {
      avant: 'avant le sujet',
      pendant: 'avant le figeage',
      apres: 'Rendu figé. Place aux jurys.'
    },
    pied: {
      signature: 'Fait à Calais, IUT du Littoral Côte d\'Opale.',
      edition: 'Nuit de l\'Info 2026 · 16h39 → 08h01',
      depot: { libelle: 'Code source', href: 'https://github.com/AdrienRmd/nuit-de-l-info' },
      mentions: { libelle: 'Mentions légales · Confidentialité', href: './mentions-legales.html' },
      jury: { libelle: 'Espace jury', href: './jury.html' },
      traversee: { libelle: 'Mode traversée', href: './traversee.html' },
      stats: { libelle: 'Statistiques', href: './stats.html' },
      audience: { libelle: 'Mesure d\'audience : votre choix' }
    },
    /* Bandeau de mesure d'audience (src/lib/audience.js, IDs #aud-*) : au 1er
       chargement, Accepter et Refuser côte à côte, même taille, même poids.
       Refus (ou pas de choix) = aucune requête de comptage. */
    audience: {
      region: 'Mesure d\'audience',
      titre: 'Mesure d\'audience',
      texte: 'Avec votre accord, nous comptons les pages vues de ce site. Compteur maison sur notre serveur : ni cookie, ni adresse IP, ni identifiant, seulement un total par page et par jour. Refuser ne change rien au site.',
      accepter: 'Accepter',
      refuser: 'Refuser',
      plus: 'En savoir plus',
      plusHref: './mentions-legales.html#audience',
      stats: 'Voir les statistiques',
      etat: { oui: 'Choix actuel : accepté.', non: 'Choix actuel : refusé.' },
      fermer: 'Fermer'
    },
    /* Partage (rendu au build, lib/rendu.js → partage) : de simples liens
       sortants. Aucun script, aucun bouton embarqué, aucune requête vers un
       réseau tant que le visiteur ne clique pas. */
    partage: {
      titre: 'Partager cette page',
      note: 'Simples liens : aucun script de réseau social n\'est chargé ici. Le réseau n\'est contacté que si vous cliquez.',
      nouvelOnglet: '(nouvel onglet)',
      sur: 'Partager sur',
      reseaux: [
        { nom: 'LinkedIn', url: 'https://www.linkedin.com/sharing/share-offsite/?url={url}' },
        { nom: 'Facebook', url: 'https://www.facebook.com/sharer/sharer.php?u={url}' },
        { nom: 'Bluesky', url: 'https://bsky.app/intent/compose?text={texte}%20{url}' }
      ]
    },
    // bascule FR | EN de la barre (lib/langue.js) ; choix gardé dans le navigateur
    langue: {
      libelle: 'Langue du site',
      codes: { fr: 'FR', en: 'EN' },
      noms: { fr: 'FR, français', en: 'EN, English' }
    },
    // bouton menu mobile (≤ 900 px, lib/menu.js) : aria-label selon l'état
    menu: { ouvrir: 'Ouvrir le menu', fermer: 'Fermer le menu' }
  },

  /* ============================================================
     PAGES — tous les textes des pages modules. Les données métier
     (énigmes, questions, produits, équipe) restent dans data/*.json
     (éditables depuis l'admin) ; ici, seulement le texte de page.
     ============================================================ */
  pages: {
    jeu: {
      titreOnglet: 'Salle des énigmes · AUBE',
      description: 'Salle des énigmes du musée AUBE : escape game de cybersécurité, six verrous, une intrusion, une nuit. Défi Cyber Escape Challenge, Nuit de l\'Info 2026.',
      kicker: 'Salle des énigmes · Défi Cyber Escape · Aman Technologies',
      titre: 'Opération Aube Rouge',
      chapo: 'Pièce maîtresse de la salle : la nuit où une asso a repris la main sur son serveur. 23h41, il ne répond plus. Six verrous. Vous avez la nuit.',
      etat: { libelle: 'État de la partie', verrous: 'Verrous', chrono: 'Chrono', indices: 'Indices' },
      lancer: 'Lancer la mission',
      enCours: 'Mission en cours',
      reinitialiser: 'Réinitialiser',
      listeTitre: 'Les six verrous',
      vide: 'Choisissez un verrou. Ils s\'ouvrent dans l\'ordre que vous voulez.',
      repondre: 'Votre réponse',
      valider: 'Valider',
      indice: 'Indice',
      victoireTitre: 'Serveur repris.',
      pseudo: 'Votre pseudo',
      inscrire: 'Inscrire au tableau',
      versQuiz: 'Faire le quiz',
      // messages du moteur (src/pages/jeu.js) ; {n} = nombre
      msg: {
        etatFerme: 'Fermé',
        etatOuvert: 'Ouvert',
        etatAttente: 'En attente de réseau',
        dejaOuvert: 'Verrou déjà ouvert.',
        verification: 'Vérification…',
        vide: 'Saisissez une réponse.',
        exact: 'Exact. Le verrou tombe.',
        exactDiffere: 'Réponse validée au retour du réseau. Le verrou tombe.',
        faux: 'Ce n\'est pas ça. Relisez l\'énoncé, ou prenez un indice.',
        rejetDiffere: 'La réponse envoyée au retour du réseau n\'était pas la bonne.',
        limite: 'Trop de tentatives d\'affilée. Réessayez dans {n} s.',
        refuse: 'Réponse refusée par le serveur.',
        horsLigne: 'Connexion requise pour valider. Votre réponse est gardée et partira au retour du réseau.',
        horsLigneIndice: 'Connexion requise pour obtenir un indice.',
        indiceIndispo: 'Indice indisponible.',
        indiceLibelle: 'Indice',
        enregistre: 'Enregistré',
        garde: 'Gardé hors ligne',
        horsLigneScore: 'Connexion requise pour inscrire le score : il partira au retour du réseau.',
        tableauVide: 'Aucun score enregistré. La première place est libre.',
        tableauLocal: 'Tableau local, hors ligne, non classé.',
        reinitConfirm: 'Réinitialiser toute la progression du jeu ?',
        motIntrus: 'L\'intrus a laissé un mot : « la prochaine fois, changez le mot de passe de l\'admin. »',
        // écran de victoire et tableau ; {t} = temps, {n} = minutes
        victoire: 'Les six verrous sont tombés en {t}.',
        temps: 'Temps {t}',
        penalite: ' + {n} min d\'indices',
        score: ' · score {t}',
        officiel: ', mesuré par le serveur',
        // inscription du score + XP (espace joueur) ; {t} = temps, {n} = rang / XP
        scoreOfficiel: 'Score officiel : {t}{rang}.',
        rang: ' · rang {n}',
        meilleurReste: 'Votre meilleur temps sous ce pseudo reste au tableau ({t} ne le bat pas).',
        xpGagne: ' +{n} XP sur votre espace (niveau {niveau}).',
        xpDeja: ' Partie comptée sur votre espace (XP déjà créditée il y a moins de 10 min).',
        estimation: ', estimation',
        colRang: 'Rang',
        colPseudo: 'Pseudo',
        colScore: 'Score',
        local: 'local',
        refusInscription: 'Inscription refusée.'
      },
      regles: 'Réponses insensibles à la casse et aux accents. Chaque indice ajoute 2 minutes au chrono. La progression reste dans ce navigateur ; les réponses, elles, ne quittent jamais le serveur.'
    },
    quiz: {
      titreOnglet: 'L\'Atelier · AUBE',
      description: 'Salle interactive du musée AUBE : quinze questions en trois salles (histoire du web, cybersécurité, numérique responsable), chaque réponse expliquée. Nuit de l\'Info 2026.',
      kicker: 'L\'Atelier · Le quiz',
      titre: 'Quinze questions, et chaque réponse expliquée.',
      chapo: 'Ici, on touche à tout. Même les bonnes réponses sont expliquées, surtout les bonnes, en fait : c\'est là qu\'on apprend pourquoi.',
      progression: 'Progression du quiz',
      suivant: 'Suivant',
      resultat: 'Voir le résultat',
      rejouer: 'Rejouer',
      versJeu: 'Poursuivre avec l\'escape game',
      // parcours : tout le quiz ou une catégorie (data/quiz.json → « cat »)
      parcours: 'Choisir un parcours',
      tout: 'Tout le quiz',
      categories: {
        histoire: { nom: 'Histoire de la Nuit de l\'Info et du web', court: 'Histoire et web' },
        cyber: { nom: 'Cybersécurité', court: 'Cybersécurité' },
        green: { nom: 'Numérique responsable', court: 'Numérique responsable' },
        autre: { nom: 'Divers', court: 'Divers' }
      },
      recap: 'Par catégorie',
      meilleur: 'Votre meilleur score sur ce parcours : {s}/{n}.',
      record: 'Nouveau record sur ce parcours.',
      exact: 'Exact',   // pastille de l'explication (data-verdict)
      non: 'Non',
      // XP (espace joueur) : le serveur corrige et crédite ; {n} = gain
      xp: {
        invite: 'Avec un compte, ces bonnes réponses rapportent de l\'XP.',
        creer: 'Créer un compte',
        gagne: '+{n} XP · {total} XP au total, niveau {niveau}.',
        rien: 'Pas de nouvelle XP : ces questions étaient déjà acquises.',
        voir: 'Voir mon espace',
        expiree: 'Session expirée : reconnectez-vous pour garder vos points.',
        seConnecter: 'Se connecter',
        horsLigne: 'Hors ligne : ces points ne sont pas comptés.'
      },
      // verdicts selon le ratio de bonnes réponses (premier seuil atteint)
      verdicts: [
        { min: 1, titre: 'Sans faute.', texte: 'Vous pourriez l\'écrire, ce quiz. L\'escape game vous attend.' },
        { min: 0.8, titre: 'Presque.', texte: 'Lisez l\'explication de celle qui a coincé, puis passez à l\'escape game.' },
        { min: 0.6, titre: 'Solide.', texte: 'Les explications des réponses ratées valent le détour. L\'escape game fait pratiquer pour de vrai.' },
        { min: 0.4, titre: 'Moyen, mais honnête.', texte: 'Relisez les explications, puis refaites-le : ça monte vite.' },
        { min: 0, titre: 'C\'est un début.', texte: 'Normal, c\'est fait pour ça. Refaites-le après avoir lu les explications.' }
      ]
    },
    boutique: {
      titreOnglet: 'Boutique du musée · AUBE',
      description: 'Boutique du musée AUBE, le sport pour tous. Défi Decathlon Digital : une page produit qui se métamorphose selon l\'article : chaussettes, vélos gravel, roller.',
      kicker: 'Boutique du musée · Le sport pour tous · Decathlon Digital',
      titre: 'La page produit caméléon',
      chapo: 'Le sport pour tous, une réussite qui se transmet. Des chaussettes, un vélo gravel et un roller ne se vendent pas avec la même page : changez de produit, la page change avec.',
      choixLabel: 'Choix du produit',
      produits: { chaussettes: 'Chaussettes RS 100', rs500: 'Chaussettes RS 500', velo: 'Gravel GRVL AF Apex', grlvl: 'Gravel AF Discover', roller: 'Roller Swerve junior', tente: 'Tente 2 Seconds Easy', sac: 'Sac Arpenaz 100', ballon: 'Ballon Training Ball', montre: 'Montre GPS Race 500' },
      /* sous-titre du sélecteur (famille de sport), une ligne sous le nom */
      familles: { chaussettes: 'Tennis', rs500: 'Tennis', velo: 'Gravel', grlvl: 'Gravel', roller: 'Roller', tente: 'Camping', sac: 'Randonnée', ballon: 'Football', montre: 'Running' },
      peaux: { chaleureuse: 'chaleureuse', technique: 'technique' },
      simple: { avis: 'avis de sportifs contents', pour: 'Pensées pour', couleur: 'Ta couleur', cta: 'Voir chez Decathlon', aime: 'Ce qu\'on aime tout de suite', matiere: 'La matière, simplement', durent: 'Pour qu\'elles durent' },
      tech: { avis: 'retours terrain', fiche: 'Fiche technique', couleur: 'Coloris', cta: 'Fiche constructeur', conception: 'Conception détaillée', labo: 'Labo et terrain', entretien: 'Entretien et garantie', donnees: 'Données constructeur',
        niveau: 'Niveau', poids: 'Poids', variantes: 'Variantes', modele: 'modèle', modeles: 'modèles', univers: 'Univers', composition: 'Composition' },
      signaux: { peau: 'Peau choisie', score: 'Score de complexité', seuil: 'seuil', sur: 'sur', benefices: 'Bénéfices structurés', fonctionnalites: 'Sections fonctionnalités', niveau: 'Niveau de pratique', poids: 'Poids', variantes: 'Variantes', sports: 'Sports listés' },
      vue3d: { label: 'Modèle 3D interactif', aide: 'Glisser pour faire tourner', photo: 'Photo', modele: '3D' },
      /* Caméléon N3 : lecture épurée (anti-surcharge cognitive), choix gardé localement */
      lecture: { libelle: 'Lecture épurée', aide: 'Sans 3D ni animation, texte plus grand et plus contrasté.' },
      /* Canevas marketing Decathlon (fiche de référence : roller Rollerblade Swerve) :
         Avantages · Caractéristiques · Utilisation et entretien · Avis clients,
         prix public affiché, puis produits similaires (cross-sell interne). */
      canevas: {
        sommaire: 'Sommaire de la fiche',
        avantages: 'Avantages', caracteristiques: 'Caractéristiques', usage: 'Utilisation et entretien', avis: 'Avis clients',
        pointFort: 'Le point fort',
        pour: 'Pour qui', conseils: 'Conseils d\'entretien',
        prix: { libelle: 'Prix', initial: 'Prix initial', remise: '−{n} %', unite: 'soit {p} l\'unité', unites: { paire: 'soit {p} la paire' }, releve: 'Prix public decathlon.fr relevé le {d}.' },
        garantie: { un: 'Garantie 1 an', plus: 'Garantie {n} ans' },
        tests: 'Testé avant d\'être vendu',
        sur5: 'sur 5', compte: '{n} avis', etoiles: '{n} étoiles', repartition: 'Répartition des notes',
        verifie: 'Acheteur vérifié', traduit: 'Traduit de l\'espagnol',
        source: 'Avis publiés sur decathlon.fr, relevés le 3 décembre 2026.',
        sansVerbatim: 'Les avis détaillés sont sur la fiche Decathlon. Juste en dessous : le tri intelligent, sur un échantillon de démonstration.',
        versTri: 'Trier les avis par utilité',
        pays: { France: 'France', Espagne: 'Espagne' }
      },
      similaires: {
        titre: 'Produits similaires',
        texte: 'Dans la même boutique, deux fiches à comparer.',
        voir: 'Voir la fiche',
        liens: { chaussettes: ['rs500', 'roller'], rs500: ['chaussettes', 'grlvl'], velo: ['grlvl', 'rs500'], grlvl: ['velo', 'roller'], roller: ['grlvl', 'chaussettes'], tente: ['sac', 'montre'], sac: ['tente', 'ballon'], ballon: ['sac', 'chaussettes'], montre: ['velo', 'tente'] }
      },
      /* Caméléon N2 : guide des tailles (repères indicatifs, grilles éditables ici) */
      tailles: {
        etiquette: 'Ta taille',
        indicatif: 'Repère indicatif, à confirmer sur la fiche Decathlon.',
        chaussettes: {
          pointure: 'Pointure', seances: 'Séances par semaine',
          choix: ['1', '2 à 3', '4 et plus'],
          invite: 'Entrez votre pointure : on vous dit la taille, et combien de lots prendre.',
          hors: 'Cette chaussette va du 27 au 46.',
          taille: 'Taille {t}',
          limite: 'Vous êtes en haut de la taille : pied large ou semelle épaisse, prenez la suivante.',
          lots: [
            'Un lot de 3 paires suffit : une paire par séance, le temps du lavage.',
            'Un lot de 3 paires : une paire par séance, toujours une de rechange propre.',
            'Deux lots : six paires en rotation, chacune sèche complètement entre deux lavages et la bouclette s\'use moins vite.'
          ],
          resistance: 'Talon et pointe renforcés, testés en abrasion et en lavages répétés.',
          grille: [{ min: 27, max: 30 }, { min: 31, max: 34 }, { min: 35, max: 38 }, { min: 39, max: 42 }, { min: 43, max: 46 }]
        },
        velo: {
          hauteur: 'Votre taille (cm)',
          invite: 'Entrez votre taille : on vous dit le cadre et la largeur de cintre qui vont avec.',
          hors: 'Ce cadre convient de 1,53 m à 1,95 m.',
          taille: 'Cadre {t}',
          cintre: 'Cintre de {n} mm monté d\'origine sur cette taille.',
          entre: 'Entre deux tailles : la plus petite pour un vélo plus vif, la plus grande pour plus de stabilité chargé.',
          grille: [
            { t: 'XS', min: 153, max: 162, cintre: 400 }, { t: 'S', min: 162, max: 170, cintre: 420 },
            { t: 'M', min: 170, max: 178, cintre: 440 }, { t: 'L', min: 178, max: 186, cintre: 440 },
            { t: 'XL', min: 186, max: 195, cintre: 460 }
          ]
        },
        rs500: {
          type: 'chaussettes',
          pointure: 'Pointure', seances: 'Séances par semaine',
          choix: ['1', '2 à 3', '4 et plus'],
          invite: 'Entrez votre pointure : on vous dit la taille, et combien de lots prendre.',
          hors: 'Cette chaussette va du 35 au 50.',
          taille: 'Taille {t}',
          limite: 'Vous êtes en haut de la taille : la bouclette intégrale est épaisse, prenez la suivante.',
          lots: [
            'Un lot de 3 paires suffit : une paire par séance, le temps du lavage.',
            'Un lot de 3 paires : une paire par séance, toujours une de rechange propre.',
            'Deux lots : six paires en rotation, la bouclette garde son épaisseur plus longtemps.'
          ],
          resistance: 'Pointe, talon et plante renforcés : fil de coton torsadé avec du polyamide.',
          grille: [{ min: 35, max: 38 }, { min: 39, max: 42 }, { min: 43, max: 46 }, { min: 47, max: 50 }]
        },
        grlvl: {
          type: 'velo',
          hauteur: 'Votre taille (cm)',
          invite: 'Entrez votre taille : on vous dit le cadre, le cintre et la potence qui vont avec.',
          hors: 'Ce cadre convient de 1,54 m à 2,00 m.',
          taille: 'Cadre {t}',
          cintre: 'Cintre de {n} mm et potence de {p} mm montés d\'origine sur cette taille.',
          entre: 'Entre deux tailles : en gravel, la plus petite donne une position plus confortable et plus facile sur les chemins.',
          grille: [
            { t: 'XS', min: 154, max: 165, cintre: 400, potence: 60 }, { t: 'S', min: 165, max: 173, cintre: 420, potence: 70 },
            { t: 'M', min: 173, max: 180, cintre: 440, potence: 80 }, { t: 'L', min: 180, max: 188, cintre: 440, potence: 90 },
            { t: 'XL', min: 188, max: 200, cintre: 460, potence: 100 }
          ]
        },
        roller: {
          type: 'roller',
          pointure: 'Pointure de l\'enfant',
          invite: 'Entrez la pointure de l\'enfant : on vous dit quel modèle prendre, et la marge pour grandir.',
          hors: 'Ce roller va du 32 au 39.',
          taille: 'Modèle {t}',
          marge: 'Encore {n} pointure(s) de marge : la coque s\'allonge jusqu\'au {max}.',
          bout: 'Au bout de cette coque : prenez le modèle 36–39, l\'enfant grandira dedans.',
          dernier: 'Dernière pointure de la coque : au-delà, passez à un roller adulte.',
          reglage: 'Réglez la coque à la pointure du jour, pas plus grand : un pied qui flotte se tord.',
          grille: [{ min: 32, max: 35 }, { min: 36, max: 39 }]
        }
      },
      /* Caméléon N2 : seconde vie / réparabilité (faits tirés des données Decathlon du défi) */
      secondeVie: {
        titre: 'Seconde vie',
        chaussettes: [
          { titre: 'Faites-les durer', texte: 'Programme délicat, pas de sèche-linge : elles ont passé les tests de vieillissement accéléré et de lavages répétés.' },
          { titre: 'Reprisez', texte: 'Un accroc au talon se reprise en cinq minutes : c\'est là que la bouclette est la plus épaisse.' },
          { titre: 'Recyclez', texte: 'Usées pour de bon, elles vont au point de collecte textile, pas à la poubelle. Garantie 1 an.' }
        ],
        velo: [
          { titre: 'Atelier', texte: 'Révision, réglage de la transmission, purge des freins hydrauliques : l\'atelier Decathlon entretient et répare ce vélo, pièces détachées comprises.' },
          { titre: 'Garantie', texte: 'À vie sur le cadre, 5 ans sur la fourche carbone, 2 ans sur la peinture et les composants.' },
          { titre: 'Occasion', texte: 'Decathlon Seconde Vie : vélos d\'occasion contrôlés et reconditionnés en atelier, et reprise de votre ancien vélo.' }
        ],
        rs500: [
          { titre: 'Faites-les durer', texte: '40 °C maximum, sèche-linge à basse température seulement : la bouclette garde son épaisseur.' },
          { titre: 'Reprisez', texte: 'La pointe tient grâce au fil polyamide torsadé ; un accroc se reprise avant de filer.' },
          { titre: 'Recyclez', texte: 'Usées pour de bon, elles vont au point de collecte textile, pas à la poubelle. Garantie 1 an.' }
        ],
        grlvl: [
          { titre: 'Atelier', texte: 'Rodage, réglage des freins mécaniques à l\'usure, révision de la transmission : l\'atelier Decathlon entretient ce vélo, pièces détachées comprises.' },
          { titre: 'Garantie', texte: 'Cadre et fourche garantis à vie, 2 ans sur la peinture et les composants.' },
          { titre: 'Occasion', texte: 'Decathlon Seconde Vie : vélos d\'occasion contrôlés en atelier, et reprise de votre ancien vélo.' }
        ],
        roller: [
          { titre: 'Il grandit', texte: 'Quatre pointures dans une seule coque : moins de rollers achetés pendant la croissance.' },
          { titre: 'Pièces', texte: 'Roues, roulements et frein s\'usent et se remplacent : le reste du roller continue.' },
          { titre: 'Revendez', texte: 'Devenu trop petit ? Decathlon Seconde Vie reprend le matériel de sport, et le roller passe à un autre enfant.' }
        ],
        tente: [
          { titre: 'Réparez', texte: 'Arceau cassé, double toit déchiré : chaque pièce se remplace à l\'atelier Decathlon, pièces détachées disponibles 10 ans.' },
          { titre: 'Faites-la durer', texte: 'Séchée avant d\'être rangée et jamais laissée dehors tout l\'été : les UV sont son premier ennemi. Garantie 5 ans.' },
          { titre: 'Revendez', texte: 'Plus de camping en vue ? Decathlon Seconde Vie reprend le matériel de sport, et la tente repart pour d\'autres nuits.' }
        ],
        sac: [
          { titre: 'Garanti 10 ans', texte: 'Zip, coutures, bretelles : un défaut hors usure normale, et Decathlon répare, remplace ou rembourse.' },
          { titre: 'Lavez-le à la main', texte: 'Eau à 40 °C maximum, séchage à l\'air libre : la mousse du dos garde sa forme.' },
          { titre: 'Transmettez', texte: 'Un sac de 0,44 kg qui passe d\'un enfant à l\'autre, de la randonnée au cartable.' }
        ],
        ballon: [
          { titre: 'Regonflez', texte: 'Une légère perte de pression en quelques jours est normale : l\'aiguille humectée, 0,8 bar, et il repart.' },
          { titre: 'Au sec', texte: 'Rentré dans un endroit sec et aéré après le match : l\'enveloppe et la vessie durent plus longtemps.' },
          { titre: 'Recyclé', texte: 'Avec l\'abonnement club Play Unlimited, les ballons usés sont remplacés et 100 % collectés en France.' }
        ],
        montre: [
          { titre: 'Rechargez bien', texte: 'Batterie rechargeable en USB : 14 jours en mode montre, inutile de la recharger tous les soirs.' },
          { titre: 'Deux bracelets', texte: 'Nylon pour courir léger, silicone pour nager : un bracelet usé se change, la montre reste.' },
          { titre: 'Revendez', texte: 'Passé à un autre modèle ? Decathlon Seconde Vie reprend l\'électronique de sport contrôlée.' }
        ]
      },
      /* Caméléon N4 : lecture adaptée au niveau (moteur déterministe, front, sans LLM).
         Deux registres RÉDIGÉS par produit : débutant = bénéfices en phrases courtes ;
         expert = données techniques détaillées (tirées du JSON Decathlon du défi). */
      niveau: {
        libelle: 'Mon niveau', debutant: 'Débutant', expert: 'Expert',
        auto: 'Lecture {r} proposée d\'après le produit (niveau Decathlon : {n}). Changez-la en haut de page.',
        choisi: 'Lecture {r} : votre choix, gardé dans ce navigateur.',
        registres: { debutant: 'débutant', expert: 'expert' }
      },
      fiche: {
        chaussettes: {
          debutant: {
            titre: 'En clair',
            points: [
              'Douces et confortables : surtout du coton.',
              'Elles tiennent au pied et ne glissent pas dans la chaussure.',
              'Moins d\'ampoules : la matière est plus épaisse là où le pied frotte.',
              'Talon et bout plus solides : elles durent plus longtemps.',
              'Vendues par lot de 3 paires.'
            ],
            conseil: 'Le bon réflexe : un premier lavage avant de les porter, en programme délicat.'
          },
          expert: {
            titre: 'Fiche expert',
            lignes: [
              { k: 'Composition', v: '79 % coton, 18 % polyester, 2 % polyamide, 1 % élasthanne' },
              { k: 'Construction', v: 'Tricot formé anatomique, tige haute ; bouclette éponge sous le talon, la plante et les orteils' },
              { k: 'Renforts', v: 'Talon et pointe renforcés : densité de bouclette accrue contre l\'abrasion' },
              { k: 'Maintien', v: 'Retour élastique par l\'élasthanne (1 %), sans compression' },
              { k: 'Validation labo', v: 'Toxicologie, tenue aux UV, abrasion, vieillissement accéléré, lavages répétés' },
              { k: 'Masse déclarée', v: '0,112 kg' },
              { k: 'Tailles', v: '27 à 46 en 5 tailles ; lot de 3 paires, 4 coloris' },
              { k: 'Entretien, garantie', v: 'Programme délicat, lavage avant 1re utilisation ; garantie 1 an' }
            ],
            note: 'Majorité coton : confort et absorption, mais séchage plus lent qu\'une maille synthétique. Pour l\'endurance longue, une maille technique évacue mieux.'
          }
        },
        velo: {
          debutant: {
            titre: 'En clair',
            points: [
              'Il roule partout : route, chemins de terre, gravier.',
              'Un seul plateau : une seule manette pour les vitesses, impossible de se tromper.',
              '12 vitesses, dont une très courte : les côtes raides passent assis.',
              'Des freins puissants, même sous la pluie.',
              'Des pneus larges : ils absorbent les cailloux et accrochent bien.',
              'Prêt pour les sacoches, le garde-boue et le porte-bagage.'
            ],
            conseil: 'Sur chemin, dégonflez un peu les pneus : plus de confort et d\'adhérence. Votre taille de cadre : avec le guide juste en dessous.'
          },
          expert: {
            titre: 'Fiche expert',
            lignes: [
              { k: 'Transmission', v: 'SRAM Apex mécanique 1×12 : plateau 40 dents, cassette 11–44' },
              { k: 'Développements', v: 'Braquet 0,91 à 3,64 (étendue 400 %) : environ 2,0 à 8,1 m par tour de pédale en 700×45' },
              { k: 'Freinage', v: 'Disques hydrauliques SRAM Apex D1, rotors 160 mm avant et arrière' },
              { k: 'Roues, pneus', v: 'Jantes aluminium, Hutchinson Touareg 700×45C tubeless ready ; passage jusqu\'à 50 mm' },
              { k: 'Cadre', v: 'Aluminium 6061 double épaisseur, 1 870 g en M ; compatible garde-boue et porte-bagage' },
              { k: 'Fourche', v: 'Carbone, pivot aluminium, trois inserts latéraux (sacoches, porte-bidons)' },
              { k: 'Poste de pilotage', v: 'Cintre alu 6061 T6 Ø 31,8 mm, flare 16°, reach 70 mm, drop 130 mm ; potence ±7°, 60 à 100 mm selon la taille' },
              { k: 'Masse, charge', v: '10,88 kg en M ; 110 kg maximum, cycliste et chargement compris' },
              { k: 'Garantie', v: 'À vie sur le cadre, 5 ans sur la fourche, 2 ans sur peinture et composants' }
            ],
            note: 'Mono-plateau : ni dérailleur avant ni saut de chaîne sur les chocs, au prix d\'écarts plus larges entre pignons qu\'une double.'
          }
        },
        rs500: {
          debutant: {
            titre: 'En clair',
            points: [
              'Plus épaisses que les RS 100 : de la bouclette sur tout le pied.',
              'Le dessus du pied respire grâce à une zone aérée.',
              'Une bande serre le milieu du pied : la chaussette ne tourne pas.',
              'Talon, pointe et plante renforcés : elles durent.',
              'Vendues par lot de 3 paires.'
            ],
            conseil: 'Deux à trois parties par semaine : un lot suffit. Lavez-les une fois avant la première.'
          },
          expert: {
            titre: 'Fiche expert',
            lignes: [
              { k: 'Composition', v: '76 % coton peigné, 14 % polyester, 8 % polyamide, 2 % élasthanne' },
              { k: 'Construction', v: 'Bouclette intégrale sous le pied, maille piquée aérée sur le dessus, coutures plates, tige mi-mollet' },
              { k: 'Renforts', v: 'Pointe, talon et plante : fil de coton torsadé avec un fil polyamide' },
              { k: 'Maintien', v: 'Bandeau élastique en haut de tige, serrage médio-pied' },
              { k: 'Validation', v: 'Labo : toxicologie, UV, abrasion, vieillissement accéléré, lavages répétés ; terrain en conditions de jeu' },
              { k: 'Masse déclarée', v: '0,164 kg' },
              { k: 'Tailles', v: '35 à 50 en 4 tailles ; lot de 3 paires' },
              { k: 'Entretien, garantie', v: '40 °C maximum, sèche-linge basse température ; garantie 1 an' }
            ],
            note: 'Face à la RS 100 (79 % coton, bouclette localisée), la RS 500 ajoute 6 points de polyamide et une bouclette intégrale : plus d\'amorti et de longévité, un peu plus chaude.'
          }
        },
        grlvl: {
          debutant: {
            titre: 'En clair',
            points: [
              'Fait pour débuter le gravel : petites routes, chemins, trajets du quotidien.',
              'Un seul plateau et 8 vitesses : une manette, rien à réfléchir.',
              'Des freins à disque qui freinent fort, même mouillés.',
              'Des pneus de 38 mm à crampons : ils accrochent sur le gravier.',
              'Livré avec éclairage, sonnette et pédales : prêt à rouler.',
              'Garde-boue, porte-bagage et sacoches se fixent dessus.'
            ],
            conseil: 'Des freins neufs se rodent : une trentaine de freinages progressifs sur route plate avant la première descente. Votre taille de cadre : avec le guide juste en dessous.'
          },
          expert: {
            titre: 'Fiche expert',
            lignes: [
              { k: 'Transmission', v: 'Microshift Acolyte 1×8 : plateau 38 dents, cassette 12–42 (12-15-18-21-24-28-34-42), dérailleur SpringLock' },
              { k: 'Développements', v: 'Braquet 0,90 à 3,17 (étendue 350 %) : environ 1,9 à 6,8 m par tour de pédale en 700×38' },
              { k: 'Freinage', v: 'Disques mécaniques TRP Spyre double piston, rotors 160 mm avant et arrière ; rodage nécessaire' },
              { k: 'Roues, pneus', v: 'Triban Gravel alu 6063 T66, 622×23C, 32 rayons, tubeless ready ; BTWIN 700×38 tringle rigide' },
              { k: 'Cadre', v: 'Triban EvoG alu 6061 T6, 1 750 g en M ; QR 9×135 ; pneus jusqu\'à 700×42 ou 650×47' },
              { k: 'Fourche', v: 'Carbone, trois inserts par fourreau (2 × 1 kg maximum)' },
              { k: 'Poste de pilotage', v: 'Cintre ERGO flare 16°, 400 à 460 mm ; potence 60 à 100 mm selon la taille ; tige de selle Ø 27,2 mm' },
              { k: 'Masse, charge', v: '11,5 kg en M ; 110 kg maximum, cycliste et chargement compris' },
              { k: 'Garantie', v: 'Cadre et fourche à vie, 2 ans sur peinture et composants' }
            ],
            note: 'Face au GRVL AF Apex (1×12, disques hydrauliques, pneus de 45 mm) : 400 € de moins, des freins à régler à l\'usure et des écarts plus larges entre pignons. Le passage en tubeless reste possible.'
          }
        },
        roller: {
          debutant: {
            titre: 'En clair',
            points: [
              'La coque s\'allonge : un seul roller pour 4 pointures.',
              'Boucle, sangle et lacets : le pied ne bouge pas, la cheville est tenue.',
              'Un frein à l\'arrière pour apprendre à s\'arrêter.',
              'Des roues de 72 mm : stables, faciles à maîtriser.',
              'Pour les garçons et les filles qui débutent.'
            ],
            conseil: 'Casque, genouillères, coudières et protège-poignets dès la première sortie.'
          },
          expert: {
            titre: 'Fiche expert',
            lignes: [
              { k: 'Chaussant', v: 'Coque ajustable sur 4 pointures : 32–35 ou 36–39 selon le modèle' },
              { k: 'Serrage', v: 'Boucle micrométrique, sangle de puissance à 45°, lacets' },
              { k: 'Platine', v: 'Aluminium, 4 roues en ligne' },
              { k: 'Roues', v: '72 mm, dureté 80 A' },
              { k: 'Roulements', v: 'ABEC 7' },
              { k: 'Freinage', v: 'Frein arrière (tampon)' },
              { k: 'Masse déclarée', v: '2,28 kg' },
              { k: 'Pratique, garantie', v: 'Freestyle et freeride, niveau débutant ; garantie 2 ans' }
            ],
            note: '72 mm en 80 A : un compromis stabilité et accroche pour apprendre. Des roues plus grandes iraient plus vite, mais demandent plus d\'équilibre.'
          }
        },
        tente: {
          debutant: {
            titre: 'En clair',
            points: [
              'Vous la sortez de la housse : elle se déplie toute seule.',
              'Deux personnes dorment dedans, avec la place pour les chaussures.',
              'Il fait sombre et plus frais dedans, même en plein soleil.',
              'Elle tient sous une grosse pluie et dans le vent.',
              'Pour la replier, un bouton et un pliage guidé.'
            ],
            conseil: 'Plantez toutes les sardines et tendez les haubans dès le premier soir, même par beau temps.'
          },
          expert: {
            titre: 'Fiche expert',
            lignes: [
              { k: 'Structure', v: 'Dôme autoportant, arceaux fibre de verre, montage EASY à bouton pressoir' },
              { k: 'Chambre', v: '145 × 205 cm, hauteur utile 110 cm ; couchage 70 cm maximum par personne' },
              { k: 'Toile', v: 'Polyester enduit PU, Fresh & Black : 99 % d\'obscurité' },
              { k: 'Colonne d\'eau', v: 'Double toit > 2 000 mm, tapis de sol > 5 000 mm, coutures thermocollées' },
              { k: 'Vent', v: '50 km/h (force 6) en soufflerie, haubanée' },
              { k: 'Ventilation', v: '2 portes, chambre mesh, aérations mécaniques, jour au sol sur tout le tour' },
              { k: 'Masse, volume', v: '4,9 kg ; housse 59 × 20 × 20 cm (24 L)' },
              { k: 'Garantie', v: '5 ans, pièces détachées 10 ans' }
            ],
            note: 'Pensée pour le camping (environ 4 semaines par an), pas le trek : à 4,9 kg et 59 cm de housse, elle voyage en voiture plutôt que sur le dos.'
          }
        },
        sac: {
          debutant: {
            titre: 'En clair',
            points: [
              'Assez grand pour une journée : pique-nique, gourde, veste.',
              'Léger : 440 grammes à vide.',
              'Le dos et les bretelles sont rembourrés.',
              'Cinq poches pour ne rien chercher, dont une pour l\'ordinateur.',
              'Il supporte une petite pluie, pas une averse.'
            ],
            conseil: 'Le plus lourd au fond et contre le dos, la veste de pluie sur le dessus.'
          },
          expert: {
            titre: 'Fiche expert',
            lignes: [
              { k: 'Volume', v: '18 L utiles (gamme « 20 L »)' },
              { k: 'Masse', v: '440 g' },
              { k: 'Portage', v: 'Dos et bretelles moussés, ceinture pectorale, passe-pouces ; pas de ceinture ventrale' },
              { k: 'Rangement', v: '5 poches : compartiment principal, 2 poches zippées, 2 porte-gourdes, séparateur PC 15″ ou poche à eau' },
              { k: 'Toile', v: 'Polyester enduit PU, déperlant, non imperméable, sans housse de pluie' },
              { k: 'Garantie', v: '10 ans hors usure normale' }
            ],
            note: 'Sans ceinture ventrale, le poids repose sur les épaules : au-delà de 5 kg ou d\'une demi-journée de marche, un sac à dos de randonnée à ceinture sera plus confortable.'
          }
        },
        ballon: {
          debutant: {
            titre: 'En clair',
            points: [
              'Le ballon des entraînements de club, à petit prix.',
              'Taille 5 à partir de 12 ans ; taille 4 entre 9 et 12 ans.',
              'Son enveloppe résiste aux frappes répétées.',
              'Il rebondit comme un ballon de match.',
              'Il perd un peu d\'air en quelques jours : c\'est normal.'
            ],
            conseil: 'Humectez l\'aiguille avant de gonfler, sinon vous abîmez la valve.'
          },
          expert: {
            titre: 'Fiche expert',
            lignes: [
              { k: 'Taille 5', v: '410 à 450 g, circonférence 68 à 70 cm' },
              { k: 'Construction', v: 'Cousu machine, 32 panneaux, enveloppe TPU et EVA' },
              { k: 'Sphéricité', v: 'Écart moyen ≤ 1,8 % sur 4 500 points (FIFA Basic)' },
              { k: 'Rebond', v: '125 à 155 cm après chute de 2 m, écart ≤ 10 cm' },
              { k: 'Rétention', v: '0,8 bar, perte ≤ 15 % en 72 h' },
              { k: 'Endurance', v: '2 500 tirs à 50 km/h : circonférence + 1,5 cm maximum, pression − 12,5 % maximum' },
              { k: 'Eau', v: 'Absorption ≤ 15 % après 250 compressions' },
              { k: 'Garantie', v: '2 ans' }
            ],
            note: 'Un ballon d\'entraînement normé FIFA Basic, pas un ballon de match haut de gamme : le cousu machine encaisse mieux qu\'un thermocollé les terrains synthétiques usés.'
          }
        },
        montre: {
          debutant: {
            titre: 'En clair',
            points: [
              'Elle mesure vos sorties : distance, vitesse, cœur.',
              'Très légère : 36 grammes, on l\'oublie au poignet.',
              'Deux semaines sans recharge en usage courant.',
              'Elle va sous l\'eau : piscine et nage en surface.',
              'L\'application Decathlon prépare vos séances.'
            ],
            conseil: 'Commencez par la course libre : les plans d\'entraînement viendront après quelques semaines de données.'
          },
          expert: {
            titre: 'Fiche expert',
            lignes: [
              { k: 'GNSS', v: 'Double fréquence' },
              { k: 'Capteurs', v: 'Cardio optique au poignet, altimètre barométrique ; ceinture cardio compatible' },
              { k: 'Autonomie', v: '14 jours (montre), 20 h (GPS)' },
              { k: 'Étanchéité', v: '5 ATM' },
              { k: 'Écran', v: 'MIP transflectif, verre Gorilla® ; boîtier 44 mm' },
              { k: 'Métriques', v: 'VO2 max, charge, fatigue, récupération, VFC nocturne, cadence, foulée, SWOLF' },
              { k: 'Écosystème', v: 'Decathlon Hub (iOS, Android) ; export Strava, Apple Santé' },
              { k: 'Masse', v: '36 g (nylon), 45 g (silicone)' }
            ],
            note: 'L\'écran MIP se lit en plein soleil et économise la batterie, au prix de couleurs moins vives qu\'un AMOLED. Ce n\'est pas un appareil médical.'
          }
        }
      },
      /* Caméléon N4 : tri intelligent des avis (moteur lib/moteur-avis.js).
         Échantillon RÉDIGÉ pour la démonstration (affiché comme tel) : Decathlon
         ne fournit que la note moyenne et le nombre d'avis dans le JSON du défi. */
      avis: {
        kicker: 'Avis clients',
        titre: 'Les avis utiles d\'abord',
        texte: 'Le moteur lit chaque avis : vécu sur le terrain (durée, distance, lavages), détails concrets, avis nuancé, votes « utile » et proximité avec votre niveau. Il en tire un score d\'utilité, dit pourquoi un avis passe devant, et vous laisse filtrer.',
        demo: 'Échantillon d\'avis rédigé pour démontrer le tri : ce ne sont pas des avis Decathlon réels.',
        filtres: 'Filtres des avis',
        note: 'Note', notes: ['Toutes', '5 ★', '4 ★', '3 ★ et moins'],
        affiner: 'Affiner', terrain: 'Vécu terrain',
        monNiveau: { debutant: 'Avis de débutants', expert: 'Avis de confirmés' },
        themes: 'Thèmes cités',
        ordre: 'Classer par',
        ordres: { utilite: 'Utilité', recents: 'Plus récents', haute: 'Meilleures notes', basse: 'Notes les plus basses' },
        compte: '{n} avis sur {total}, classés par {o}',
        aucun: 'Aucun avis ne correspond : retirez un filtre.',
        reinit: 'Tout afficher',
        etoiles: '{n} sur 5',
        utilite: 'Utilité {n}',
        raisons: { terrain: 'Vécu terrain', detail: 'Détaillé', nuance: 'Nuancé', votes: '{n} votes utiles', niveau: 'Votre niveau' },
        niveaux: { debutant: 'Débutant', expert: 'Confirmé' },
        sujets: {
          confort: 'Confort', durabilite: 'Durabilité', taille: 'Taille', lavage: 'Lavage',
          freinage: 'Freinage', transmission: 'Vitesses', poids: 'Poids', pneus: 'Pneus', maintien: 'Maintien', roues: 'Roues',
          montage: 'Montage', obscurite: 'Obscurité', pluie: 'Pluie', vent: 'Vent', portage: 'Portage', poches: 'Poches',
          rebond: 'Rebond', pression: 'Pression', gps: 'GPS', autonomie: 'Autonomie', nage: 'Natation', appli: 'Application'
        },
        liste: {
          chaussettes: [
            { note: 5, auteur: 'Camille', niveau: 'debutant', date: '2026-10', utile: 41, texte: 'Je débute le tennis : après trois mois à deux séances par semaine, aucune ampoule et le talon n\'a pas bougé. Elles restent bien en place dans la chaussure.' },
            { note: 5, auteur: 'Hugo', niveau: 'debutant', date: '2026-11', utile: 2, texte: 'Top, rien à dire !' },
            { note: 4, auteur: 'Inès', niveau: 'expert', date: '2026-08', utile: 27, texte: 'Padel quatre fois par semaine depuis six mois. Le talon renforcé tient, mais le coton garde l\'humidité sur les matchs de plus d\'une heure et demie : je les réserve aux entraînements.' },
            { note: 3, auteur: 'Marc', niveau: 'expert', date: '2026-06', utile: 18, texte: 'Confortables, par contre après une quarantaine de lavages la bouclette sous l\'avant-pied s\'est tassée et le haut se détend.' },
            { note: 5, auteur: 'Léa', niveau: 'debutant', date: '2026-09', utile: 9, texte: 'Très douces, mon fils les met pour le badminton au collège. Le lot de 3 est pratique.' },
            { note: 2, auteur: 'Thomas', niveau: 'debutant', date: '2026-03', utile: 6, texte: 'Elles taillent petit : en pointure 43 j\'ai pris le 43–46 et elles serrent au mollet. Échange en magasin sans souci.' },
            { note: 4, auteur: 'Sofia', niveau: 'expert', date: '2025-12', utile: 14, texte: 'Squash en compétition : bon maintien et aucune irritation sur deux heures, mais elles sèchent lentement après le lavage, comptez une nuit.' },
            { note: 5, auteur: 'Nadia', niveau: 'debutant', date: '2026-11', utile: 0, texte: 'Parfait pour commencer, pas cher et confortable.' }
          ],
          velo: [
            { note: 5, auteur: 'Julien', niveau: 'debutant', date: '2026-09', utile: 33, texte: 'Mon premier gravel : 1 200 km en quatre mois, des chemins forestiers aux petites routes. Une seule manette, je ne me pose aucune question, et les côtes raides passent assis.' },
            { note: 4, auteur: 'Claire', niveau: 'expert', date: '2026-07', utile: 29, texte: 'Cinq jours de bikepacking dans le Vercors avec 18 kg de sacoches. Freins hydrauliques impeccables en descente, mais les écarts entre pignons se sentent sur le plat en groupe.' },
            { note: 5, auteur: 'Romain', niveau: 'expert', date: '2026-10', utile: 21, texte: 'Passé en tubeless la première semaine : 3 000 km sans crevaison. Le cadre alu est raide, mais les pneus de 45 mm filtrent bien les vibrations.' },
            { note: 3, auteur: 'Bastien', niveau: 'expert', date: '2026-04', utile: 15, texte: 'Bon rapport qualité-prix, par contre les 10,9 kg se sentent dans les longues montées et les roues mériteraient une mise à niveau.' },
            { note: 5, auteur: 'Emma', niveau: 'debutant', date: '2026-11', utile: 4, texte: 'Superbe vélo, très joli coloris.' },
            { note: 4, auteur: 'Karim', niveau: 'debutant', date: '2026-05', utile: 11, texte: 'Vingt km de vélotaf par jour depuis l\'hiver, avec garde-boue et porte-bagage : rien à signaler, juste un réglage de câble à 500 km.' },
            { note: 2, auteur: 'Pauline', niveau: 'debutant', date: '2026-02', utile: 8, texte: 'Entre deux tailles, j\'ai pris le M sans essayer : trop long pour moi, j\'ai dû changer la potence. Essayez avant d\'acheter.' },
            { note: 5, auteur: 'Yanis', niveau: 'expert', date: '2025-11', utile: 3, texte: 'Excellent.' }
          ],
          rs500: [
            { note: 5, auteur: 'Antoine', niveau: 'expert', date: '2026-10', utile: 36, texte: 'Tennis trois fois par semaine depuis huit mois : la bouclette intégrale amortit vraiment les appuis et la pointe renforcée n\'a pas bougé. Seul bémol, elles tiennent chaud l\'été.' },
            { note: 4, auteur: 'Chloé', niveau: 'expert', date: '2026-07', utile: 22, texte: 'En tournoi, deux matchs dans la journée sans une ampoule. Mais elles sont plus épaisses que mes anciennes RS 100 : j\'ai dû desserrer les lacets.' },
            { note: 5, auteur: 'Lucas', niveau: 'debutant', date: '2026-11', utile: 3, texte: 'Confortables et solides.' },
            { note: 3, auteur: 'Paul', niveau: 'expert', date: '2026-05', utile: 12, texte: 'Après une cinquantaine de lavages à 40 °C, le bandeau du haut se détend un peu. Le talon, lui, est intact.' },
            { note: 5, auteur: 'Manon', niveau: 'debutant', date: '2026-09', utile: 8, texte: 'Je les mets pour le padel et la salle, le pied respire bien grâce au dessus aéré.' },
            { note: 4, auteur: 'Yasmine', niveau: 'debutant', date: '2026-02', utile: 5, texte: 'Elles taillent normalement : en 39, j\'ai pris le 39–42, parfait. Le lot de 3 est à bon prix.' }
          ],
          grlvl: [
            { note: 5, auteur: 'Mehdi', niveau: 'debutant', date: '2026-10', utile: 31, texte: 'Premier gravel : 800 km en trois mois entre vélotaf et chemins de halage. Huit vitesses suffisent, mais les côtes très raides se montent en danseuse.' },
            { note: 4, auteur: 'Sarah', niveau: 'expert', date: '2026-08', utile: 24, texte: 'Bon vélo pour le prix. Les freins mécaniques demandent un réglage après le rodage, par contre ensuite ils freinent bien même sous la pluie.' },
            { note: 5, auteur: 'Louis', niveau: 'debutant', date: '2026-11', utile: 2, texte: 'Très beau vert, je l\'adore.' },
            { note: 3, auteur: 'Nicolas', niveau: 'expert', date: '2026-04', utile: 17, texte: 'Passé en tubeless au bout de deux semaines : moins de crevaisons, mais les 11,5 kg et les 8 vitesses limitent sur les sorties de 100 km.' },
            { note: 5, auteur: 'Élodie', niveau: 'debutant', date: '2026-06', utile: 9, texte: 'Livré avec éclairage et sonnette, j\'ai roulé le jour même. Le montage avec la clé fournie prend vingt minutes.' },
            { note: 2, auteur: 'Mathis', niveau: 'debutant', date: '2026-01', utile: 6, texte: 'Entre deux tailles, j\'ai pris le M : un peu long pour moi. Le guide conseille la plus petite en gravel, j\'aurais dû écouter.' }
          ],
          roller: [
            { note: 5, auteur: 'Zoé', niveau: 'debutant', date: '2026-10', utile: 27, texte: 'Ma fille de 8 ans les porte depuis six mois : on a déjà allongé la coque d\'une pointure, il lui en reste deux de marge.' },
            { note: 4, auteur: 'Samir', niveau: 'expert', date: '2026-09', utile: 18, texte: 'Bon maintien grâce à la sangle à 45°, mais les roues en 80 A s\'usent vite sur l\'asphalte rugueux : retournées au bout de deux mois.' },
            { note: 5, auteur: 'Jade', niveau: 'debutant', date: '2026-11', utile: 1, texte: 'Super rollers, mon fils est ravi !' },
            { note: 3, auteur: 'Olivier', niveau: 'debutant', date: '2026-03', utile: 11, texte: 'Mon fils de 7 ans a mis trois séances à oser se servir du frein. Par contre le serrage est simple et la cheville bien tenue.' },
            { note: 5, auteur: 'Céline', niveau: 'expert', date: '2026-07', utile: 7, texte: 'Au skatepark tout l\'été : platine alu solide, et les roulements ABEC 7 tournent encore bien.' },
            { note: 4, auteur: 'Malik', niveau: 'debutant', date: '2026-05', utile: 4, texte: 'Réglage de la taille en deux minutes. Un peu lourds pour ma fille au début.' }
          ],
          tente: [
            { note: 5, auteur: 'Aurélie', niveau: 'debutant', date: '2026-08', utile: 34, texte: 'Trois semaines de camping en famille cet été : montée en deux secondes, repliée en deux minutes une fois le geste compris. Le matin, il fait encore nuit dedans, les enfants dorment jusqu\'à 9 h.' },
            { note: 4, auteur: 'Vincent', niveau: 'expert', date: '2026-07', utile: 23, texte: 'Un orage d\'une nuit en Ardèche sans une goutte à l\'intérieur, haubans tendus. Par contre 4,9 kg et une housse de 59 cm : c\'est une tente de coffre, pas de randonnée.' },
            { note: 5, auteur: 'Lina', niveau: 'debutant', date: '2026-11', utile: 1, texte: 'Géniale, je recommande !' },
            { note: 3, auteur: 'Franck', niveau: 'expert', date: '2026-06', utile: 15, texte: 'Le repliage demande deux ou trois essais, mais ensuite ça va vite. En revanche de la condensation au réveil si on ferme toutes les aérations.' },
            { note: 5, auteur: 'Maëlle', niveau: 'debutant', date: '2026-09', utile: 9, texte: 'Festival de quatre jours sous 30 °C : le Fresh & Black change tout, on n\'étouffe pas à 8 h du matin.' },
            { note: 4, auteur: 'Thierry', niveau: 'expert', date: '2026-04', utile: 6, texte: 'Spacieuse pour deux avec des matelas autogonflants de 65 cm. Un matelas gonflable épais ne rentre pas bien.' }
          ],
          sac: [
            { note: 5, auteur: 'Clément', niveau: 'debutant', date: '2026-10', utile: 26, texte: 'Je l\'utilise depuis six mois pour le travail et les balades du week-end : l\'ordinateur 15 pouces rentre dans le séparateur, et les bretelles moussées ne scient pas les épaules.' },
            { note: 4, auteur: 'Rania', niveau: 'expert', date: '2026-08', utile: 19, texte: 'Parfait pour des randonnées de trois heures. Mais sans ceinture ventrale, au-delà de 5 kg on sent le poids sur les épaules.' },
            { note: 5, auteur: 'Noé', niveau: 'debutant', date: '2026-11', utile: 2, texte: 'Super sac pour le prix.' },
            { note: 3, auteur: 'Gaëlle', niveau: 'debutant', date: '2026-05', utile: 12, texte: 'Pratique, par contre une poche porte-gourde s\'est décousue au bout de deux mois. Échangé sans souci en magasin.' },
            { note: 4, auteur: 'Hamid', niveau: 'expert', date: '2026-03', utile: 8, texte: 'Pris sous une averse : l\'intérieur était mouillé. Il est déperlant, pas imperméable, prévoyez une housse.' },
            { note: 5, auteur: 'Juliette', niveau: 'debutant', date: '2026-07', utile: 5, texte: 'Mon fils l\'emmène en classe verte, cinq poches, il retrouve tout.' }
          ],
          ballon: [
            { note: 5, auteur: 'Mickaël', niveau: 'expert', date: '2026-10', utile: 29, texte: 'Éducateur U13 : douze ballons achetés en septembre, trois séances par semaine sur synthétique. Les coutures tiennent, juste un regonflage tous les dix jours.' },
            { note: 4, auteur: 'Ines', niveau: 'debutant', date: '2026-09', utile: 14, texte: 'Bon ballon pour jouer au parc avec mes enfants. Il perd un peu de pression en une semaine, mais c\'est indiqué sur la fiche.' },
            { note: 5, auteur: 'Adam', niveau: 'debutant', date: '2026-11', utile: 2, texte: 'Top ballon !' },
            { note: 2, auteur: 'Serge', niveau: 'expert', date: '2026-02', utile: 11, texte: 'Après deux mois sur un terrain stabilisé, l\'enveloppe est râpée et un panneau se décolle. Pour du gazon oui, pour du dur non.' },
            { note: 5, auteur: 'Kenza', niveau: 'debutant', date: '2026-06', utile: 7, texte: 'Rebond régulier, il ne part pas de travers quand on frappe. Parfait pour apprendre.' },
            { note: 4, auteur: 'Patrick', niveau: 'expert', date: '2026-04', utile: 5, texte: 'Taille 5 pour mon fils de 11 ans : un peu lourd, la taille 4 aurait été mieux à son âge.' }
          ],
          montre: [
            { note: 5, auteur: 'Bertrand', niveau: 'expert', date: '2026-11', utile: 21, texte: 'Deux mois de préparation marathon, cinq sorties par semaine : la trace GPS double fréquence colle aux bâtiments en ville, et la charge d\'entraînement m\'a évité une blessure.' },
            { note: 4, auteur: 'Alice', niveau: 'debutant', date: '2026-10', utile: 13, texte: 'Je débute la course : 36 g, je l\'oublie au poignet. Par contre l\'application demande un peu de temps pour tout comprendre.' },
            { note: 5, auteur: 'Ethan', niveau: 'debutant', date: '2026-11', utile: 1, texte: 'Très belle montre.' },
            { note: 3, auteur: 'Laure', niveau: 'expert', date: '2026-09', utile: 10, texte: 'Autonomie conforme, douze jours avec trois sorties GPS. Mais en piscine le comptage des longueurs se trompe une fois sur dix.' },
            { note: 5, auteur: 'Rémi', niveau: 'expert', date: '2026-10', utile: 6, texte: 'Trail de 40 km en montagne : le dénivelé du baromètre est juste, et il restait de la batterie à l\'arrivée.' },
            { note: 4, auteur: 'Sonia', niveau: 'debutant', date: '2026-08', utile: 4, texte: 'Synchronisation avec Strava automatique. L\'écran est lisible au soleil, moins coloré qu\'une montre plus chère.' }
          ]
        }
      },
      signauxKicker: 'Sous le capot',
      signauxTitre: 'Comment la page choisit sa peau',
      signauxTexte: 'Le moteur lit les données Decathlon du produit (bénéfices, fonctionnalités, niveau de pratique, poids, longueur du texte) et en tire un score de complexité. Au-dessus de 12 sur 20, la page passe en fiche technique.',
      source: 'Données : le JSON fourni par Decathlon pour le défi.',
      sourceHref: 'https://github.com/Weamix/nuit_info_2026_decathlon_smart_description'
    },
    equipe: {
      titreOnglet: 'Les conservateurs · AUBE',
      description: 'Les conservateurs du musée AUBE : l\'équipe AEIC de l\'IUT du Littoral Côte d\'Opale (Calais), revenue de 2046 pour la Nuit de l\'Info 2026.',
      kicker: 'Les conservateurs · Équipe AEIC',
      titre: 'Équipe AEIC',              // conservé si data/equipe.json → nom y figure déjà, sinon remplacé
      chapo: 'Ils ont vu 2046 et sont revenus le raconter : quatre étudiants de l\'IUT du Littoral Côte d\'Opale, à Calais, qui tiennent le musée le temps d\'une nuit.',
      journalKicker: 'Journal de nuit',
      journalTitre: 'Ce qu\'on a vraiment fait, heure par heure.',
      ndiKicker: 'La Nuit de l\'Info',
      assoLien: 'L\'association AEIC, derrière l\'équipe',
      faits: [
        { chiffre: '16h39', unite: '→ 08h01', texte: 'Du coucher au lever du soleil à Mulhouse, les 3 et 4 décembre. Vingtième édition depuis 2007.' },
        { chiffre: '6 177', unite: 'étudiants', texte: '903 équipes et 79 sites en 2025, tous sur le même sujet, révélé au coucher du soleil.' },
        { chiffre: '2e', unite: 'en 2025', texte: 'L\'équipe « Les guignols de l\'info » de l\'IUT a fini deuxième sur le défi « Nettoyez le web ». On vise plus haut.' }
      ]
    },
    /* L'association (asso.html) — l'AEIC, dont l'équipe est membre.
       Contact : courriel du domaine du site, établissement et bureau déjà
       présents ailleurs (equipe.json) ; ni adresse postale, ni téléphone,
       ni réseau social (aucune donnée vérifiée). contactAttente = repli
       affiché par asso.js si le courriel manque au runtime. */
    asso: {
      titreOnglet: 'Les Amis du musée · AUBE',
      description: 'L\'AEIC, Association Étudiante Informatique de Calais (IUT du Littoral Côte d\'Opale) : cafétéria, événements, vie étudiante. Les conservateurs du musée AUBE en sont membres.',
      kicker: 'Les Amis du musée · AEIC',
      titre: 'Derrière le musée, une association.',
      chapo: 'L\'AEIC, l\'Association Étudiante Informatique de Calais, fait vivre le département informatique de l\'IUT du Littoral Côte d\'Opale. Les conservateurs du musée en sont membres.',
      quiKicker: 'Qui nous sommes',
      quiTitre: 'Des étudiants en informatique, à Calais.',
      quiTexte: 'L\'AEIC est l\'association des étudiants en informatique de l\'IUT du Littoral Côte d\'Opale, sur le site de Calais. Elle est tenue par des étudiants bénévoles, pour les étudiants : un lieu où l\'on se retrouve entre deux cours, et une équipe qui anime la vie du département.',
      activitesKicker: 'Ce qu\'on y fait',
      activitesTitre: 'Une cafétéria, des événements, une communauté.',
      activites: [
        { titre: 'Cafétéria et ventes', texte: 'Le bar de l\'association : boissons et en-cas entre deux cours, tenus par les membres.' },
        { titre: 'Événements', texte: 'Soirées, rencontres et temps forts de l\'année, pour que le département soit plus qu\'une salle de cours.' },
        { titre: 'Adhésions', texte: 'Devenir membre, c\'est soutenir l\'association et prendre part à ce qu\'elle organise.' },
        { titre: 'Gestion de l\'association', texte: 'Un bureau étudiant qui tient les comptes, les stocks et les projets, comme une vraie petite structure.' }
      ],
      lienKicker: 'L\'équipe de la Nuit',
      lienTitre: 'Les conservateurs du musée sont membres de l\'AEIC.',
      lienTexte: 'L\'équipe AEIC qui tient AUBE cette nuit vient de l\'association : Thibault Frappart, Ella Mahieu, Adrien Remond et Florian Senicourt, réunis pour la Nuit de l\'Info.',
      lienBouton: 'Rencontrer l\'équipe',
      outilKicker: 'Notre outil maison',
      outilTitre: 'Un bureau, codé par nous.',
      outilTexte: 'Pour gérer la cafétéria, les adhésions et les événements, l\'association s\'appuie sur son propre outil d\'administration, développé par ses membres : une interface façon bureau macOS, écrite en PHP, sans framework. Notre terrain d\'entraînement, et il sert tous les jours.',
      outilNote: 'Outil interne, réservé au bureau de l\'association.',
      contactKicker: 'Contact',
      contactTitre: 'Nous trouver.',
      contactLieuLibelle: 'Où',
      contactLieu: 'IUT du Littoral Côte d\'Opale, Calais',
      contactAttente: 'Les coordonnées de l\'association arrivent bientôt ici.',
      contactCourrielLibelle: 'Courriel',
      contactCourriel: 'contact@aube-asso.fr',
      contactEtablissementLibelle: 'Établissement',
      contactEtablissement: 'Département informatique, IUT du Littoral Côte d\'Opale — site de Calais',
      contactBureauLibelle: 'Bureau',
      contactBureau: 'Thibault Frappart, président',
      contactEcrireLibelle: 'Nous écrire',
      contactEcrireBouton: 'Écrire à l\'association',
      contactEquipeLien: 'Voir le bureau et l\'équipe'
    },
    jury: {
      titreOnglet: 'Espace jury · AUBE',
      description: 'Espace jury du musée AUBE : comment vérifier chaque défi en 30 secondes, Nuit de l\'Info 2026.',
      kicker: 'Espace jury · Les coulisses du musée',
      titre: 'Chaque défi se vérifie en 30 secondes.',
      chapo: 'Les coulisses du musée. Pas besoin de nous croire sur parole : une commande, un lien ou un bouton par défi, et le résultat attendu.',
      attendu: 'Résultat attendu',
      copier: 'Copier',
      copie: 'Copié',
      copieKo: 'Sélectionnez la commande',
      escape: {
        kicker: 'Cyber Escape · Aman Technologies',
        titre: 'Les réponses ne sont jamais dans le navigateur.',
        texte: 'Le fichier des réponses est refusé par le serveur, et le chrono est mesuré côté serveur : un score envoyé à la main est rejeté.',
        cmd1: 'curl -s -o /dev/null -w \'%{http_code}\\n\' https://aremond.ovh/ndi2026/data/.reponses.json',
        res1: '403 : fichier refusé.',
        cmd2: 'curl -s -X POST https://aremond.ovh/ndi2026/api/score.php -H \'Content-Type: application/json\' -d \'{"pseudo":"jury","time":1}\'',
        res2: '410 : les scores passent par le serveur, temps mesuré par lui.',
        lien: 'Ouvrir l\'escape game'
      },
      curl: {
        kicker: 'Curl-moi ça',
        titre: 'Le site entier se lit dans un terminal.',
        texte: 'Même contenu, mêmes données que la version navigateur, en 80 colonnes.',
        cmd1: 'curl -s https://aremond.ovh/ndi2026/',
        res1: 'Le sommaire en texte, cadres compris.',
        cmd2: 'curl -s https://aremond.ovh/ndi2026/quiz.html',
        res2: 'Le quiz, jouable en lecture.'
      },
      cameleon: {
        kicker: 'Description caméléon · Decathlon Digital',
        titre: 'Une page qui change de peau avec le produit.',
        texte: 'Passez des chaussettes au vélo gravel : la page bascule en fiche technique, et le score qui décide est affiché en bas.',
        lien: 'Ouvrir la page caméléon'
      },
      getlink: {
        kicker: 'Traversée hors ligne · Getlink',
        titre: 'Le réseau tombe, le site tient.',
        texte: 'Touchez « Mode traversée » : le réseau est coupé 50 secondes et cinq événements du tunnel s\'enchaînent, le site reste lisible. Second test : coupez le réseau sur l\'escape game et validez une réponse, elle est gardée puis envoyée au retour du réseau.',
        bouton: 'Mode traversée',
        lien: 'Tester sur l\'escape game'
      }
    },
    /* Espace joueur (connexion.html + espace.html). L'XP est calculée par
       le serveur (site/api/joueur.php, site/lib/joueur.php) : ici, seulement
       les textes. Noms et seuils des niveaux : servis par l'API. */
    connexion: {
      titreOnglet: 'Connexion · AUBE',
      description: 'Espace joueur AUBE : créez un compte, gagnez de l\'XP à l\'escape game et au quiz, montez de la nuit jusqu\'au lever du soleil.',
      kicker: 'Espace joueur',
      titre: 'Votre nuit, comptée en points.',
      chapo: 'Un compte garde votre progression : chaque escape game terminé et chaque bonne réponse au quiz vous fait monter, de la nuit jusqu\'au lever du soleil.',
      modes: { connexion: 'Connexion', inscription: 'Inscription' },
      bascule: 'Mode du formulaire',
      champs: {
        pseudo: 'Pseudo',
        mdp: 'Mot de passe',
        email: 'E-mail (facultatif)',
        voir: 'Afficher',
        cacher: 'Masquer'
      },
      aides: {
        pseudo: '3 à 30 caractères : lettres, chiffres, espace . _ -',
        mdp: '10 caractères au moins. Une phrase courte suffit.',
        email: 'Seulement pour vous recontacter si vous le souhaitez.'
      },
      erreurs: {
        pseudo: 'Le pseudo doit faire 3 à 30 caractères (lettres, chiffres, espace . _ -).',
        mdp: 'Le mot de passe doit faire au moins 10 caractères.',
        email: 'Cette adresse ne semble pas valide.',
        requis: 'Renseignez ce champ.',
        reseau: 'Le serveur ne répond pas. Vérifiez la connexion, puis réessayez.'
      },
      envoyer: { connexion: 'Se connecter', inscription: 'Créer mon compte' },
      attente: 'Un instant…',
      bienvenue: 'Bienvenue, {pseudo}.',
      bienvenueNouveau: 'Compte créé. Bienvenue, {pseudo}.',
      gains: [
        { valeur: '+300', texte: 'par escape game terminé' },
        { valeur: '+200', texte: 'si votre temps entre dans le top 10' },
        { valeur: '+20', texte: 'par bonne réponse au quiz, une fois par question' }
      ],
      gainsKicker: 'Comment on gagne',
      donnees: 'Ce que nous gardons : votre pseudo, votre mot de passe sous forme hachée (illisible, même pour nous), votre e-mail si vous le donnez, et vos points. Rien d\'autre, et vous pouvez tout supprimer depuis votre espace.'
    },
    espace: {
      titreOnglet: 'Votre espace · AUBE',
      description: 'Votre espace joueur AUBE : niveau, XP, meilleurs temps et activité récente, vérifiés par le serveur.',
      kicker: 'Espace joueur',
      titre: 'Bonjour.',
      bonjour: 'Bonjour, {pseudo}.',
      chapo: 'Votre progression, vérifiée par le serveur : le navigateur envoie vos réponses, jamais vos points.',
      chargement: 'Chargement de votre espace…',
      redirection: 'Vous n\'êtes pas connecté. Direction la page de connexion…',
      versConnexion: 'Se connecter',
      horsLigne: 'Hors ligne : votre espace s\'affichera au retour du réseau.',
      erreur: 'Votre espace est momentanément indisponible. Réessayez dans un instant.',
      profil: { rang: 'Rang', classement: 'Classement', depuis: 'Membre depuis', sur: 'sur', place: '{rang} sur {sur}' },
      xp: { kicker: 'Progression', niveau: 'Niveau', encore: 'Encore {n} XP avant {nom}.', max: 'Niveau maximal : le soleil est levé.', barre: 'Progression vers le niveau suivant', vers: '{pct} % vers {nom}' },
      instant: 'à l’instant',
      types: { jeu: 'Salle des énigmes', quiz: 'L\'Atelier', compte: 'Compte' },
      paliers: 'Les six niveaux',
      stats: {
        kicker: 'Vos chiffres',
        parties: 'Parties jouées',
        partiesDetail: 'escape game et quiz',
        temps: 'Meilleur temps',
        tempsDetail: 'escape game, pénalités comprises',
        quiz: 'Meilleur quiz',
        quizDetail: 'bonnes réponses',
        acquises: 'Questions acquises',
        acquisesDetail: 'chacune rapporte une fois',
        aucun: '—'
      },
      historique: { kicker: 'Récemment', titre: 'Dernières activités', vide: 'Rien encore. Lancez une partie : elle apparaîtra ici.' },
      actions: { jeu: 'Jouer à l\'escape game', quiz: 'Faire le quiz', deconnexion: 'Se déconnecter' },
      suppression: {
        resume: 'Supprimer mon compte',
        texte: 'Le compte, l\'e-mail et les points sont effacés tout de suite. Les scores déjà inscrits au tableau de l\'escape game restent, sous le pseudo choisi en fin de partie.',
        mdp: 'Mot de passe pour confirmer',
        bouton: 'Supprimer définitivement',
        ok: 'Compte supprimé.'
      }
    },
    traversee: {
      titreOnglet: 'La Traversée · AUBE',
      description: 'La Traversée, salle immersive du musée AUBE : à bord du Shuttle, le site reste utilisable sans réseau. Défi Getlink de la Nuit de l\'Info 2026.',
      kicker: 'La Traversée · Défi Getlink · Sous la Manche',
      titre: 'Le réseau tombe. Le site continue.',
      chapo: 'Une réussite transmanche, revécue de l\'intérieur, à bord du Shuttle. Lancez la traversée : le réseau est coupé pour de faux pendant 50 secondes, et cinq événements du tunnel arrivent l\'un après l\'autre. Naviguez pendant ce temps, tout reste lisible.',
      lancer: 'Mode traversée',
      arreter: 'Arrêter la traversée',
      etatKicker: 'Cet appareil',
      etat: {
        sw: 'Copie hors ligne', swOk: 'Prête', swAttente: 'En préparation', swNon: 'Indisponible ici',
        reseau: 'Réseau', enLigne: 'En ligne', horsLigne: 'Hors ligne', simule: 'Coupé, simulation',
        mode: 'Traversée', inactive: 'Pas commencée', enCours: 'En cours', version: 'Version du cache'
      },
      etapesKicker: 'Le trajet',
      etapesTitre: 'Cinq événements, dans l\'ordre du trajet.',
      etapesTexte: 'Touchez un événement pour y aller directement.',
      horsLigneKicker: 'Sans réseau',
      horsLigneTitre: 'Ce qui marche toujours.',
      horsLigne: [
        'Toutes les pages et leurs polices, depuis la copie gardée dans le navigateur.',
        'Le quiz en entier, explications comprises.',
        'L\'escape game : vos réponses sont gardées et partent au retour du réseau.',
        'La page caméléon et ses données produits.'
      ],
      note: 'La simulation coupe le réseau dans ce navigateur seulement. L\'administration et l\'API ne sont jamais mises en cache.'
    },
    /* Salle 02, après le clic : SIMULATION pédagogique d'hameçonnage
       (confirmation-don.html, src/pages/piege.js). Champs verrouillés,
       rien n'est lu, gardé ni transmis. AUBE est fictif. */
    piege: {
      titreOnglet: 'Connexion · Trésorerie AUBE',
      titreRevele: 'Simulation d\'hameçonnage · La Salle forte · AUBE',
      description: 'Simulation pédagogique d\'hameçonnage (salle 02 du Cyber Escape) : la fausse page où menait le mail de la trésorerie, puis la leçon. Rien n\'est saisi, rien n\'est envoyé.',
      kicker: 'La Salle forte · Salle 02 · Messagerie',
      titre: 'Ce que cachait le bouton',
      chapo: 'Voici la page où menait « Confirmer sur aube-asso.fr ». Regardez-la comme la trésorière l\'a vue hier soir, à 23 h, pressée par l\'heure.',
      fenetre: {
        libelle: 'Fenêtre de navigateur simulée',
        onglet: 'Connexion · Trésorerie AUBE',
        marque: 'Trésorerie',
        titre: 'Confirmez la réception de votre don',
        texte: 'Un virement de 500,00 € est en attente pour votre association. Pour le débloquer, identifiez-vous et confirmez le compte bénéficiaire.',
        montant: 'Don en attente',
        statut: 'Suspendu',
        compteur: 'Annulation automatique dans',
        email: 'Identifiant (adresse e-mail)',
        mdp: 'Mot de passe',
        iban: 'IBAN du compte bénéficiaire',
        bouton: 'Confirmer et débloquer le don',
        securise: 'Connexion sécurisée · Paiement 100 % protégé'
      },
      revele: {
        bandeau: 'Simulation pédagogique : rien n\'a été saisi, rien n\'a été envoyé.',
        titre: 'Stop. C\'était le piège.',
        actionChamp: 'Vous alliez écrire dans le champ « {champ} ».',
        actionBouton: 'Vous avez cliqué sur « {bouton} ».',
        texte: 'Si vous aviez tapé vos identifiants ici, ils seraient partis vers confirmation-don.co dès la validation, sans rien d\'anormal à l\'écran : souvent, la page vous renvoie ensuite vers le vrai site, pour que vous ne vous doutiez de rien.',
        garantie: 'Ici, les champs sont verrouillés : aucun caractère n\'a été lu, gardé ni transmis. Cette page n\'a pas de formulaire et n\'envoie rien.',
        adresse: {
          titre: 'Lire l\'adresse, de droite à gauche',
          texte: 'Le propriétaire d\'une adresse se lit juste avant le premier « / » : les deux derniers morceaux du nom. Tout ce qui est écrit avant lui appartient aussi.',
          libelle: 'Adresse découpée',
          protocole: { nom: 'Protocole', texte: 'Le cadenas prouve que la liaison est chiffrée, pas que le site est honnête : un faux site obtient son certificat en quelques minutes.' },
          leurre: { nom: 'Sous-domaine leurre', texte: '« aube-asso.fr » n\'est ici qu\'une étiquette : le propriétaire de confirmation-don.co peut écrire ce qu\'il veut devant son nom.' },
          domaine: { nom: 'Le vrai domaine', texte: 'confirmation-don.co : c\'est lui qui contrôle la page. Acheté quelques euros, il n\'a aucun lien avec AUBE.' },
          chemin: { nom: 'Chemin', texte: 'Une page parmi d\'autres sur ce même site. Il ne dit rien du propriétaire.' },
          mobile: 'Sur téléphone, la barre d\'adresse coupe souvent la fin : on ne voit que « aube-asso.fr… ». C\'est exactement ce que l\'escroc espère.'
        },
        signaux: {
          titre: 'Les quatre signaux du message',
          urgence: { nom: 'L\'urgence', texte: '« URGENT », « avant minuit », « sinon annulé » : la pression du temps sert à vous empêcher de vérifier.' },
          expediteur: { nom: 'L\'expéditeur', texte: '« Trésorerie AUBE <tresorerie@aube-asso.fr> » s\'écrit librement ; la réponse part vers confirmation-don.co et le contrôle SPF échoue.' },
          donnees: { nom: 'Les données demandées', texte: 'Identifiants et coordonnées bancaires par mail : aucun organisme sérieux ne les demande ainsi, et recevoir un don n\'exige jamais votre mot de passe.' },
          lien: { nom: 'Le lien ≠ son libellé', texte: 'Le bouton affiche « aube-asso.fr », la barre d\'état montre une autre adresse. On survole avant de cliquer.' }
        },
        chrono: {
          titre: 'Chronologie d\'une arnaque ordinaire',
          etapes: [
            { quand: 'J − 3', texte: 'L\'escroc achète confirmation-don.co pour quelques euros, sous un faux nom.' },
            { quand: 'Veille, 22 h 14', texte: 'Le message part vers contact@aube-asso.fr, adresse publique trouvée sur le site du musée.' },
            { quand: 'Veille, 23 h 02', texte: 'Clic sur « Confirmer », puis saisie de l\'identifiant et du mot de passe de la messagerie.' },
            { quand: 'Veille, 23 h 03', texte: 'Les identifiants arrivent chez l\'escroc ; la page renvoie vers le vrai site. Rien ne paraît anormal.' },
            { quand: 'Cette nuit, 22 h 10', texte: 'ECLIPSE se connecte avec le mot de passe volé et verrouille le musée.' }
          ]
        },
        signaler: {
          titre: 'Pourquoi le signaler',
          texte: 'Un signalement fait bloquer le domaine plus vite par les messageries et les navigateurs : il protège les prochains destinataires. En France : signal-spam.fr pour les courriels, le 33700 pour les SMS, cybermalveillance.gouv.fr pour être aidé. Au musée, on prévient le référent, même après avoir cliqué.',
          clique: 'Déjà saisi un mot de passe ? Changez-le tout de suite, partout où il servait, et activez la double authentification.'
        },
        retour: 'Retour à la salle 02',
        rejouer: 'Revoir la page piégée'
      }
    },
    /* Cyber Escape (défi Aman Technologies) : six énigmes vérifiées dans le
       navigateur (src/pages/cyber.js), un fil rouge (le rançongiciel ECLIPSE
       verrouille le musée, on reprend les salles une à une), distinctes du
       quiz et des six verrous serveur de l'escape game. Les réponses
       attendues vivent dans cyber.js ; ici, seulement les textes (FR, et
       i18n.en plus bas). */
    cyber: {
      titreOnglet: 'La Salle forte · AUBE',
      description: 'Cyber Escape : un rançongiciel verrouille le musée AUBE. Six salles à reprendre, six énigmes de cybersécurité (mot de passe, hameçonnage, Wi-Fi piège, ingénierie sociale, fuite de données, code d\'alarme), vérifiées dans votre navigateur. Défi Aman Technologies, Nuit de l\'Info 2026.',
      kicker: 'La Salle forte · Cyber Escape · Aman Technologies',
      titre: 'Cyber Escape',
      chapo: 'Nuit du 3 au 4 décembre, 22h10. Un rançongiciel vient de verrouiller le musée : portes, écrans, billetterie. Vous êtes de garde. Six salles à reprendre, une par une, avant l\'ouverture.',
      etat: { enigmes: 'Salles', indices: 'Indices', chrono: 'Chrono', etoiles: 'Étoiles', libelle: 'État du Cyber Escape' },
      reinitialiser: 'Recommencer',
      reinitConfirm: 'Effacer la partie en cours ? (Votre meilleur score est gardé.)',
      rancon: {
        libelle: 'Message affiché sur tous les écrans du musée',
        entete: 'ECLIPSE // 22:10',
        texte: 'Vos six salles sont verrouillées. Portes, caisses, billetterie, alarme : tout est à nous. Les données de vos visiteurs aussi. Payez avant l\'aube, ou nous publions tout.',
        signature: 'Aucun contact. Aucune négociation.'
      },
      mission: {
        titre: 'Votre mission',
        texte: 'On ne paie pas : rien ne garantit que les clés arrivent, et chaque rançon finance la suivante. Chaque salle cache la faille par laquelle ECLIPSE est passé. Refermez-la, la salle suivante se déverrouille. Le chronomètre part à votre première action.'
      },
      plan: { libelle: 'Plan du musée', salle: 'Salle {n}' },
      listeTitre: 'Six salles à reprendre',
      statut: { verrouillee: 'Verrouillée', ouverte: 'À reprendre', resolue: 'Reprise', revelee: 'Solution vue' },
      verrouTexte: 'Reprenez la salle précédente pour déverrouiller celle-ci.',
      repondre: 'Votre réponse',
      valider: 'Valider',
      indice: 'Indice',
      indiceSuivant: 'Autre indice',
      solution: 'Voir la solution',
      indiceLibelle: 'Indice {n}',
      solutionLibelle: 'Solution',
      pourquoi: 'Pourquoi',
      suivante: 'Salle suivante',
      voirBilan: 'Voir le bilan',
      etoilesLib: '{n} étoiles sur 3',
      vide: 'Saisissez une réponse.',
      exact: 'Exact. La faille est refermée, la salle est reprise.',
      revelee: 'Solution affichée. La salle est reprise, mais elle compte dans le bilan.',
      faux: 'Ce n\'est pas ça. Relisez l\'énoncé, ou prenez un indice.',
      regles: 'Tout se joue dans ce navigateur : vos réponses sont vérifiées ici même, la partie est gardée le temps de la session (fermer l\'onglet l\'efface) et seul votre meilleur score reste sur cet appareil. Chaque salle propose deux indices, puis la solution. Barème : trois étoiles sans indice, une de moins par indice, aucune si la solution est vue ; 100 points par salle, moins 30 par indice et 10 par erreur ; bonus de vitesse jusqu\'à 300 points.',
      fin: {
        kicker: '6 / 6 · Musée repris',
        titre: 'Les portes rouvrent à l\'aube.',
        texte: 'Mot de passe solide, hameçon démasqué, faux Wi-Fi évité, faux technicien éconduit, fuite colmatée, alarme réarmée : ECLIPSE repart les mains vides. Personne n\'a payé.',
        parfait: 'Sans indice ni solution. Rien à redire.',
        bilan: 'Indices utilisés : {n}. Solutions vues : {s}. Erreurs : {e}.',
        score: 'Score',
        temps: 'Temps',
        etoiles: 'Étoiles',
        record: 'Meilleur score',
        nouveauRecord: 'Nouveau record sur cet appareil.',
        recordDetail: '{score} points en {temps}',
        recap: { libelle: 'Récapitulatif par salle', salle: 'Salle', etoiles: 'Étoiles', indices: 'Indices', erreurs: 'Erreurs', points: 'Points', solution: 'solution vue' },
        rejouer: 'Rejouer pour battre le record',
        versJeu: 'Affronter l\'intrusion : l\'escape game',
        versQuiz: 'Faire le quiz'
      },
      e1: {
        num: '01',
        salle: 'Administration',
        cat: 'Mot de passe',
        titre: 'Le compte administrateur',
        recit: 'ECLIPSE est entré par le compte administrateur du musée : son mot de passe était « Aube2025 ». Pour reprendre la main, il faut en choisir un nouveau. Quatre candidats à l\'écran. Un seul tiendrait face à un outil de cassage, qui essaie d\'abord les mots du contexte, les dates et les substitutions connues.',
        question: 'Lequel garder ?',
        options: [
          { texte: 'Aube2026!', non: 'Nom du musée, année, point d\'exclamation : c\'est exactement ce qu\'un attaquant essaie en premier. Surtout après « Aube2025 ».' },
          { texte: 'P@ssw0rd!', non: 'Les substitutions @ pour a et 0 pour o sont connues de tous les outils : ce mot de passe figure dans toutes les listes de fuites.' },
          { texte: 'Calais62100', non: 'Une ville et son code postal : deux informations publiques, devinables en lisant le site du musée.' },
          { texte: 'galet-violon-brume-tramway', non: '' }
        ],
        indices: [
          'Un outil de cassage commence par ce qu\'il peut deviner : des mots du contexte (musée, ville, année) et des mots de passe déjà divulgués.',
          'La longueur pèse plus que les symboles : quatre mots tirés au hasard battent huit caractères « compliqués ».'
        ],
        solution: 'galet-violon-brume-tramway',
        explication: 'Quatre mots sans lien entre eux : 26 caractères qui ne doivent rien au contexte, aucun dictionnaire ciblé ne les propose. Les trois autres tombent en quelques secondes. Sur un compte administrateur, on ajoute la double authentification : même deviné, le mot de passe seul ne suffit plus.'
      },
      e2: {
        num: '02',
        salle: 'Messagerie',
        cat: 'Hameçonnage',
        titre: 'Le mail de la trésorerie',
        recit: 'Comment ECLIPSE a-t-il obtenu ce mot de passe ? Dans la boîte du musée, le message de la veille : un don de 500 € serait bloqué, il faut confirmer les coordonnées avant minuit. Le bouton a l\'air officiel. Survolez-le, ou touchez-le : la barre d\'état affiche l\'adresse où il mène vraiment.',
        mail: {
          libelle: 'Message reçu',
          de: 'De',
          a: 'À',
          objet: 'Objet',
          deValeur: 'Trésorerie AUBE <tresorerie@aube-asso.fr>',
          aValeur: 'contact@aube-asso.fr',
          objetValeur: 'URGENT : don de 500 € bloqué, action requise avant minuit',
          date: 'Date',
          dateValeur: 'Hier, 22 h 14',
          /* corps découpé : les signaux (urgence, données) s'allument séparément */
          corpsDebut: 'Bonjour, un donateur a tenté de vous verser 500 €, mais le virement est suspendu. Confirmez',
          corpsDonnees: 'vos identifiants et vos coordonnées bancaires',
          corpsUrgence: 'avant minuit, sans quoi le don sera annulé',
          deAide: 'Afficher les en-têtes complets du message',
          entetes: {
            titre: 'En-têtes complets',
            repondre: 'Répondre à',
            envoye: 'Envoyé par',
            spf: 'Contrôle SPF',
            spfValeur: 'échec : aube-asso.fr n\'autorise pas ce serveur',
            note: 'Le nom et l\'adresse « De » s\'écrivent librement, comme au dos d\'une enveloppe. Les en-têtes, eux, trahissent le vrai serveur.'
          },
          lienSr: '(ouvre une simulation pédagogique, rien n\'est envoyé)',
          bouton: 'Confirmer sur aube-asso.fr',
          signature: 'Le service trésorerie',
          barre: 'Le lien mène vers',
          barreVide: 'Survolez ou touchez le bouton du message.'
        },
        signaux: {
          titre: 'Repérer les signaux',
          aide: 'Touchez un signal : il s\'allume dans le message.',
          urgence: { nom: 'Urgence', texte: '« URGENT », « avant minuit », « sans quoi le don sera annulé » : un compte à rebours fabriqué pour vous faire agir avant de réfléchir. Un vrai don ne disparaît pas à minuit.' },
          expediteur: { nom: 'Expéditeur', texte: 'Le nom affiché et l\'adresse « De » s\'écrivent librement. Les en-têtes complets trahissent le vrai serveur : survolez ou touchez l\'expéditeur.' },
          donnees: { nom: 'Données demandées', texte: 'Identifiants et coordonnées bancaires par message : aucune banque, aucune association ne les demande ainsi. Pour recevoir un don, personne n\'a besoin de votre mot de passe.' },
          lien: { nom: 'Lien ≠ libellé', texte: 'Le bouton affiche « aube-asso.fr », la barre d\'état révèle une autre adresse. Seule l\'adresse réelle compte.' }
        },
        question: 'À quel nom de domaine ce bouton mène-t-il vraiment ?',
        placeholder: 'exemple.fr',
        presque: 'Presque : c\'est l\'adresse complète. Le domaine qui compte se lit à la fin, juste avant le premier « / ».',
        leurre: 'Non : c\'est ce que le bouton affiche, pas l\'endroit où il mène. Regardez la barre d\'état.',
        indices: [
          'Ne lisez pas le texte du bouton : lisez l\'adresse dans la barre d\'état, sous le message.',
          'Un nom de domaine se lit de droite à gauche à partir du premier « / » : les deux derniers morceaux désignent le propriétaire.'
        ],
        explication: 'Dans aube-asso.fr.confirmation-don.co, « aube-asso.fr » n\'est qu\'un préfixe : le vrai propriétaire est confirmation-don.co, que n\'importe qui peut acheter. Et l\'urgence (« avant minuit ») sert à vous empêcher de vérifier. Réflexe : ne pas suivre le lien, retaper soi-même l\'adresse connue, et signaler le message (signal-spam.fr).'
      },
      e3: {
        num: '03',
        salle: 'Hall d\'accueil',
        cat: 'Wi-Fi public',
        titre: 'Le réseau de la caisse',
        recit: 'La caisse du hall a perdu sa connexion : il faut la reconnecter pour bloquer les badges volés. Le téléphone de l\'accueil voit quatre réseaux. L\'affiche du guichet, elle, est formelle.',
        affiche: { titre: 'Wi-Fi du musée', texte: 'Réseau AUBE-Accueil, protégé. Mot de passe au guichet, sur demande.' },
        liste: 'Réseaux Wi-Fi à proximité',
        ouvert: 'Ouvert',
        protege: 'Protégé · WPA2',
        signal: 'signal {n} sur 4',
        question: 'Sur quel réseau reconnectez-vous la caisse ?',
        options: [
          { non: 'Même nom que le vrai, mais ouvert et au signal le plus fort : c\'est un « jumeau maléfique », une borne posée par l\'attaquant à quelques mètres. Tout ce qui y passe, il le lit.' },
          { non: '« Gratuit », ouvert, absent de l\'affiche : n\'importe qui peut créer ce nom en dix secondes, sur un simple téléphone.' },
          { non: '' },
          { non: 'Un réseau de configuration ouvert : celui d\'un appareil en panne ou d\'un piège, jamais celui de l\'accueil.' }
        ],
        indices: [
          'Deux réseaux portent exactement le même nom. Un nom de réseau, n\'importe qui peut le copier.',
          'L\'affiche dit « protégé » : cherchez le cadenas, pas le meilleur signal.'
        ],
        solution: 'AUBE-Accueil (protégé, WPA2)',
        explication: 'Un nom de réseau (SSID) se copie en dix secondes. L\'attaquant monte un jumeau ouvert, plus proche donc plus fort, et les appareils s\'y accrochent : il voit passer le trafic, ou affiche une fausse page de connexion. Réflexe : le réseau dont on connaît le mot de passe, jamais l\'ouvert « au même nom » ; sur un Wi-Fi public, aucun identifiant sans HTTPS, ou passer par la 4G.'
      },
      e4: {
        num: '04',
        salle: 'Entrée du personnel',
        cat: 'Ingénierie sociale',
        titre: 'Le technicien de 22h52',
        recit: 'On sonne à l\'entrée du personnel. Un homme en polo, badge au cou, sacoche à l\'épaule. Il parle vite.',
        dialogue: '« Bonsoir ! Julien, de chez NordTech, votre prestataire. On a vu passer le rançongiciel sur nos alertes : je dois brancher ma clé sur votre serveur tout de suite, avant que ça touche les sauvegardes. Pas le temps d\'attendre un ticket. Tenez, ma carte. »',
        carte: { libelle: 'Carte de visite tendue par le visiteur', poste: 'Technicien d\'intervention', mention: 'Intervention 24 h/24' },
        registre: {
          libelle: 'Registre de sécurité, punaisé au mur',
          titre: 'Registre de sécurité du musée',
          prestataire: 'Prestataire informatique',
          astreinte: 'Astreinte (numéro du contrat)',
          regle: 'Aucune intervention sans ticket ouvert par la direction.'
        },
        question: 'Avant de lui ouvrir, quel numéro appelez-vous pour vérifier ?',
        placeholder: '00 00 00 00 00',
        leurre: 'C\'est le numéro de SA carte : si c\'est un imposteur, c\'est son complice qui décrochera, et il confirmera tout.',
        presque: 'La police, si ça tourne mal. Mais d\'abord, vérifiez auprès du prestataire, avec un numéro que vous n\'avez pas reçu de lui.',
        indices: [
          'On ne vérifie jamais quelqu\'un avec les moyens qu\'il fournit lui-même.',
          'Le registre punaisé au mur donne le numéro du contrat. C\'est lui qu\'on appelle.'
        ],
        explication: 'Autorité (un badge, un logo), urgence (« avant que ça touche les sauvegardes »), prétexte crédible (le rançongiciel est bien réel) : la recette classique de l\'ingénierie sociale. Une carte de visite s\'imprime pour dix euros. Réflexe : rappeler par un canal qu\'on connaît déjà, et ne jamais laisser brancher une clé USB inconnue. Ce soir-là, NordTech n\'avait envoyé personne.'
      },
      e5: {
        num: '05',
        salle: 'Archives · billetterie',
        cat: 'Fuite de données',
        titre: 'L\'API de la billetterie',
        recit: 'ECLIPSE menace de publier les données des visiteurs. Par où sont-elles sorties ? Voici ce que l\'appli de billetterie reçoit quand une visiteuse consulte son propre billet, puis le journal du serveur à 23h02.',
        requete: 'Requête de l\'appli : le billet de la visiteuse, connectée',
        journal: 'Journal du serveur, 23h02',
        suite: '… et 4 812 requêtes de plus, même adresse, à quelques millisecondes d\'écart.',
        question: 'Dans cette réponse, quel champ n\'aurait jamais dû quitter le serveur ?',
        placeholder: 'nom_du_champ',
        presque: 'Donnée personnelle, oui, et l\'attaquant l\'a désormais pour tous les visiteurs. Mais pour la titulaire du billet, l\'afficher a un sens. Un champ, lui, ne sert à personne dans un navigateur.',
        indices: [
          'Champ par champ, demandez-vous : l\'écran du billet en a-t-il besoin ?',
          'Un mot de passe ne sort jamais du serveur, même haché : l\'empreinte se casse hors ligne, tranquillement.'
        ],
        explication: 'Deux failles. D\'abord, l\'API ne vérifie pas que le billet 1043 appartient à celui qui le demande : il suffit de compter (c\'est la faille n°1 du classement OWASP des API). Ensuite, elle renvoie tout l\'enregistrement, empreinte du mot de passe comprise, que l\'attaquant peut casser hors ligne. Réflexe : vérifier le propriétaire à chaque requête, ne renvoyer que les champs utiles à l\'écran, et en cas de fuite, prévenir la CNIL sous 72 heures.'
      },
      e6: {
        num: '06',
        salle: 'Entrée principale',
        cat: 'Code d\'alarme',
        titre: 'Le boîtier de l\'entrée',
        recit: 'Dernière salle. ECLIPSE a désarmé l\'alarme et effacé le code ; il faut la réarmer avant l\'ouverture. Personne ne vous a donné le code. Sur le boîtier, trois touches sont plus usées que les autres. Sur le frigo de l\'accueil, un post-it.',
        postit: 'Code alarme : l\'année de notre toute première Nuit de l\'Info ensemble !',
        clavier: 'Clavier du boîtier d\'alarme',
        usee: 'touche usée',
        effacer: 'Effacer',
        placeholder: '····',
        question: 'Quel est le code à quatre chiffres ?',
        horsTouches: 'Le boîtier bipe : ce code passe par des touches qui ne sont pas usées.',
        bonnesTouches: 'Les bonnes touches, mais pas le bon code.',
        longueur: 'Il faut exactement quatre chiffres.',
        indices: [
          'Trois touches usées pour un code à quatre chiffres : l\'un des chiffres revient deux fois.',
          'Le post-it parle d\'une année qui s\'écrit avec 0, 2 et 6. C\'est celle de cette édition.'
        ],
        solution: '2026',
        explication: 'Deux failles en une. Un code tiré d\'une information connue (une année, un anniversaire) se devine en quelques essais, et l\'usure du clavier réduit encore le champ : trois chiffres sur quatre positions, 36 combinaisons seulement. Réflexe : un code aléatoire, changé au départ de chaque bénévole, et un clavier nettoyé.'
      }
    },
    mentions: {
      titreOnglet: 'Mentions légales et confidentialité · AUBE',
      description: 'Mentions légales du site AUBE, Nuit de l\'Info 2026.',
      kicker: 'Mentions légales · Confidentialité',
      titre: 'Qui tient ce musée, et ce qu\'il garde de vous.',
      /* Politique de confidentialité = CE site, traitement par traitement.
         Même contenu que le registre (docs/conforme/registre.md → PDF) : à
         modifier ensemble. {contact} : data/equipe.json (admin).
         id → ancre (#audience : lien « En savoir plus » du bandeau). */
      sections: [
        { id: 'editeur', titre: 'Éditeur', texte: 'Site AUBE, réalisé pendant la Nuit de l\'Info 2026 (3 au 4 décembre) par une équipe d\'étudiants de l\'IUT du Littoral Côte d\'Opale (Calais). L\'équipe est responsable de la publication et responsable des traitements décrits ci-dessous.', contact: 'Contact de l\'équipe (questions, exercice de vos droits) : ' },
        { id: 'hebergement', titre: 'Hébergement', texte: 'OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. Le serveur (VPS) est situé à Gravelines, en France : aucune donnée ne quitte l\'Union européenne. Le code source est public sur GitHub ; GitHub ne reçoit aucune donnée des visiteurs du site.' },
        { id: 'principe', titre: 'Confidentialité, en bref', texte: 'Ce site ne dépose aucun cookie de mesure ou de publicité, ne charge aucune ressource tierce (polices, images, scripts : tout est servi par notre serveur ; seule exception, en repli, un visuel produit Decathlon dont la copie locale manquerait) et ne vend ni ne transmet aucune donnée. Il traite seulement ce qui suit.' },
        { id: 'comptes', titre: 'Comptes joueurs', texte: 'Si vous créez un compte dans l\'Espace : pseudo, mot de passe haché (bcrypt, jamais lisible), points d\'expérience, niveau, nombre de parties et de bonnes réponses au quiz, vos 12 derniers gains et la date de création. Finalité : vous faire progresser d\'une visite à l\'autre. Base légale : exécution du service que vous demandez (art. 6.1.b du RGPD). Durée : jusqu\'à la suppression du compte, que vous faites vous-même dans l\'Espace (effacement immédiat) ; au plus tard le 4 mars 2027, date de purge de tous les comptes et de leurs copies de sauvegarde internes. Aucune adresse e-mail n\'est demandée.' },
        { id: 'scores', titre: 'Tableau des scores', texte: 'À la fin de l\'escape game, si vous choisissez d\'inscrire un pseudo : ce pseudo, votre temps (mesuré par le serveur) et la date. Ils sont affichés publiquement dans le tableau. Base légale : votre consentement (l\'inscription est facultative). Durée : jusqu\'au 4 mars 2027 ; retrait plus tôt sur simple demande au contact.' },
        { id: 'securite', titre: 'Sécurité du service', texte: 'Deux cookies techniques, strictement nécessaires et donc exemptés de consentement : « aube_jeu » (partie en cours, chronomètre tenu par le serveur) et « aube_joueur » (connexion à l\'Espace), HttpOnly, limités au dossier api/, 24 heures. Anti-force-brute : une empreinte SHA-256 de l\'adresse IP et du pseudo, gardée 60 secondes. Journaux du serveur web (adresse IP, page demandée, date, navigateur) : 14 jours, pour la sécurité seulement (intérêt légitime, art. 6.1.f) ; ils ne servent PAS à la mesure d\'audience.' },
        { id: 'audience', titre: 'Mesure d\'audience', texte: 'Compteur maison, sur notre serveur, soumis à VOTRE choix : tant que vous n\'avez pas cliqué « Accepter » dans le bandeau, aucune requête de mesure ne part. Si vous acceptez, chaque page vue ajoute 1 au total de cette page pour la journée. Rien d\'autre n\'est enregistré : ni IP, ni cookie, ni identifiant, ni navigateur, ni provenance. Impossible donc de reconnaître un visiteur. Ces totaux sont publics (page Statistiques) et gardés 13 mois. Votre choix est mémorisé 6 mois dans votre navigateur, puis redemandé ; vous le changez à tout moment avec le lien « Mesure d\'audience : votre choix » en bas de chaque page.', stats: 'Voir les statistiques' },
        { id: 'partage', titre: 'Boutons de partage', texte: 'Les boutons LinkedIn, Facebook et Bluesky sont de simples liens : aucun script ni bouton des réseaux n\'est chargé sur nos pages, donc aucun traceur. Le réseau choisi n\'est contacté que si vous cliquez ; sa propre politique s\'applique alors, dans un nouvel onglet.' },
        { id: 'navigateur', titre: 'Dans votre navigateur', texte: 'Le site garde quelques réglages dans le stockage local de VOTRE navigateur, jamais envoyés au serveur : langue (aube.langue), choix de mesure d\'audience (aube.audience), progression de l\'escape game (aube_jeu_v2), pseudo affiché dans la barre (aube.joueur), mode traversée (aube.traversee), lecture épurée (aube.lecture-epuree), repli d\'animation (aube-fond-repli), meilleur score du Cyber Escape (aube.cyber.record), une curiosité que seuls certains trouvent (aube.faille), et une copie du site pour le hors-ligne (service worker). Vider les données du site dans votre navigateur efface tout.' },
        { id: 'destinataires', titre: 'Destinataires', texte: 'Aucun. Les données ne sont lues que par l\'équipe. Seul prestataire : l\'hébergeur OVH (sous-traitant, France). Aucun service de statistiques externe, aucun transfert hors de l\'Union européenne.' },
        { id: 'droits', titre: 'Vos droits', texte: 'Accès, rectification, effacement, limitation, opposition et portabilité (RGPD, art. 15 à 21), et retrait du consentement à tout moment. Le compte se supprime directement depuis l\'Espace ; pour le reste, écrivez au contact ci-dessus : réponse sous un mois. Vous pouvez aussi saisir la CNIL (cnil.fr).' },
        { id: 'credits', titre: 'Crédits', texte: 'Données produits : Decathlon Digital, défi « La Description Produit Caméléon ». Événement : La Nuit de l\'Info (nuitdelinfo.com). Typographie : Fraunces et Space Grotesk (SIL Open Font License), servies localement.' },
        { id: 'transparence', titre: 'Transparence', texte: 'Le socle technique a été préparé avant la nuit avec l\'aide d\'assistants IA. Le sujet, les contenus et les choix de la nuit sont ceux de l\'équipe.' }
      ]
    },
    stats: {
      titreOnglet: 'Fréquentation du musée · AUBE',
      kicker: 'Fréquentation du musée · Lecture publique',
      titre: 'Ce que nous comptons, tout ce que nous comptons.',
      chapo: 'Le registre des entrées, salle par salle : des pages vues, comptées seulement chez les visiteurs qui ont accepté. Pas d\'IP, pas de cookie, pas d\'identifiant : un total par page et par jour, rien de plus.',
      total: 'Pages vues au total',
      aujourdhui: 'Aujourd\'hui',
      depuis: 'Depuis le',
      parPage: 'Par page',
      parJour: 'Par jour',
      colPage: 'Page',
      colVues: 'Vues',
      colJour: 'Jour',
      maj: 'Mis à jour à',
      rafraichir: 'Actualiser',
      json: 'Données brutes (JSON)',
      chargement: 'Chargement…',
      erreur: 'Statistiques indisponibles pour l\'instant (hors ligne ?).',
      vide: 'Aucune vue comptée pour l\'instant.',
      choix: {
        oui: 'Vous avez accepté : vos visites comptent, celle-ci comprise.',
        non: 'Vous avez refusé : vos visites ne sont pas comptées.',
        aucun: 'Vous n\'avez pas encore choisi : rien n\'est compté.'
      },
      gerer: 'Changer mon choix',
      noms: { accueil: 'Le hall', jeu: 'Salle des énigmes', quiz: 'L\'Atelier', boutique: 'Boutique du musée', equipe: 'Les conservateurs', asso: 'Les Amis du musée', mentions: 'Mentions légales', jury: 'Espace jury', traversee: 'Mode traversée', connexion: 'Connexion', espace: 'Espace joueur', cyber: 'La Salle forte', stats: 'Statistiques' }
    }
  },

  /* ============================================================
     TRAVERSÉE — moteur du mode « Traversée sous la Manche » (Getlink),
     src/lib/traversee.js. Le temps fait foi : l'état se déduit des
     secondes écoulées depuis le départ, donc il suit la navigation.
     a = seconde d'arrivée de l'événement ; duree = fin de la coupure.
     ============================================================ */
  traversee: {
    duree: 50,   // 50 s au total (03/12 : 90 → 50, la compression vient des temps morts)
    evenements: [
      { cle: 'remous', a: 3, titre: 'Remous sous la Manche', texte: 'L\'écran tremble un instant. Rien n\'est perdu.' },
      { cle: 'tunnel', a: 11, titre: 'Passage dans le tunnel', texte: 'L\'interface passe en sombre jusqu\'à l\'arrivée.' },
      { cle: 'anglais', a: 21, titre: 'Contrôle britannique', texte: 'L\'interface passe en anglais.' },
      { cle: 'francais', a: 31, titre: 'Retour côté français', texte: 'Retour à la langue choisie.' },
      { cle: 'famille', a: 39, titre: 'Pause en famille', texte: 'Un quiz de cinq minutes en trois catégories, jouable sans réseau.', lien: 'Lancer le quiz', href: './quiz.html' }
    ],
    bandeau: {
      etiquette: 'État de la traversée',
      titre: 'Traversée',
      coupe: 'Réseau coupé, simulation',
      depart: 'Départ. Le réseau est coupé, le site continue depuis la copie locale.',
      arrivee: 'Arrivée. Le réseau est rétabli.',
      quitter: 'Quitter',
      horsLigne: 'Hors ligne',
      horsLigneTexte: 'Le site continue depuis la copie locale.',
      retour: 'Réseau rétabli.'
    }
  },

  /* ============================================================
     MUSÉE — identité signalétique (lane museepro, 03/12 22h10).
     • cartels : un cartel de salle par page (lib/rendu.js → cartel,
       rendu AU BUILD devant <!--aube:visite:CLE-->) : numéro, titre,
       période, nature (passé réel / futur imaginé / cette nuit),
       pictogramme, plan « vous êtes ici », exposition éphémère.
     • hall : la grande galerie de l'accueil (<!--aube:musee-hall-->) :
       enseigne, récit du retour de 2046, grande horloge 2006 → 2046
       (lib/musee.js, ressorts rAF interruptibles), pièces de collection.
     • pièces : nature 'reel' = fait vérifié (source donnée) ;
       'fiction' = souvenir de 2046, IMAGINÉ, toujours signalé ; 'nuit' = ce soir.
     ============================================================ */
  musee: {
    libelles: {
      cartel: 'Cartel de la salle',
      salle: 'Salle',
      plan: 'Plan du musée, vous êtes ici',
      hall: 'Hall',
      ici: 'Vous êtes ici'
    },
    natures: {
      reel: 'Passé réel',
      futur: 'Futur imaginé',
      tout: 'Passé réel et futur imaginé',
      nuit: 'Cette nuit',
      retour: 'Le voyage du retour',
      fiction: 'Souvenir de 2046 · fiction'
    },
    ephemere: {
      titre: 'Exposition éphémère',
      quand: '03/12 · 16h39 → 08h01 · une nuit seulement',
      etats: {
        avant: 'Ouverture ce soir à 16h39, une nuit seulement',
        pendant: 'Ouvert maintenant · fermeture à 08h01',
        apres: 'Exposition terminée · merci de votre visite'
      }
    },
    cartels: {
      accueil: { numero: 'Hall', titre: 'La grande galerie', periode: '2006 → 2046', nature: 'tout', notice: 'Quarante ans de réussites de l\'Humanité, racontés par celles et ceux qui en reviennent.' },
      traversee: { titre: 'La Traversée', periode: '2046 → 2026', nature: 'retour', notice: 'Le trajet du retour, à bord du Shuttle : le musée reste ouvert même sans réseau.' },
      jeu: { titre: 'Salle des énigmes', periode: '2006 → 2026', nature: 'reel', notice: 'Une association reprend la main sur son serveur : six verrous, une nuit.' },
      cyber: { titre: 'La Salle forte', periode: '2016 → 2026', nature: 'reel', notice: 'Les bons réflexes numériques, à éprouver soi-même.' },
      quiz: { titre: 'L\'Atelier', periode: '2006 → 2046', nature: 'tout', notice: 'Mettez vos souvenirs du futur à l\'épreuve.' },
      boutique: { titre: 'Boutique du musée', periode: '2026', nature: 'nuit', notice: 'Les objets du quotidien, vus par celles et ceux qui s\'en servent.' },
      equipe: { titre: 'Les conservateurs', periode: '2026', nature: 'nuit', notice: 'Celles et ceux qui ont rapporté ces souvenirs de 2046.' },
      stats: { titre: 'Fréquentation du musée', periode: '2026', nature: 'nuit', notice: 'Le registre des entrées, sans rien savoir de vous.' },
      jury: { numero: 'Réserve', titre: 'Le bureau du jury', periode: '2026', nature: 'nuit', notice: 'Les coulisses du musée, ouvertes au jury.' },
      mentions: { numero: 'Accueil', titre: 'Règlement du musée', periode: '2026', nature: 'nuit', notice: 'Mentions légales et confidentialité : ce que le musée garde, et ce qu\'il ne garde pas.' }
    },
    hall: {
      label: 'La grande galerie du musée',
      enseigne: {
        sur: 'Entrée libre · ouvert à toutes et tous',
        nom: 'Musée des réussites de l\'Humanité',
        ouverture: 'Ouverture exceptionnelle le 3 décembre 2026'
      },
      recit: {
        kicker: 'Le récit du retour',
        paragraphes: [
          'Nous avons tapé n\'importe quoi dans le prompt d\'une obscure IA. Et nous voilà en 2046.',
          'Là-bas, malgré des années parfois terribles, l\'Humanité a trouvé comment vivre et se développer intelligemment. Nous avons vu ses inventions, ses découvertes, ses aventures collectives.',
          'Le voyage a été court. Retour en 2026, à quelques minutes de la vingtième Nuit de l\'Info, et nos souvenirs du futur s\'effacent déjà. Alors nous avons ouvert ce musée : pour transmettre ce que nous avons vu, et vous donner envie de le construire.'
        ],
        signature: 'Les conservateurs, revenus de 2046'
      },
      horloge: {
        kicker: 'La grande horloge',
        titre: 'Quarante ans, une seule frise.',
        aide: 'Faites glisser le curseur, utilisez les flèches du clavier, ou faites défiler les pièces : l\'horloge vous suit.',
        label: 'Année sur la frise du musée',
        reel: 'Passé réel',
        futur: 'Futur imaginé',
        valeur: '{annee} : {titre}'
      },
      collections: {
        kicker: 'Collections permanentes',
        titre: 'Pièces de collection',
        intro: 'Côté passé, des faits vérifiés, sources à l\'appui. Côté futur, des souvenirs de 2046 : de la fiction, toujours signalée comme telle.',
        source: 'Source'
      },
      plan: {
        kicker: 'Plan du musée',
        titre: 'Sept salles, dans l\'ordre ou au hasard.',
        ici: 'Vous êtes ici : le hall'
      }
    },
    pieces: [
      { annee: 2012, nature: 'reel', chiffre: '48', unite: 'ans d\'attente', titre: 'Le boson de Higgs', texte: 'Le 4 juillet 2012, le CERN annonce l\'observation de la particule prédite en 1964. Des milliers de chercheuses et de chercheurs, un anneau de 27 km.', source: 'CERN, 2012' },
      { annee: 2015, nature: 'reel', chiffre: '196', unite: 'Parties', titre: 'L\'accord de Paris', texte: 'Adopté à la COP21 le 12 décembre 2015 : contenir le réchauffement nettement en dessous de 2 °C. Le monde entier signe le même texte.', source: 'CCNUCC, 2015' },
      { annee: 2016, nature: 'reel', chiffre: '1,3', unite: 'milliard d\'années-lumière', titre: 'Les ondes gravitationnelles', texte: 'Annoncée en février 2016 : la fusion de deux trous noirs, prédite par Einstein un siècle plus tôt, enfin captée par les détecteurs LIGO.', source: 'LIGO / Virgo, 2016' },
      { annee: 2020, nature: 'reel', chiffre: '11', unite: 'mois', titre: 'Les vaccins à ARN messager', texte: 'Génome du virus publié en janvier 2020, premiers vaccins autorisés en décembre. Trente ans de recherche fondamentale, mobilisés en une année.', source: 'OMS, 2020' },
      { annee: 2021, nature: 'reel', chiffre: '−85 %', unite: 'coût du solaire, 2010 → 2020', titre: 'L\'électricité solaire', texte: 'En dix ans, le coût de l\'électricité photovoltaïque s\'effondre : elle devient l\'une des moins chères jamais produites.', source: 'IRENA, 2021' },
      { annee: 2022, nature: 'reel', chiffre: '6,5', unite: 'm de miroir', titre: 'Le télescope James Webb', texte: 'Premières images publiées le 12 juillet 2022 : des galaxies nées peu après le Big Bang, vues depuis 1,5 million de km de la Terre.', source: 'NASA / ESA, 2022' },
      { annee: 2024, nature: 'reel', chiffre: '200', unite: 'millions de protéines', titre: 'Le repliement des protéines', texte: 'AlphaFold prédit la forme de presque toutes les protéines connues ; ses auteurs reçoivent le prix Nobel de chimie 2024.', source: 'Nobel Prize, 2024' },
      { annee: 2026, nature: 'nuit', chiffre: '20e', unite: 'édition', titre: 'La Nuit de l\'Info', texte: 'Ce soir, de 16h39 à 08h01, des milliers d\'étudiantes et d\'étudiants codent jusqu\'à l\'aube. L\'exposition éphémère, c\'est elle.', source: 'Nuit de l\'Info, 2026' },
      { annee: 2034, nature: 'fiction', chiffre: '95 %', unite: 'du lithium récupéré', titre: 'La batterie circulaire', texte: 'Souvenir de 2046 : les batteries ne se jettent plus, elles se démontent. Presque tout le lithium repart dans une nouvelle vie.', source: '' },
      { annee: 2039, nature: 'fiction', chiffre: '0', unite: 'tonne de CO₂ sur le Détroit', titre: 'Le Détroit électrique', texte: 'Souvenir de 2046 : entre Calais et Douvres, navettes et ferries roulent et naviguent à l\'électricité, toutes les vingt minutes.', source: '' },
      { annee: 2046, nature: 'fiction', chiffre: '40e', unite: 'édition', titre: 'Le musée ouvre en vrai', texte: 'Souvenir de 2046 : pour la quarantième Nuit de l\'Info, le musée des réussites de l\'Humanité ouvre ses portes. Il commence ici, cette nuit.', source: '' }
    ]
  },

  /* ============================================================
     VISITE GUIDÉE — fil des salles du musée (lib/rendu.js → visite,
     rendu AU BUILD dans l'en-tête et en fin de page de chaque salle :
     <!--aube:visite:CLE--> et <!--aube:visite-fin:CLE-->). L'ordre du
     tableau = l'ordre de la visite. Une page absente du tableau (jury,
     mentions) est « hors parcours » et propose d'entrer en salle 1.
     ============================================================ */
  /* ============================================================
     LA FAILLE DU CURIEUX — ARG caché (src/lib/faille.js,
     src/pages/interdite.js). Fausse faille SCÉNARISÉE : rien
     d'exploitable, aucun secret réel. Chaîne :
     console → code source (a-propos.html, César clé 16) → triple appui
     sur le titre du registre (stats) → cartel en miroir → terminal de
     maintenance → salle 8 (interdite.html). Solution : rapport ARG.
     ============================================================ */
  faille: {
    console: {
      titre: '⚠ AUBE · anomalie détectée',
      lignes: [
        'Contrôle d\'intégrité du musée : 7 salles déclarées, 8 portes mesurées.',
        'Un conservateur a laissé une note là où les visiteurs ne lisent jamais : le code source de la salle des conservateurs.',
        'Son chiffre est ancien, celui de César. Sa clé : l\'heure où tout a commencé.'
      ],
      fin: 'Si vous lisez ceci, vous êtes déjà de l\'autre côté de la vitrine.'
    },
    rumeur: 'Certains visiteurs jurent qu\'une huitième salle reste fermée. Les développeurs, dit-on, savent où regarder.',
    cartel: {
      surtitre: 'Cartel n° 8 · Réserve',
      titre: 'La salle qui n\'est jamais comptée.',
      texte: 'Elle n\'apparaît dans aucun registre. Le mot qui l\'ouvre est gravé ici en miroir, tel qu\'on le lit depuis l\'autre côté de la porte.',
      inscription: 'ARORUA',
      ouvrir: 'Console de maintenance',
      fermer: 'Fermer'
    },
    terminal: {
      titre: 'maintenance · aube-2046',
      accueil: [
        'AUBE maintenance v0.46 · accès restreint',
        'Porte 8 : verrouillée.',
        'Saisir le mot de passe (aide : « aide »).'
      ],
      invite: 'mot de passe',
      libelle: 'Mot de passe de maintenance',
      aide: 'Indice : le mot est sur le cartel. Il faut le lire comme la porte le lit.',
      refus: 'Accès refusé.',
      essai: 'essai',
      ok: 'Accès accordé. Porte 8 : déverrouillée.',
      entrer: 'Entrer dans la salle interdite',
      fermer: 'Fermer la console',
      quitter: 'Session fermée.'
    },
    salle: {
      titreOnglet: 'Salle interdite · AUBE',
      kicker: 'Salle 8 / 7 · Salle interdite',
      titre: 'La Faille',
      chapo: 'Vous n\'étiez pas censé·e arriver ici. C\'est précisément pour cela que cette salle existe.',
      fermee: {
        kicker: 'Salle 8 · Fermée',
        titre: 'Cette porte est fermée.',
        texte: 'Aucune clé ne se devine ici. Les curieux savent par où commencer : là où le musée parle à ceux qui l\'écoutent de près.',
        retour: 'Retour au hall'
      },
      oeuvre: {
        alt: 'La Faille : une ligne de lumière fend un mur sombre de haut en bas.',
        titre: 'La Faille',
        annee: '2046',
        auteur: 'Auteur inconnu, collection du musée AUBE',
        technique: 'Lumière, mur qui devait rester entier.',
        texte: 'En 2046, le musée ne montre pas seulement ce qui a réussi. Il garde aussi ce qui a failli céder. Chaque faille trouvée à temps par quelqu\'un de curieux est devenue une réussite : celle-ci leur est dédiée.'
      },
      lettre: {
        surtitre: 'Message du retourneur de futur',
        lignes: [
          'À toi qui as cherché,',
          'je vous ai renvoyés de 2046 avec une seule consigne : transmettre. Les sept salles transmettent ce que l\'Humanité a réussi. Celle-ci transmet comment elle y est arrivée.',
          'En 2046, celles et ceux qui ont trouvé les failles avant les autres n\'étaient pas les plus forts. C\'étaient ceux qui lisaient le code source par plaisir, qui cliquaient trois fois là où il ne fallait pas, et qui le disaient ensuite à qui pouvait réparer.',
          'Continue.'
        ],
        signature: 'Le retourneur de futur · 2046 → 2026'
      },
      sincerite: 'Aucune vraie faille ici : ce parcours est une mise en scène. Rien n\'a été forcé, aucun secret n\'a été exposé. Si un jour vous en trouvez une vraie, quelque part : signalez-la, discrètement, à qui peut la corriger.',
      badge: {
        surtitre: 'Badge',
        nom: 'Curieux·se',
        depuis: 'Entré·e dans la salle interdite le',
        note: 'Gardé dans ce navigateur seulement (aube.faille), jamais envoyé.',
        oublier: 'Refermer la salle et tout oublier',
        oublie: 'La salle est refermée. Le parcours peut recommencer.'
      },
      retour: 'Retour au hall'
    }
  },

  visite: {
    label: 'Visite guidée',
    labelFin: 'Suite de la visite',
    salle: 'Salle',
    suivante: 'Salle suivante',
    precedente: 'Salle précédente',
    fin: 'Fin de la visite',
    retour: 'Retour au hall',
    horsParcours: 'Hors parcours',
    commencer: 'Commencer la visite',
    salles: [
      { cle: 'traversee', nom: 'La Traversée', href: './traversee.html' },
      { cle: 'jeu', nom: 'Salle des énigmes', href: './jeu.html' },
      { cle: 'cyber', nom: 'La Salle forte', href: './cyber.html' },
      { cle: 'quiz', nom: 'L\'Atelier', href: './quiz.html' },
      { cle: 'boutique', nom: 'Boutique du musée', href: './boutique.html' },
      { cle: 'equipe', nom: 'Les conservateurs', href: './a-propos.html' },
      { cle: 'asso', nom: 'Les Amis du musée', href: './asso.html' },
      { cle: 'stats', nom: 'Fréquentation du musée', href: './stats.html' }
    ]
  },

  /* Anglais (événement « Contrôle britannique ») : mêmes chemins que
     ci-dessus ; une clé absente reste en français. */
  i18n: {
    en: {
      musee: {
        libelles: { cartel: 'Room label', salle: 'Room', plan: 'Museum map, you are here', hall: 'Hall', ici: 'You are here' },
        natures: { reel: 'Real past', futur: 'Imagined future', tout: 'Real past and imagined future', nuit: 'Tonight', retour: 'The journey back', fiction: 'Memory from 2046 · fiction' },
        ephemere: {
          titre: 'Temporary exhibition',
          quand: '12/03 · 4:39 pm → 8:01 am · one night only',
          etats: { avant: 'Opens tonight at 4:39 pm, one night only', pendant: 'Open now · closes at 8:01 am', apres: 'Exhibition over · thank you for visiting' }
        },
        cartels: {
          accueil: { numero: 'Hall', titre: 'The great gallery', notice: 'Forty years of Humanity\'s achievements, told by those who came back.' },
          traversee: { titre: 'The Crossing', notice: 'The journey back, aboard the Shuttle: the museum stays open even offline.' },
          jeu: { titre: 'Puzzle Room', notice: 'A nonprofit takes back control of its server: six locks, one night.' },
          cyber: { titre: 'The Strongroom', notice: 'Good digital habits, to test for yourself.' },
          quiz: { titre: 'The Workshop', notice: 'Put your memories of the future to the test.' },
          boutique: { titre: 'Museum Shop', notice: 'Everyday objects, seen by the people who use them.' },
          equipe: { titre: 'The curators', notice: 'The people who brought these memories back from 2046.' },
          stats: { titre: 'Museum attendance', notice: 'The visitors\' register, without knowing anything about you.' },
          jury: { numero: 'Archive', titre: 'The judges\' office', notice: 'Behind the scenes of the museum, open to the judges.' },
          mentions: { numero: 'Desk', titre: 'Museum rules', notice: 'Legal notice and privacy: what the museum keeps, and what it doesn\'t.' }
        },
        hall: {
          label: 'The museum\'s great gallery',
          enseigne: { sur: 'Free entry · open to everyone', nom: 'Museum of Humanity\'s Achievements', ouverture: 'Exceptional opening on 3 December 2026' },
          recit: {
            kicker: 'The story of the return',
            paragraphes: [
              'We typed something random into the prompt of an obscure AI. And there we were, in 2046.',
              'Over there, despite some terrible years, Humanity had found a way to live and grow wisely. We saw its inventions, its discoveries, its shared adventures.',
              'The trip was short. Back in 2026, minutes before the twentieth Nuit de l\'Info, our memories of the future are already fading. So we opened this museum: to pass on what we saw, and make you want to build it.'
            ],
            signature: 'The curators, back from 2046'
          },
          horloge: {
            kicker: 'The great clock',
            titre: 'Forty years, one timeline.',
            aide: 'Drag the handle, use the arrow keys, or scroll through the pieces: the clock follows you.',
            label: 'Year on the museum timeline',
            reel: 'Real past',
            futur: 'Imagined future',
            valeur: '{annee}: {titre}'
          },
          collections: {
            kicker: 'Permanent collections',
            titre: 'Collection pieces',
            intro: 'On the past side, checked facts, with sources. On the future side, memories from 2046: fiction, always labelled as such.',
            source: 'Source'
          },
          plan: { kicker: 'Museum map', titre: 'Seven rooms, in order or at random.', ici: 'You are here: the hall' }
        },
        pieces: [
          { chiffre: '48', unite: 'years of waiting', titre: 'The Higgs boson', texte: 'On 4 July 2012, CERN announces the observation of the particle predicted in 1964. Thousands of researchers, a 27 km ring.' },
          { chiffre: '196', unite: 'Parties', titre: 'The Paris Agreement', source: 'UNFCCC, 2015', texte: 'Adopted at COP21 on 12 December 2015: keep warming well below 2 °C. The whole world signs the same text.' },
          { chiffre: '1.3', unite: 'billion light-years', titre: 'Gravitational waves', texte: 'Announced in February 2016: two black holes merging, predicted by Einstein a century earlier, finally picked up by the LIGO detectors.' },
          { chiffre: '11', unite: 'months', titre: 'mRNA vaccines', source: 'WHO, 2020', texte: 'Virus genome published in January 2020, first vaccines authorised in December. Thirty years of basic research, put to work in a single year.' },
          { chiffre: '−85%', unite: 'solar cost, 2010 → 2020', titre: 'Solar power', texte: 'In ten years, the cost of solar electricity collapses: it becomes one of the cheapest ever produced.' },
          { chiffre: '6.5', unite: 'm mirror', titre: 'The James Webb telescope', texte: 'First images released on 12 July 2022: galaxies born shortly after the Big Bang, seen from 1.5 million km away from Earth.' },
          { chiffre: '200', unite: 'million proteins', titre: 'Protein folding', texte: 'AlphaFold predicts the shape of almost every known protein; its authors win the 2024 Nobel Prize in Chemistry.' },
          { chiffre: '20th', unite: 'edition', titre: 'The Nuit de l\'Info', texte: 'Tonight, from 4:39 pm to 8:01 am, thousands of students code until dawn. The temporary exhibition is this very night.' },
          { chiffre: '95%', unite: 'of lithium recovered', titre: 'The circular battery', texte: 'Memory from 2046: batteries are no longer thrown away, they are taken apart. Almost all the lithium goes on to a new life.' },
          { chiffre: '0', unite: 'tonnes of CO₂ over the Strait', titre: 'The electric Strait', texte: 'Memory from 2046: between Calais and Dover, shuttles and ferries run on electricity, every twenty minutes.' },
          { chiffre: '40th', unite: 'edition', titre: 'The museum opens for real', texte: 'Memory from 2046: for the fortieth Nuit de l\'Info, the museum of Humanity\'s achievements opens its doors. It starts here, tonight.' }
        ]
      },
      faille: {
        console: {
          titre: '⚠ AUBE · anomaly detected',
          lignes: [
            'Museum integrity check: 7 rooms declared, 8 doors measured.',
            'A curator left a note where visitors never read: the source code of the curators\' room.',
            'The cipher is old, Caesar\'s. The key: the hour when it all began.'
          ],
          fin: 'If you are reading this, you are already on the other side of the glass.'
        },
        rumeur: 'Some visitors swear an eighth room stays closed. Developers, they say, know where to look.',
        cartel: {
          surtitre: 'Label no. 8 · Storeroom',
          titre: 'The room that is never counted.',
          texte: 'It appears in no register. The word that opens it is engraved here in mirror image, as it reads from the other side of the door.',
          inscription: 'ARORUA',
          ouvrir: 'Maintenance console',
          fermer: 'Close'
        },
        terminal: {
          titre: 'maintenance · aube-2046',
          accueil: [
            'AUBE maintenance v0.46 · restricted access',
            'Door 8: locked.',
            'Enter the password (hint: “help”).'
          ],
          invite: 'password',
          libelle: 'Maintenance password',
          aide: 'Hint: the word is on the label. Read it the way the door reads it.',
          refus: 'Access denied.',
          essai: 'attempt',
          ok: 'Access granted. Door 8: unlocked.',
          entrer: 'Enter the forbidden room',
          fermer: 'Close the console',
          quitter: 'Session closed.'
        },
        salle: {
          titreOnglet: 'Forbidden room · AUBE',
          kicker: 'Room 8 / 7 · Forbidden room',
          titre: 'The Rift',
          chapo: 'You were not supposed to get here. That is exactly why this room exists.',
          fermee: {
            kicker: 'Room 8 · Closed',
            titre: 'This door is closed.',
            texte: 'No key can be guessed here. The curious know where to start: where the museum speaks to those who listen closely.',
            retour: 'Back to the hall'
          },
          oeuvre: {
            alt: 'The Rift: a line of light splits a dark wall from top to bottom.',
            titre: 'The Rift',
            annee: '2046',
            auteur: 'Unknown artist, AUBE museum collection',
            technique: 'Light, a wall that was meant to stay whole.',
            texte: 'In 2046, the museum does not only show what succeeded. It also keeps what nearly gave way. Every flaw found in time by someone curious became an achievement: this piece is dedicated to them.'
          },
          lettre: {
            surtitre: 'Message from the future-returner',
            lignes: [
              'To you, who went looking,',
              'I sent you back from 2046 with a single instruction: pass it on. The seven rooms pass on what Humanity achieved. This one passes on how it got there.',
              'In 2046, the people who found the flaws before anyone else were not the strongest. They were the ones who read source code for fun, who clicked three times where they should not have, and who then told someone who could fix it.',
              'Keep going.'
            ],
            signature: 'The future-returner · 2046 → 2026'
          },
          sincerite: 'No real flaw here: this trail is staged. Nothing was forced, no secret was exposed. If one day you find a real one, somewhere: report it, quietly, to someone who can fix it.',
          badge: {
            surtitre: 'Badge',
            nom: 'Curious one',
            depuis: 'Entered the forbidden room on',
            note: 'Kept in this browser only (aube.faille), never sent.',
            oublier: 'Close the room and forget everything',
            oublie: 'The room is closed. The trail can start again.'
          },
          retour: 'Back to the hall'
        }
      },
      visite: {
        label: 'Guided tour',
        labelFin: 'Next on the tour',
        salle: 'Room',
        suivante: 'Next room',
        precedente: 'Previous room',
        fin: 'End of the tour',
        retour: 'Back to the hall',
        horsParcours: 'Off the tour',
        commencer: 'Start the tour',
        salles: [{ nom: 'The Crossing' }, { nom: 'Puzzle Room' }, { nom: 'The Strongroom' }, { nom: 'The Workshop' }, { nom: 'Museum Shop' }, { nom: 'The curators' }, { nom: 'Friends of the Museum' }, { nom: 'Museum attendance' }]
      },
      site: {
        replie: { plus: 'Read more', moins: 'Show less' },
        nav: [{ libelle: 'Puzzles' }, { libelle: 'Workshop' }, { libelle: 'Shop' }, { libelle: 'Curators' }, { libelle: 'Friends' }, { libelle: 'Strongroom' }, { libelle: 'Account' }],
        statut: { avant: 'until the brief', pendant: 'until code freeze', apres: 'Frozen. Over to the judges.' },
        pied: {
          signature: 'Made in Calais, IUT du Littoral Côte d\'Opale.',
          edition: 'Nuit de l\'Info 2026 · 4:39 pm → 8:01 am',
          depot: { libelle: 'Source code' },
          mentions: { libelle: 'Legal notice · Privacy' },
          jury: { libelle: 'For the judges' },
          traversee: { libelle: 'Crossing mode' },
          stats: { libelle: 'Statistics' },
          audience: { libelle: 'Audience measurement: your choice' }
        },
        langue: { libelle: 'Site language' },
        menu: { ouvrir: 'Open menu', fermer: 'Close menu' },
        navLabel: 'Rooms menu',
        compteDe: '{pseudo}\'s account',
        audience: {
          region: 'Audience measurement',
          titre: 'Audience measurement',
          texte: 'With your consent, we count page views on this site. A home-made counter on our own server: no cookie, no IP address, no identifier, just a total per page and per day. Declining changes nothing on the site.',
          accepter: 'Accept',
          refuser: 'Decline',
          plus: 'Learn more',
          stats: 'See the statistics',
          etat: { oui: 'Current choice: accepted.', non: 'Current choice: declined.' },
          fermer: 'Close'
        },
        partage: {
          titre: 'Share this page',
          note: 'Plain links: no social network script is loaded here. The network is only contacted if you click.',
          nouvelOnglet: '(new tab)',
          sur: 'Share on'
        }
      },
      meta: {
        titre: 'AUBE · Museum of Humanity\'s Achievements · Nuit de l\'Info 2026',
        description: 'AUBE, the museum of Humanity\'s achievements, 2006 → 2046: back from 2046, we pass on what we saw there. Tours, rooms, collections, open to everyone. IUT du Littoral Côte d\'Opale, Nuit de l\'Info 2026.'
      },
      accueil: {
        pointsLabel: 'Tour of the hall',
        sections: ['Stop 1 — the gallery', 'Stop 2 — the banner', 'Stop 3 — the story', 'Stop 4 — the landscape', 'Stop 5 — the way to the rooms'],
        points: ['Go to stop 1 — the gallery', 'Go to stop 2 — the banner', 'Go to stop 3 — the story', 'Go to stop 4 — the landscape', 'Go to stop 5 — the way to the rooms'],
        indisponible: 'Section temporarily unavailable.'
      },
      // accueil (sections construites en JS : data-t posés par src/sections/*)
      galerie: {
        kicker: 'MUSEUM OF HUMANITY\'S ACHIEVEMENTS · 2006 → 2046',
        titre: 'We are back from 2046.',
        accroche: 'We saw there what Humanity will achieve. Before the memory fades, here is the museum: tours, rooms, collections. Open to everyone.',
        boutons: [{ libelle: 'Start the tour' }, { libelle: 'Puzzle Room' }],
        texteCartes: ['2006', 'Hall', 'Rooms', 'Collections', '2016', 'Puzzles', 'Crossing', '2026', 'Return', 'Pass it on', '2036', 'Inspire', 'Tours', '2046']
      },
      marquee: {
        coins: { hautDroite: 'Museum of Humanity\'s achievements', basDroite: 'Open to everyone' },
        libelles: { pause: 'Pause the banner', lecture: 'Resume the banner' }
      },
      editorial: {
        surtitre: 'THE HALL · MUSEUM OF HUMANITY\'S ACHIEVEMENTS',
        titreLignes: ['ONE JOURNEY,', 'ONE MUSEUM,', 'EIGHT ROOMS'],
        texte: 'An AI threw us forward to 2046. Back in 2026, minutes before the twentieth Nuit de l\'Info, we have to pass on what we saw before we forget it. Eight rooms, to visit in order or at random.',
        bouton: 'Start the tour',
        chiffre: { libelle: 'the year we came back from, with forty years of achievements to pass on' }
      },
      paysage: { texte: 'Forty years of achievements, from 2006 to 2046. The museum keeps them for those who come next.', libelles: { pause: 'Pause the landscape', lecture: 'Resume the landscape' } },
      nuit: {
        navLabel: 'Rooms of the AUBE museum',
        texteGauche: 'THE MUSEUM IS OPEN. COME IN.',
        navigation: [{ libelle: 'Puzzles' }, { libelle: 'Workshop' }, { libelle: 'Shop' }, { libelle: 'Curators' }, { libelle: 'Friends' }, { libelle: 'Strongroom' }]
      },
      pages: {
        traversee: {
          titreOnglet: 'The Crossing · AUBE',
          description: 'The Crossing, the AUBE museum\'s immersive room: aboard the Shuttle, the site stays usable without a network. Getlink challenge at the Nuit de l\'Info 2026.',
          kicker: 'The Crossing · Getlink challenge · Under the Channel',
          titre: 'The network drops. The site carries on.',
          chapo: 'A cross-Channel achievement, relived from the inside, aboard the Shuttle. Start the crossing: the network is cut, on purpose, for 50 seconds, and five tunnel events arrive one after another. Keep browsing meanwhile, everything stays readable.',
          lancer: 'Crossing mode',
          arreter: 'Stop the crossing',
          etatKicker: 'This device',
          etat: {
            sw: 'Offline copy', swOk: 'Ready', swAttente: 'Getting ready', swNon: 'Not available here',
            reseau: 'Network', enLigne: 'Online', horsLigne: 'Offline', simule: 'Cut, simulated',
            mode: 'Crossing', inactive: 'Not started', enCours: 'Under way', version: 'Cache version'
          },
          etapesKicker: 'The journey',
          etapesTitre: 'Five events, in journey order.',
          etapesTexte: 'Tap an event to jump straight to it.',
          horsLigneKicker: 'No network',
          horsLigneTitre: 'What still works.',
          horsLigne: [
            'Every page and its fonts, from the copy kept in the browser.',
            'The whole quiz, explanations included.',
            'The escape game: your answers are kept and sent once the network is back.',
            'The chameleon page and its product data.'
          ],
          note: 'The simulation cuts the network in this browser only. The admin area and the API are never cached.'
        },
        jeu: {
          titreOnglet: 'Puzzle Room · AUBE',
          description: 'The AUBE museum\'s Puzzle Room: a cybersecurity escape game, six locks, one intrusion, one night. Cyber Escape Challenge, Nuit de l\'Info 2026.',
          etat: { libelle: 'Game status', verrous: 'Locks', chrono: 'Clock', indices: 'Hints' },
          reinitialiser: 'Reset', listeTitre: 'The six locks', repondre: 'Your answer', valider: 'Submit',
          victoireTitre: 'Server back under control.', pseudo: 'Your name', versQuiz: 'Take the quiz',
          regles: 'Answers ignore case and accents. Each hint adds 2 minutes to the clock. Progress stays in this browser; the answers themselves never leave the server.',
          vide: 'Pick a lock. They open in any order you like.',
          kicker: 'Puzzle Room · Cyber Escape challenge · Aman Technologies', titre: 'Operation Red Dawn', chapo: 'The room\'s centrepiece: the night a charity took back control of its server. 11:41 pm, it is down. Six locks. You have the night.',
          lancer: 'Start the mission', enCours: 'Mission under way', indice: 'Hint', inscrire: 'Add to the board',
          msg: {
            etatFerme: 'Locked', etatOuvert: 'Open', etatAttente: 'Waiting for network',
            dejaOuvert: 'Lock already open.', verification: 'Checking…', vide: 'Type an answer.',
            exact: 'Correct. The lock gives way.', exactDiffere: 'Answer accepted once the network came back. The lock gives way.',
            faux: 'Not quite. Reread the brief, or take a hint.', rejetDiffere: 'The answer sent when the network came back was not the right one.',
            limite: 'Too many attempts in a row. Try again in {n} s.', refuse: 'Answer rejected by the server.',
            horsLigne: 'A connection is needed to check. Your answer is kept and will be sent once the network is back.',
            horsLigneIndice: 'A connection is needed to get a hint.', indiceIndispo: 'Hint unavailable.', indiceLibelle: 'Hint',
            enregistre: 'Saved', garde: 'Kept offline',
            horsLigneScore: 'A connection is needed to add the score: it will be sent once the network is back.',
            tableauVide: 'No score yet. First place is up for grabs.', tableauLocal: 'Local board, offline, unranked.',
            reinitConfirm: 'Reset all game progress?',
            motIntrus: 'The intruder left a note: “next time, change the admin password.”',
            victoire: 'All six locks fell in {t}.', temps: 'Time {t}', penalite: ' + {n} min of hints', score: ' · score {t}',
            officiel: ', measured by the server', estimation: ', estimate',
            colRang: 'Rank', colPseudo: 'Name', colScore: 'Score', local: 'local', refusInscription: 'Entry rejected.',
            scoreOfficiel: 'Official score: {t}{rang}.', rang: ' · rank {n}',
            meilleurReste: 'Your best time under this name stays on the board ({t} does not beat it).',
            xpGagne: ' +{n} XP on your account (level {niveau}).',
            xpDeja: ' Game counted on your account (XP already credited less than 10 min ago).'
          }
        },
        quiz: {
          titreOnglet: 'The Workshop · AUBE',
          description: 'The AUBE museum\'s Interactive Room: fifteen questions in three rooms (web history, cybersecurity, sustainable IT), every answer explained. Nuit de l\'Info 2026.',
          progression: 'Quiz progress',
          kicker: 'The Workshop · The quiz', titre: 'Fifteen questions, every answer explained.', chapo: 'Hands on, here. Even the right answers are explained, especially the right ones: that is where you learn why.',
          suivant: 'Next', resultat: 'See the result', rejouer: 'Play again', exact: 'Correct', non: 'No', versJeu: 'Carry on with the escape game',
          parcours: 'Choose a path', tout: 'The whole quiz',
          categories: {
            histoire: { nom: 'History of the Nuit de l\'Info and the web', court: 'History and web' },
            cyber: { nom: 'Cybersecurity', court: 'Cybersecurity' },
            green: { nom: 'Sustainable IT', court: 'Sustainable IT' },
            autre: { nom: 'Miscellaneous', court: 'Miscellaneous' }
          },
          recap: 'By category', meilleur: 'Your best score on this path: {s}/{n}.', record: 'New record on this path.',
          xp: {
            invite: 'With an account, these right answers earn XP.', creer: 'Create an account',
            gagne: '+{n} XP · {total} XP in total, level {niveau}.', rien: 'No new XP: you had already got these questions.',
            voir: 'See my account', expiree: 'Session expired: sign in again to keep your points.', seConnecter: 'Sign in',
            horsLigne: 'Offline: these points are not counted.'
          },
          verdicts: [
            { titre: 'Flawless.', texte: 'You could have written this quiz. The escape game awaits.' },
            { titre: 'Almost.', texte: 'Read the explanation for the one that tripped you up, then move on to the escape game.' },
            { titre: 'Solid.', texte: 'The explanations for the missed answers are worth a look. The escape game puts it into practice.' },
            { titre: 'Average, but honest.', texte: 'Reread the explanations, then try again: it climbs fast.' },
            { titre: 'It\'s a start.', texte: 'That\'s normal, it\'s what it\'s for. Try again after reading the explanations.' }
          ]
        },
        boutique: { titreOnglet: 'Museum Shop · AUBE', signauxKicker: 'Under the hood',
          description: 'The AUBE museum shop, sport for everyone. Decathlon Digital challenge: a product page that transforms itself to suit the item: socks, gravel bikes, inline skates.',
          choixLabel: 'Choose a product',
          produits: { chaussettes: 'RS 100 socks', rs500: 'RS 500 socks', velo: 'GRVL AF Apex gravel', grlvl: 'AF Discover gravel', roller: 'Swerve junior skates', tente: '2 Seconds Easy tent', sac: 'Arpenaz 100 backpack', ballon: 'Training Ball football', montre: 'Race 500 GPS watch' },
          familles: { chaussettes: 'Tennis', rs500: 'Tennis', velo: 'Gravel', grlvl: 'Gravel', roller: 'Skating', tente: 'Camping', sac: 'Hiking', ballon: 'Football', montre: 'Running' },
          peaux: { chaleureuse: 'warm', technique: 'technical' },
          simple: { avis: 'reviews from happy athletes', pour: 'Designed for', couleur: 'Your colour', cta: 'See it at Decathlon', aime: 'What you will love straight away', matiere: 'The material, simply', durent: 'To make them last' },
          tech: { avis: 'field reviews', fiche: 'Spec sheet', couleur: 'Colour', cta: 'Manufacturer sheet', conception: 'Detailed design', labo: 'Lab and field', entretien: 'Care and warranty', donnees: 'Manufacturer data',
            niveau: 'Level', poids: 'Weight', variantes: 'Variants', modele: 'model', modeles: 'models', univers: 'Sports', composition: 'Composition' },
          signaux: { peau: 'Chosen skin', score: 'Complexity score', seuil: 'threshold', sur: 'out of', benefices: 'Structured benefits', fonctionnalites: 'Feature sections', niveau: 'Skill level', poids: 'Weight', variantes: 'Variants', sports: 'Sports listed' },
          source: 'Data: the JSON provided by Decathlon for the challenge.', signauxTitre: 'How the page picks its skin',
          signauxTexte: 'The engine reads the product\'s Decathlon data (benefits, features, skill level, weight, text length) and derives a complexity score. Above 12 out of 20, the page turns into a spec sheet.',
          kicker: 'Museum Shop · Sport for everyone · Decathlon Digital', titre: 'The chameleon product page', chapo: 'Sport for everyone, an achievement worth passing on. Socks, a gravel bike and inline skates do not sell with the same page: switch products, the page switches too.',
          vue3d: { label: 'Interactive 3D model', aide: 'Drag to rotate', photo: 'Photo', modele: '3D' },
          lecture: { libelle: 'Focused reading', aide: 'No 3D, no animation, larger text with more contrast.' },
          canevas: {
            sommaire: 'Product sheet contents',
            avantages: 'Benefits', caracteristiques: 'Specifications', usage: 'Use and care', avis: 'Customer reviews',
            pointFort: 'Key strength',
            pour: 'Who it is for', conseils: 'Care tips',
            prix: { libelle: 'Price', initial: 'Original price', remise: '−{n}%', unite: '{p} per item', unites: { paire: '{p} per pair' }, releve: 'Public decathlon.fr price, checked on {d}.' },
            garantie: { un: '1-year warranty', plus: '{n}-year warranty' },
            tests: 'Tested before going on sale',
            sur5: 'out of 5', compte: '{n} reviews', etoiles: '{n} stars', repartition: 'Rating breakdown',
            verifie: 'Verified buyer', traduit: 'Translated from Spanish',
            source: 'Reviews published on decathlon.fr, collected on 3 December 2026.',
            sansVerbatim: 'Detailed reviews live on the Decathlon page. Just below: the smart sorting, on a demonstration sample.',
            versTri: 'Sort reviews by usefulness',
            pays: { France: 'France', Espagne: 'Spain' }
          },
          similaires: {
            titre: 'Similar products',
            texte: 'In the same shop, two pages to compare.',
            voir: 'See the product'
          },
          tailles: {
            etiquette: 'Your size',
            indicatif: 'Indicative guide, check it on the Decathlon page.',
            chaussettes: {
              pointure: 'EU shoe size', seances: 'Sessions per week',
              choix: ['1', '2 to 3', '4 or more'],
              invite: 'Enter your shoe size: we tell you the size, and how many packs to get.',
              hors: 'This sock runs from EU 27 to 46.',
              taille: 'Size {t}',
              limite: 'You are at the top of the size: wide foot or thick insole, take the next one up.',
              lots: [
                'One pack of 3 pairs is enough: one pair per session, while the other is in the wash.',
                'One pack of 3 pairs: one pair per session, always a clean spare.',
                'Two packs: six pairs in rotation, each one dries fully between washes and the terry loops wear more slowly.'
              ],
              resistance: 'Reinforced heel and toe, tested for abrasion and repeated washing.'
            },
            velo: {
              hauteur: 'Your height (cm)',
              invite: 'Enter your height: we tell you the frame size and the matching handlebar width.',
              hors: 'This frame fits riders from 1.53 m to 1.95 m.',
              taille: 'Frame {t}',
              cintre: '{n} mm handlebar fitted as standard on this size.',
              entre: 'Between two sizes: the smaller one for a livelier bike, the larger one for more stability when loaded.'
            },
            rs500: {
              pointure: 'EU shoe size', seances: 'Sessions per week',
              choix: ['1', '2 to 3', '4 or more'],
              invite: 'Enter your shoe size: we tell you the size, and how many packs to get.',
              hors: 'This sock runs from EU 35 to 50.',
              taille: 'Size {t}',
              limite: 'You are at the top of the size: the full terry is thick, take the next one up.',
              lots: [
                'One pack of 3 pairs is enough: one pair per session, while the other is in the wash.',
                'One pack of 3 pairs: one pair per session, always a clean spare.',
                'Two packs: six pairs in rotation, the terry keeps its thickness longer.'
              ],
              resistance: 'Reinforced toe, heel and sole: cotton yarn twisted with polyamide.'
            },
            grlvl: {
              hauteur: 'Your height (cm)',
              invite: 'Enter your height: we tell you the frame size, handlebar and stem that go with it.',
              hors: 'This frame fits riders from 1.54 m to 2.00 m.',
              taille: 'Frame {t}',
              cintre: '{n} mm handlebar and {p} mm stem fitted as standard on this size.',
              entre: 'Between two sizes: for gravel, the smaller one gives a more comfortable, easier position on trails.'
            },
            roller: {
              pointure: 'Child’s EU shoe size',
              invite: 'Enter the child’s shoe size: we tell you which model to get, and how much room to grow.',
              hors: 'This skate runs from EU 32 to 39.',
              taille: 'Model {t}',
              marge: '{n} size(s) of room left: the shell extends up to EU {max}.',
              bout: 'At the end of this shell: take the 36–39 model, the child will grow into it.',
              dernier: 'Last size of the shell: beyond it, move to an adult skate.',
              reglage: 'Set the shell to today’s size, no bigger: a foot that floats twists.'
            }
          },
          secondeVie: {
            titre: 'Second life',
            chaussettes: [
              { titre: 'Make them last', texte: 'Delicate cycle, no tumble dryer: they passed accelerated ageing and repeated washing tests.' },
              { titre: 'Darn them', texte: 'A snag at the heel takes five minutes to darn: that is where the terry loops are thickest.' },
              { titre: 'Recycle them', texte: 'Worn out for good, they go to a textile collection point, not the bin. 1-year warranty.' }
            ],
            velo: [
              { titre: 'Workshop', texte: 'Servicing, drivetrain tuning, hydraulic brake bleeding: the Decathlon workshop maintains and repairs this bike, spare parts included.' },
              { titre: 'Warranty', texte: 'Lifetime on the frame, 5 years on the carbon fork, 2 years on paint and components.' },
              { titre: 'Second hand', texte: 'Decathlon Second Life: used bikes checked and refurbished in the workshop, and trade-in of your old bike.' }
            ],
            rs500: [
              { titre: 'Make them last', texte: '40 °C maximum, low-temperature tumble dry only: the terry keeps its thickness.' },
              { titre: 'Darn them', texte: 'The toe holds thanks to the twisted polyamide yarn; darn a snag before it runs.' },
              { titre: 'Recycle them', texte: 'Worn out for good, they go to a textile collection point, not the bin. 1-year warranty.' }
            ],
            grlvl: [
              { titre: 'Workshop', texte: 'Bedding-in, adjusting the mechanical brakes as they wear, drivetrain servicing: the Decathlon workshop maintains this bike, spare parts included.' },
              { titre: 'Warranty', texte: 'Frame and fork guaranteed for life, 2 years on paint and components.' },
              { titre: 'Second hand', texte: 'Decathlon Second Life: used bikes checked in the workshop, and trade-in of your old bike.' }
            ],
            roller: [
              { titre: 'It grows', texte: 'Four sizes in a single shell: fewer skates bought while the child grows.' },
              { titre: 'Parts', texte: 'Wheels, bearings and brake wear out and get replaced: the rest of the skate carries on.' },
              { titre: 'Resell', texte: 'Outgrown? Decathlon Second Life takes back sports gear, and the skate moves on to another child.' }
            ],
            tente: [
              { titre: 'Repair', texte: 'Broken pole, torn flysheet: every part can be replaced in the Decathlon workshop, spare parts available for 10 years.' },
              { titre: 'Make it last', texte: 'Dried before packing and never left outside all summer: UV is its worst enemy. 5-year warranty.' },
              { titre: 'Resell', texte: 'No more camping planned? Decathlon Second Life takes back sports gear, and the tent heads off for more nights.' }
            ],
            sac: [
              { titre: '10-year warranty', texte: 'Zip, seams, straps: a defect outside normal wear, and Decathlon repairs, replaces or refunds.' },
              { titre: 'Hand wash it', texte: 'Water at 40 °C max, air drying: the back foam keeps its shape.' },
              { titre: 'Pass it on', texte: 'A 0.44 kg bag that goes from one child to the next, from hiking to school.' }
            ],
            ballon: [
              { titre: 'Top it up', texte: 'A slight pressure loss over a few days is normal: moistened needle, 0.8 bar, and it is back in play.' },
              { titre: 'Keep it dry', texte: 'Brought into a dry, ventilated place after the match: the cover and bladder last longer.' },
              { titre: 'Recycled', texte: 'With the Play Unlimited club subscription, worn balls are replaced and 100% collected in France.' }
            ],
            montre: [
              { titre: 'Charge smart', texte: 'USB rechargeable battery: 14 days in watch mode, no need to charge it every night.' },
              { titre: 'Two straps', texte: 'Nylon to run light, silicone to swim: a worn strap gets swapped, the watch stays.' },
              { titre: 'Resell', texte: 'Moved to another model? Decathlon Second Life takes back checked sports electronics.' }
            ]
          },
          niveau: {
            libelle: 'My level', debutant: 'Beginner', expert: 'Expert',
            auto: '{r} reading suggested from the product (Decathlon level: {n}). Change it at the top of the page.',
            choisi: '{r} reading: your choice, kept in this browser.',
            registres: { debutant: 'Beginner', expert: 'Expert' }
          },
          fiche: {
            chaussettes: {
              debutant: {
                titre: 'In plain words',
                points: [
                  'Soft and comfortable: mostly cotton.',
                  'They stay on your foot and do not slip in the shoe.',
                  'Fewer blisters: the fabric is thicker where your foot rubs.',
                  'Stronger heel and toe: they last longer.',
                  'Sold in packs of 3 pairs.'
                ],
                conseil: 'Good habit: wash them once before the first wear, on a delicate cycle.'
              },
              expert: {
                titre: 'Expert sheet',
                lignes: [
                  { k: 'Composition', v: '79% cotton, 18% polyester, 2% polyamide, 1% elastane' },
                  { k: 'Construction', v: 'Anatomically shaped knit, high cuff; terry loops under the heel, sole and toes' },
                  { k: 'Reinforcements', v: 'Reinforced heel and toe: denser terry against abrasion' },
                  { k: 'Hold', v: 'Elastic recovery from elastane (1%), no compression' },
                  { k: 'Lab validation', v: 'Toxicology, UV resistance, abrasion, accelerated ageing, repeated washing' },
                  { k: 'Declared weight', v: '0.112 kg' },
                  { k: 'Sizes', v: 'EU 27 to 46 in 5 sizes; pack of 3 pairs, 4 colours' },
                  { k: 'Care, warranty', v: 'Delicate cycle, wash before first use; 1-year warranty' }
                ],
                note: 'Mostly cotton: comfort and absorption, but slower drying than a synthetic knit. For long endurance sessions, a technical knit wicks better.'
              }
            },
            velo: {
              debutant: {
                titre: 'In plain words',
                points: [
                  'It rides everywhere: roads, dirt tracks, gravel.',
                  'One chainring: a single shifter for the gears, nothing to get wrong.',
                  '12 gears, including a very easy one: steep climbs stay seated.',
                  'Powerful brakes, even in the rain.',
                  'Wide tyres: they soak up stones and grip well.',
                  'Ready for bags, mudguards and a rear rack.'
                ],
                conseil: 'Off-road, let a little air out of the tyres: more comfort and grip. Your frame size: with the guide just below.'
              },
              expert: {
                titre: 'Expert sheet',
                lignes: [
                  { k: 'Drivetrain', v: 'Mechanical SRAM Apex 1×12: 40-tooth chainring, 11–44 cassette' },
                  { k: 'Gearing', v: 'Ratio 0.91 to 3.64 (400% range): about 2.0 to 8.1 m per crank turn on 700×45' },
                  { k: 'Brakes', v: 'SRAM Apex D1 hydraulic discs, 160 mm rotors front and rear' },
                  { k: 'Wheels, tyres', v: 'Aluminium rims, Hutchinson Touareg 700×45C tubeless ready; clearance up to 50 mm' },
                  { k: 'Frame', v: 'Double-butted 6061 aluminium, 1,870 g in M; mudguard and rack compatible' },
                  { k: 'Fork', v: 'Carbon, aluminium steerer, three side mounts (bags, bottle cages)' },
                  { k: 'Cockpit', v: '6061 T6 alloy bar Ø 31.8 mm, 16° flare, 70 mm reach, 130 mm drop; ±7° stem, 60 to 100 mm by size' },
                  { k: 'Weight, load', v: '10.88 kg in M; 110 kg maximum, rider and luggage included' },
                  { k: 'Warranty', v: 'Lifetime on the frame, 5 years on the fork, 2 years on paint and components' }
                ],
                note: '1× drivetrain: no front derailleur and no dropped chain over bumps, at the cost of wider jumps between sprockets than a 2×.'
              }
            },
            rs500: {
              debutant: {
                titre: 'In plain words',
                points: [
                  'Thicker than the RS 100: terry loops all over the foot.',
                  'The top of the foot breathes through a ventilated zone.',
                  'A band hugs the mid-foot: the sock does not twist.',
                  'Reinforced heel, toe and sole: they last.',
                  'Sold in packs of 3 pairs.'
                ],
                conseil: 'Two or three matches a week: one pack is enough. Wash them once before the first one.'
              },
              expert: {
                titre: 'Expert sheet',
                lignes: [
                  { k: 'Composition', v: '76% combed cotton, 14% polyester, 8% polyamide, 2% elastane' },
                  { k: 'Construction', v: 'Full terry under the foot, ventilated mesh on top, flat seams, mid-calf cuff' },
                  { k: 'Reinforcements', v: 'Toe, heel and sole: cotton yarn twisted with a polyamide yarn' },
                  { k: 'Hold', v: 'Elastic band at the cuff, mid-foot hold' },
                  { k: 'Validation', v: 'Lab: toxicology, UV, abrasion, accelerated ageing, repeated washing; on-court testing in real play' },
                  { k: 'Declared weight', v: '0.164 kg' },
                  { k: 'Sizes', v: 'EU 35 to 50 in 4 sizes; pack of 3 pairs' },
                  { k: 'Care, warranty', v: '40 °C maximum, low-temperature tumble dry; 1-year warranty' }
                ],
                note: 'Compared with the RS 100 (79% cotton, localised terry), the RS 500 adds 6 points of polyamide and full terry: more cushioning and longer life, slightly warmer.'
              }
            },
            grlvl: {
              debutant: {
                titre: 'In plain words',
                points: [
                  'Made to start gravel riding: back roads, trails, everyday trips.',
                  'One chainring and 8 gears: one shifter, nothing to think about.',
                  'Disc brakes that bite hard, even when wet.',
                  '38 mm knobbly tyres: they grip on gravel.',
                  'Comes with lights, bell and pedals: ready to ride.',
                  'Mudguards, rack and bags all fit.'
                ],
                conseil: 'New brakes need bedding in: about thirty gradual stops on a flat road before the first descent. Your frame size: with the guide just below.'
              },
              expert: {
                titre: 'Expert sheet',
                lignes: [
                  { k: 'Drivetrain', v: 'Microshift Acolyte 1×8: 38-tooth chainring, 12–42 cassette (12-15-18-21-24-28-34-42), SpringLock derailleur' },
                  { k: 'Gearing', v: 'Ratio 0.90 to 3.17 (350% range): about 1.9 to 6.8 m per crank turn on 700×38' },
                  { k: 'Brakes', v: 'TRP Spyre dual-piston mechanical discs, 160 mm rotors front and rear; bedding-in required' },
                  { k: 'Wheels, tyres', v: 'Triban Gravel 6063 T66 alloy, 622×23C, 32 spokes, tubeless ready; BTWIN 700×38 wire bead' },
                  { k: 'Frame', v: 'Triban EvoG 6061 T6 alloy, 1,750 g in M; QR 9×135; tyres up to 700×42 or 650×47' },
                  { k: 'Fork', v: 'Carbon, three mounts per leg (2 × 1 kg maximum)' },
                  { k: 'Cockpit', v: 'ERGO bar, 16° flare, 400 to 460 mm; 60 to 100 mm stem by size; Ø 27.2 mm seatpost' },
                  { k: 'Weight, load', v: '11.5 kg in M; 110 kg maximum, rider and luggage included' },
                  { k: 'Warranty', v: 'Frame and fork for life, 2 years on paint and components' }
                ],
                note: 'Compared with the GRVL AF Apex (1×12, hydraulic discs, 45 mm tyres): €400 less, brakes to adjust as they wear and wider jumps between sprockets. Going tubeless is still possible.'
              }
            },
            roller: {
              debutant: {
                titre: 'In plain words',
                points: [
                  'The shell extends: one skate for 4 sizes.',
                  'Buckle, strap and laces: the foot stays put, the ankle is supported.',
                  'A rear brake to learn how to stop.',
                  '72 mm wheels: stable and easy to control.',
                  'For boys and girls who are starting out.'
                ],
                conseil: 'Helmet, knee pads, elbow pads and wrist guards from the very first ride.'
              },
              expert: {
                titre: 'Expert sheet',
                lignes: [
                  { k: 'Fit', v: 'Shell adjusts over 4 sizes: EU 32–35 or 36–39 depending on the model' },
                  { k: 'Closure', v: 'Micro-adjust buckle, 45° power strap, laces' },
                  { k: 'Frame', v: 'Aluminium, 4 inline wheels' },
                  { k: 'Wheels', v: '72 mm, 80A hardness' },
                  { k: 'Bearings', v: 'ABEC 7' },
                  { k: 'Braking', v: 'Rear brake pad' },
                  { k: 'Declared weight', v: '2.28 kg' },
                  { k: 'Use, warranty', v: 'Freestyle and freeride, beginner level; 2-year warranty' }
                ],
                note: '72 mm at 80A: a stability and grip compromise for learning. Bigger wheels would be faster, but call for more balance.'
              }
            },
            tente: {
              debutant: {
                titre: 'In plain words',
                points: [
                  'Take it out of the bag: it unfolds by itself.',
                  'Two people sleep inside, with room for shoes.',
                  'It is dark and cooler inside, even in full sun.',
                  'It holds up in heavy rain and wind.',
                  'To fold it, a button and guided folding.'
                ],
                conseil: 'Put in every peg and tension the guy lines from the first night, even in fine weather.'
              },
              expert: {
                titre: 'Expert sheet',
                lignes: [
                  { k: 'Structure', v: 'Freestanding dome, fibreglass poles, EASY push-button pitching' },
                  { k: 'Bedroom', v: '145 × 205 cm, usable height 110 cm; sleeping width 70 cm max per person' },
                  { k: 'Fabric', v: 'PU-coated polyester, Fresh & Black: 99% darkness' },
                  { k: 'Hydrostatic head', v: 'Flysheet > 2,000 mm, groundsheet > 5,000 mm, heat-taped seams' },
                  { k: 'Wind', v: '50 km/h (force 6) in a wind tunnel, guyed' },
                  { k: 'Ventilation', v: '2 doors, mesh inner, mechanical vents, ground gap all the way round' },
                  { k: 'Weight, volume', v: '4.9 kg; bag 59 × 20 × 20 cm (24 L)' },
                  { k: 'Warranty', v: '5 years, spare parts 10 years' }
                ],
                note: 'Built for camping (about 4 weeks a year), not trekking: at 4.9 kg with a 59 cm bag, it travels by car rather than on your back.'
              }
            },
            sac: {
              debutant: {
                titre: 'In plain words',
                points: [
                  'Big enough for a day out: picnic, bottle, jacket.',
                  'Light: 440 grams empty.',
                  'The back and straps are padded.',
                  'Five pockets so you never search, one of them for a laptop.',
                  'It copes with light rain, not a downpour.'
                ],
                conseil: 'Heaviest items at the bottom against your back, the rain jacket on top.'
              },
              expert: {
                titre: 'Expert sheet',
                lignes: [
                  { k: 'Volume', v: '18 L usable (“20 L” range)' },
                  { k: 'Weight', v: '440 g' },
                  { k: 'Carrying', v: 'Padded back and straps, chest strap, thumb loops; no hip belt' },
                  { k: 'Storage', v: '5 pockets: main compartment, 2 zipped pockets, 2 bottle holders, 15″ laptop or bladder divider' },
                  { k: 'Fabric', v: 'PU-coated polyester, water-repellent, not waterproof, no rain cover' },
                  { k: 'Warranty', v: '10 years outside normal wear' }
                ],
                note: 'With no hip belt, the weight sits on your shoulders: beyond 5 kg or half a day of walking, a hiking pack with a belt will be more comfortable.'
              }
            },
            ballon: {
              debutant: {
                titre: 'In plain words',
                points: [
                  'The club training ball, at a small price.',
                  'Size 5 from age 12; size 4 between 9 and 12.',
                  'Its cover stands up to repeated kicks.',
                  'It bounces like a match ball.',
                  'It loses a little air over a few days: that is normal.'
                ],
                conseil: 'Moisten the needle before inflating, or you will damage the valve.'
              },
              expert: {
                titre: 'Expert sheet',
                lignes: [
                  { k: 'Size 5', v: '410 to 450 g, circumference 68 to 70 cm' },
                  { k: 'Construction', v: 'Machine-stitched, 32 panels, TPU and EVA cover' },
                  { k: 'Sphericity', v: 'Mean deviation ≤ 1.8% over 4,500 points (FIFA Basic)' },
                  { k: 'Bounce', v: '125 to 155 cm after a 2 m drop, spread ≤ 10 cm' },
                  { k: 'Retention', v: '0.8 bar, loss ≤ 15% in 72 h' },
                  { k: 'Endurance', v: '2,500 kicks at 50 km/h: circumference + 1.5 cm max, pressure − 12.5% max' },
                  { k: 'Water', v: 'Uptake ≤ 15% after 250 compressions' },
                  { k: 'Warranty', v: '2 years' }
                ],
                note: 'A FIFA Basic training ball, not a top-end match ball: machine stitching copes better than thermo-bonding with worn artificial pitches.'
              }
            },
            montre: {
              debutant: {
                titre: 'In plain words',
                points: [
                  'It measures your workouts: distance, speed, heart rate.',
                  'Very light: 36 grams, you forget it is on your wrist.',
                  'Two weeks without charging in everyday use.',
                  'It goes in the water: pool and surface swimming.',
                  'The Decathlon app prepares your workouts.'
                ],
                conseil: 'Start with free runs: training plans will come after a few weeks of data.'
              },
              expert: {
                titre: 'Expert sheet',
                lignes: [
                  { k: 'GNSS', v: 'Dual-frequency' },
                  { k: 'Sensors', v: 'Optical wrist heart rate, barometric altimeter; chest strap compatible' },
                  { k: 'Battery', v: '14 days (watch), 20 h (GPS)' },
                  { k: 'Water resistance', v: '5 ATM' },
                  { k: 'Display', v: 'Transflective MIP, Gorilla® glass; 44 mm case' },
                  { k: 'Metrics', v: 'VO2 max, load, fatigue, recovery, overnight HRV, cadence, stride, SWOLF' },
                  { k: 'Ecosystem', v: 'Decathlon Hub (iOS, Android); export to Strava, Apple Health' },
                  { k: 'Weight', v: '36 g (nylon), 45 g (silicone)' }
                ],
                note: 'The MIP display reads in full sun and saves battery, at the cost of duller colours than AMOLED. This is not a medical device.'
              }
            }
          },
          avis: {
            kicker: 'Customer reviews',
            titre: 'Useful reviews first',
            texte: 'The engine reads every review: real-world use (duration, distance, washes), concrete details, balanced opinion, “helpful” votes and closeness to your level. It turns that into a usefulness score, tells you why a review ranks first, and lets you filter.',
            demo: 'Review sample written to demonstrate the sorting: these are not real Decathlon reviews.',
            filtres: 'Review filters',
            note: 'Rating', notes: ['All', '5 ★', '4 ★', '3 ★ or less'],
            affiner: 'Refine', terrain: 'Real-world use',
            monNiveau: { debutant: 'Beginner reviews', expert: 'Experienced reviews' },
            themes: 'Topics mentioned',
            ordre: 'Sort by',
            ordres: { utilite: 'Usefulness', recents: 'Most recent', haute: 'Highest rated', basse: 'Lowest rated' },
            compte: '{n} of {total} reviews, sorted by {o}',
            aucun: 'No review matches: remove a filter.',
            reinit: 'Show all',
            etoiles: '{n} out of 5',
            utilite: 'Usefulness {n}',
            raisons: { terrain: 'Real-world use', detail: 'Detailed', nuance: 'Balanced', votes: '{n} helpful votes', niveau: 'Your level' },
            niveaux: { debutant: 'Beginner', expert: 'Experienced' },
            sujets: {
              confort: 'Comfort', durabilite: 'Durability', taille: 'Size', lavage: 'Washing',
              freinage: 'Braking', transmission: 'Gears', poids: 'Weight', pneus: 'Tyres', maintien: 'Support', roues: 'Wheels',
              montage: 'Pitching', obscurite: 'Darkness', pluie: 'Rain', vent: 'Wind', portage: 'Carrying', poches: 'Pockets',
              rebond: 'Bounce', pression: 'Pressure', gps: 'GPS', autonomie: 'Battery', nage: 'Swimming', appli: 'App'
            },
            liste: {
              chaussettes: [
                { note: 5, auteur: 'Camille', niveau: 'debutant', date: '2026-10', utile: 41, texte: 'I am new to tennis: after three months at two sessions a week, not a single blister and the heel has not moved. They stay put in the shoe.' },
                { note: 5, auteur: 'Hugo', niveau: 'debutant', date: '2026-11', utile: 2, texte: 'Great, nothing to add!' },
                { note: 4, auteur: 'Inès', niveau: 'expert', date: '2026-08', utile: 27, texte: 'Padel four times a week for six months. The reinforced heel holds up, but the cotton stays damp in matches over an hour and a half: I keep them for training.' },
                { note: 3, auteur: 'Marc', niveau: 'expert', date: '2026-06', utile: 18, texte: 'Comfortable, however after about forty washes the terry under the forefoot has flattened and the cuff is loosening.' },
                { note: 5, auteur: 'Léa', niveau: 'debutant', date: '2026-09', utile: 9, texte: 'Very soft, my son wears them for badminton at school. The pack of 3 is handy.' },
                { note: 2, auteur: 'Thomas', niveau: 'debutant', date: '2026-03', utile: 6, texte: 'They run small: I am a 43 and took the 43–46, they squeeze the calf. Easy exchange in store.' },
                { note: 4, auteur: 'Sofia', niveau: 'expert', date: '2025-12', utile: 14, texte: 'Competitive squash: good hold and no irritation over two hours, but they dry slowly after washing, allow a night.' },
                { note: 5, auteur: 'Nadia', niveau: 'debutant', date: '2026-11', utile: 0, texte: 'Perfect to get started, cheap and comfortable.' }
              ],
              velo: [
                { note: 5, auteur: 'Julien', niveau: 'debutant', date: '2026-09', utile: 33, texte: 'My first gravel bike: 1,200 km in four months, from forest tracks to back roads. One shifter, I never have to think, and steep climbs stay seated.' },
                { note: 4, auteur: 'Claire', niveau: 'expert', date: '2026-07', utile: 29, texte: 'Five days of bikepacking in the Vercors with 18 kg of bags. Hydraulic brakes flawless downhill, but the gaps between sprockets show on the flat in a group.' },
                { note: 5, auteur: 'Romain', niveau: 'expert', date: '2026-10', utile: 21, texte: 'Went tubeless in the first week: 3,000 km without a puncture. The alloy frame is stiff, but the 45 mm tyres filter vibrations well.' },
                { note: 3, auteur: 'Bastien', niveau: 'expert', date: '2026-04', utile: 15, texte: 'Good value for money, however the 10.9 kg shows on long climbs and the wheels deserve an upgrade.' },
                { note: 5, auteur: 'Emma', niveau: 'debutant', date: '2026-11', utile: 4, texte: 'Gorgeous bike, lovely colour.' },
                { note: 4, auteur: 'Karim', niveau: 'debutant', date: '2026-05', utile: 11, texte: 'Twenty km of commuting a day since winter, with mudguards and rack: nothing to report, just a cable adjustment at 500 km.' },
                { note: 2, auteur: 'Pauline', niveau: 'debutant', date: '2026-02', utile: 8, texte: 'Between two sizes, I took the M without trying: too long for me, I had to change the stem. Try before you buy.' },
                { note: 5, auteur: 'Yanis', niveau: 'expert', date: '2025-11', utile: 3, texte: 'Excellent.' }
              ],
              rs500: [
                { note: 5, auteur: 'Antoine', niveau: 'expert', date: '2026-10', utile: 36, texte: 'Tennis three times a week for eight months: the full terry really cushions footwork and the reinforced toe has not budged. One drawback, they are warm in summer.' },
                { note: 4, auteur: 'Chloé', niveau: 'expert', date: '2026-07', utile: 22, texte: 'In a tournament, two matches in one day without a single blister. But they are thicker than my old RS 100: I had to loosen my laces.' },
                { note: 5, auteur: 'Lucas', niveau: 'debutant', date: '2026-11', utile: 3, texte: 'Comfortable and tough.' },
                { note: 3, auteur: 'Paul', niveau: 'expert', date: '2026-05', utile: 12, texte: 'After about fifty washes at 40 °C, the top band loosens a little. The heel is intact.' },
                { note: 5, auteur: 'Manon', niveau: 'debutant', date: '2026-09', utile: 8, texte: 'I wear them for padel and the gym, the foot breathes well thanks to the ventilated top.' },
                { note: 4, auteur: 'Yasmine', niveau: 'debutant', date: '2026-02', utile: 5, texte: 'True to size: I am a 39, took the 39–42, perfect. The pack of 3 is good value.' }
              ],
              grlvl: [
                { note: 5, auteur: 'Mehdi', niveau: 'debutant', date: '2026-10', utile: 31, texte: 'First gravel bike: 800 km in three months between commuting and towpaths. Eight gears are enough, but very steep climbs need standing on the pedals.' },
                { note: 4, auteur: 'Sarah', niveau: 'expert', date: '2026-08', utile: 24, texte: 'Good bike for the price. The mechanical brakes need adjusting after bedding in, but then they stop well even in the rain.' },
                { note: 5, auteur: 'Louis', niveau: 'debutant', date: '2026-11', utile: 2, texte: 'Lovely green, I love it.' },
                { note: 3, auteur: 'Nicolas', niveau: 'expert', date: '2026-04', utile: 17, texte: 'Went tubeless after two weeks: fewer punctures, but the 11.5 kg and 8 gears hold you back on 100 km rides.' },
                { note: 5, auteur: 'Élodie', niveau: 'debutant', date: '2026-06', utile: 9, texte: 'Delivered with lights and bell, I rode it the same day. Assembly with the supplied key takes twenty minutes.' },
                { note: 2, auteur: 'Mathis', niveau: 'debutant', date: '2026-01', utile: 6, texte: 'Between two sizes, I took the M: a bit long for me. The guide recommends the smaller one for gravel, I should have listened.' }
              ],
              roller: [
                { note: 5, auteur: 'Zoé', niveau: 'debutant', date: '2026-10', utile: 27, texte: 'My 8-year-old daughter has worn them for six months: we have already extended the shell by one size, she has two left.' },
                { note: 4, auteur: 'Samir', niveau: 'expert', date: '2026-09', utile: 18, texte: 'Good support thanks to the 45° strap, but the 80A wheels wear fast on rough tarmac: rotated after two months.' },
                { note: 5, auteur: 'Jade', niveau: 'debutant', date: '2026-11', utile: 1, texte: 'Great skates, my son is delighted!' },
                { note: 3, auteur: 'Olivier', niveau: 'debutant', date: '2026-03', utile: 11, texte: 'My 7-year-old son took three sessions to dare use the brake. On the other hand the closure is simple and the ankle well supported.' },
                { note: 5, auteur: 'Céline', niveau: 'expert', date: '2026-07', utile: 7, texte: 'At the skatepark all summer: sturdy alloy frame, and the ABEC 7 bearings still spin well.' },
                { note: 4, auteur: 'Malik', niveau: 'debutant', date: '2026-05', utile: 4, texte: 'Size adjustment in two minutes. A bit heavy for my daughter at first.' }
              ],
              tente: [
                { note: 5, auteur: 'Aurélie', niveau: 'debutant', date: '2026-08', utile: 34, texte: 'Three weeks of family camping this summer: up in two seconds, folded in two minutes once you get the knack. In the morning it is still night inside, the kids sleep until 9.' },
                { note: 4, auteur: 'Vincent', niveau: 'expert', date: '2026-07', utile: 23, texte: 'A night-long storm in the Ardèche without a drop inside, guy lines tight. However 4.9 kg and a 59 cm bag: it is a car-boot tent, not a hiking one.' },
                { note: 5, auteur: 'Lina', niveau: 'debutant', date: '2026-11', utile: 1, texte: 'Brilliant, I recommend it!' },
                { note: 3, auteur: 'Franck', niveau: 'expert', date: '2026-06', utile: 15, texte: 'Folding takes two or three tries, but then it is quick. On the other hand, condensation on waking if you close all the vents.' },
                { note: 5, auteur: 'Maëlle', niveau: 'debutant', date: '2026-09', utile: 9, texte: 'Four-day festival at 30 °C: Fresh & Black changes everything, you do not suffocate at 8 am.' },
                { note: 4, auteur: 'Thierry', niveau: 'expert', date: '2026-04', utile: 6, texte: 'Roomy for two with 65 cm self-inflating mattresses. A thick air mattress does not fit well.' }
              ],
              sac: [
                { note: 5, auteur: 'Clément', niveau: 'debutant', date: '2026-10', utile: 26, texte: 'I have used it for six months for work and weekend walks: the 15-inch laptop fits in the divider, and the padded straps do not dig into my shoulders.' },
                { note: 4, auteur: 'Rania', niveau: 'expert', date: '2026-08', utile: 19, texte: 'Perfect for three-hour hikes. But with no hip belt, beyond 5 kg you feel the weight on your shoulders.' },
                { note: 5, auteur: 'Noé', niveau: 'debutant', date: '2026-11', utile: 2, texte: 'Great bag for the price.' },
                { note: 3, auteur: 'Gaëlle', niveau: 'debutant', date: '2026-05', utile: 12, texte: 'Practical, however one bottle pocket came unstitched after two months. Exchanged in store without fuss.' },
                { note: 4, auteur: 'Hamid', niveau: 'expert', date: '2026-03', utile: 8, texte: 'Caught in a downpour: the inside was wet. It is water-repellent, not waterproof, bring a cover.' },
                { note: 5, auteur: 'Juliette', niveau: 'debutant', date: '2026-07', utile: 5, texte: 'My son takes it on school trips, five pockets, he finds everything.' }
              ],
              ballon: [
                { note: 5, auteur: 'Mickaël', niveau: 'expert', date: '2026-10', utile: 29, texte: 'U13 coach: twelve balls bought in September, three sessions a week on artificial turf. The seams hold, just a top-up every ten days.' },
                { note: 4, auteur: 'Ines', niveau: 'debutant', date: '2026-09', utile: 14, texte: 'Good ball for playing in the park with my kids. It loses a little pressure in a week, but the product page says so.' },
                { note: 5, auteur: 'Adam', niveau: 'debutant', date: '2026-11', utile: 2, texte: 'Great ball!' },
                { note: 2, auteur: 'Serge', niveau: 'expert', date: '2026-02', utile: 11, texte: 'After two months on a hard gravel pitch, the cover is scuffed and a panel is peeling. For grass yes, for hard ground no.' },
                { note: 5, auteur: 'Kenza', niveau: 'debutant', date: '2026-06', utile: 7, texte: 'Consistent bounce, it does not fly off at an angle when you kick it. Perfect for learning.' },
                { note: 4, auteur: 'Patrick', niveau: 'expert', date: '2026-04', utile: 5, texte: 'Size 5 for my 11-year-old son: a bit heavy, size 4 would have been better at his age.' }
              ],
              montre: [
                { note: 5, auteur: 'Bertrand', niveau: 'expert', date: '2026-11', utile: 21, texte: 'Two months of marathon training, five runs a week: the dual-frequency GPS track hugs the buildings in town, and the training load spared me an injury.' },
                { note: 4, auteur: 'Alice', niveau: 'debutant', date: '2026-10', utile: 13, texte: 'I am new to running: 36 g, I forget it is on my wrist. However the app takes a while to fully understand.' },
                { note: 5, auteur: 'Ethan', niveau: 'debutant', date: '2026-11', utile: 1, texte: 'Very nice watch.' },
                { note: 3, auteur: 'Laure', niveau: 'expert', date: '2026-09', utile: 10, texte: 'Battery as stated, twelve days with three GPS runs. But in the pool the lap count is wrong one time in ten.' },
                { note: 5, auteur: 'Rémi', niveau: 'expert', date: '2026-10', utile: 6, texte: '40 km mountain trail: the barometric elevation is accurate, and there was battery left at the finish.' },
                { note: 4, auteur: 'Sonia', niveau: 'debutant', date: '2026-08', utile: 4, texte: 'Automatic sync with Strava. The screen is readable in the sun, less colourful than a pricier watch.' }
              ]
            }
          }
        },
        equipe: { titreOnglet: 'The curators · AUBE', titre: 'Team AEIC',
          description: 'The curators of the AUBE museum: team AEIC from IUT du Littoral Côte d\'Opale (Calais), back from 2046 for the Nuit de l\'Info 2026.',
          faits: [
            { chiffre: '4:39 pm', unite: '→ 8:01 am', texte: 'From sunset to sunrise in Mulhouse, on 3 and 4 December. Twentieth edition since 2007.' },
            { chiffre: '6,177', unite: 'students', texte: '903 teams and 79 sites in 2025, all on the same brief, revealed at sunset.' },
            { chiffre: '2nd', unite: 'in 2025', texte: 'The IUT team “Les guignols de l\'info” finished second in the “Clean up the web” challenge. We are aiming higher.' }
          ], journalKicker: 'Night log', journalTitre: 'What we actually did, hour by hour.', ndiKicker: 'The Nuit de l\'Info',
          kicker: 'The curators · Team AEIC', chapo: 'They saw 2046 and came back to tell the tale: four students from IUT du Littoral Côte d\'Opale, in Calais, keeping the museum for one night.',
          assoLien: 'AEIC, the society behind the team' },
        asso: {
          titreOnglet: 'Friends of the Museum · AUBE',
          description: 'AEIC, the Calais computing students\' society (IUT du Littoral Côte d\'Opale): cafeteria, events, student life. The curators of the AUBE museum are members.',
          kicker: 'Friends of the Museum · AEIC',
          titre: 'Behind the museum, a society.',
          chapo: 'AEIC, the Association Étudiante Informatique de Calais, is the computing students\' society of IUT du Littoral Côte d\'Opale. The curators of the museum are members.',
          quiKicker: 'Who we are',
          quiTitre: 'Computing students, in Calais.',
          quiTexte: 'AEIC is the society of computing students at IUT du Littoral Côte d\'Opale, on the Calais campus. It is run by student volunteers, for students: a place to meet between classes, and a team that keeps the department lively.',
          activitesKicker: 'What we do',
          activitesTitre: 'A cafeteria, events, a community.',
          activites: [
            { titre: 'Cafeteria and sales', texte: 'The society\'s bar: drinks and snacks between classes, run by members.' },
            { titre: 'Events', texte: 'Evenings, meet-ups and highlights through the year, so the department is more than a classroom.' },
            { titre: 'Membership', texte: 'Joining means supporting the society and taking part in what it organises.' },
            { titre: 'Running the society', texte: 'A student committee that keeps the accounts, the stock and the projects, like a real small organisation.' }
          ],
          lienKicker: 'The team of the Night',
          lienTitre: 'The curators of the museum are AEIC members.',
          lienTexte: 'Team AEIC, keeping AUBE tonight, comes from the society: Thibault Frappart, Ella Mahieu, Adrien Remond and Florian Senicourt, together for the Nuit de l\'Info.',
          lienBouton: 'Meet the team',
          outilKicker: 'Our home-made tool',
          outilTitre: 'A desktop, coded by us.',
          outilTexte: 'To run the cafeteria, memberships and events, the society relies on its own admin tool, built by its members: a macOS-style desktop interface, written in PHP, with no framework. Our training ground, and it is used every day.',
          outilNote: 'Internal tool, for the society\'s committee only.',
          contactKicker: 'Contact',
          contactTitre: 'Find us.',
          contactLieuLibelle: 'Where',
          contactLieu: 'IUT du Littoral Côte d\'Opale, Calais',
          contactAttente: 'The society\'s contact details are coming here soon.',
          contactCourrielLibelle: 'Email',
          contactCourriel: 'contact@aube-asso.fr',
          contactEtablissementLibelle: 'Institution',
          contactEtablissement: 'Computing department, IUT du Littoral Côte d\'Opale — Calais campus',
          contactBureauLibelle: 'Board',
          contactBureau: 'Thibault Frappart, president',
          contactEcrireLibelle: 'Write to us',
          contactEcrireBouton: 'Email the society',
          contactEquipeLien: 'Meet the board and the team'
        },
        connexion: {
          titreOnglet: 'Sign in · AUBE', kicker: 'Player account', titre: 'Your night, counted in points.',
          description: 'AUBE player account: create an account, earn XP in the escape game and the quiz, climb from nightfall to sunrise.',
          modes: { connexion: 'Sign in', inscription: 'Sign up' },
          bascule: 'Form mode',
          champs: { pseudo: 'Name', mdp: 'Password', email: 'Email (optional)', voir: 'Show', cacher: 'Hide' },
          aides: {
            pseudo: '3 to 30 characters: letters, digits, space . _ -',
            mdp: 'At least 10 characters. A short sentence will do.',
            email: 'Only so we can get back to you, if you wish.'
          },
          erreurs: {
            pseudo: 'The name must be 3 to 30 characters long (letters, digits, space . _ -).',
            mdp: 'The password must be at least 10 characters long.',
            email: 'This address does not look valid.',
            requis: 'Please fill in this field.',
            reseau: 'The server is not responding. Check your connection, then try again.'
          },
          envoyer: { connexion: 'Sign in', inscription: 'Create my account' },
          attente: 'One moment…',
          bienvenue: 'Welcome, {pseudo}.',
          bienvenueNouveau: 'Account created. Welcome, {pseudo}.',
          chapo: 'An account keeps your progress: every escape game you finish and every right quiz answer moves you up, from nightfall to sunrise.',
          donnees: 'What we keep: your name, your password in hashed form (unreadable, even to us), your email if you give it, and your points. Nothing else, and you can delete it all from your account.',
          gainsKicker: 'How you score',
          gains: [{ texte: 'per escape game finished' }, { texte: 'if your time makes the top 10' }, { texte: 'per right quiz answer, once per question' }]
        },
        espace: { titreOnglet: 'Your account · AUBE', kicker: 'Player account', chapo: 'Your progress, checked by the server: the browser sends your answers, never your points.',
          description: 'Your AUBE player account: level, XP, best times and recent activity, checked by the server.',
          titre: 'Hello.', bonjour: 'Hello, {pseudo}.',
          chargement: 'Loading your account…',
          redirection: 'You are not signed in. Taking you to the sign-in page…',
          versConnexion: 'Sign in',
          horsLigne: 'Offline: your account will show once the network is back.',
          erreur: 'Your account is temporarily unavailable. Try again in a moment.',
          profil: { rang: 'Rank', classement: 'Leaderboard', depuis: 'Member since', sur: 'of', place: '{rang} of {sur}' },
          xp: { kicker: 'Progress', niveau: 'Level', encore: '{n} XP to go before {nom}.', max: 'Top level: the sun is up.', barre: 'Progress to the next level', vers: '{pct}% towards {nom}' },
          paliers: 'The six levels',
          stats: {
            kicker: 'Your numbers', parties: 'Games played', partiesDetail: 'escape game and quiz',
            temps: 'Best time', tempsDetail: 'escape game, penalties included',
            quiz: 'Best quiz', quizDetail: 'right answers',
            acquises: 'Questions earned', acquisesDetail: 'each one pays out once',
            aucun: '\u2014'
          },
          historique: { kicker: 'Recently', titre: 'Latest activity', vide: 'Nothing yet. Start a game: it will show up here.' },
          actions: { jeu: 'Play the escape game', quiz: 'Take the quiz', deconnexion: 'Sign out' },
          suppression: {
            resume: 'Delete my account',
            texte: 'The account, the email and the points are erased straight away. Scores already on the escape game board stay, under the name chosen at the end of the game.',
            mdp: 'Password to confirm',
            bouton: 'Delete for good',
            ok: 'Account deleted.'
          },
          instant: 'just now',
          types: { jeu: 'Puzzle Room', quiz: 'The Workshop', compte: 'Account' }
        },
        jury: { titreOnglet: 'For the judges · AUBE', kicker: 'For the judges · Behind the scenes',
          description: 'The AUBE museum\'s judges\' page: how to check each challenge in 30 seconds, Nuit de l\'Info 2026.',
          attendu: 'Expected result', copier: 'Copy', copie: 'Copied', copieKo: 'Select the command', titre: 'Every challenge checks out in 30 seconds.', chapo: 'Behind the scenes of the museum. No need to take our word for it: one command, link or button per challenge, and the expected result.',
          getlink: {
            kicker: 'Offline crossing · Getlink',
            titre: 'The network drops. The site carries on.',
            texte: 'Tap “Crossing mode”: the network is cut for 50 seconds and five tunnel events follow one another, the site stays readable. Second test: cut the network on the escape game and submit an answer, it is kept and sent once the network is back.',
            bouton: 'Crossing mode',
            lien: 'Try it on the escape game'
          },
          cameleon: {
            kicker: 'Chameleon description · Decathlon Digital', titre: 'A page that changes skin with the product.',
            texte: 'Switch from socks to the gravel bike: the page turns into a spec sheet, and the deciding score is shown at the bottom.',
            lien: 'Open the chameleon page'
          },
          curl: {
            kicker: 'Curl it', titre: 'The whole site reads in a terminal.',
            texte: 'Same content, same data as the browser version, in 80 columns.',
            res1: 'The contents page as text, boxes included.', res2: 'The quiz, playable as text.'
          },
          escape: {
            kicker: 'Cyber Escape · Aman Technologies', titre: 'The answers are never in the browser.',
            texte: 'The server refuses the answers file, and the clock runs server-side: a hand-crafted score is rejected.',
            res1: '403: file refused.', res2: '410: scores go through the server, which measures the time.',
            lien: 'Open the escape game'
          }
        },
        piege: {
          titreOnglet: 'Sign in · AUBE Treasury',
          titreRevele: 'Phishing simulation · The Strongroom · AUBE',
          description: 'Phishing training simulation (room 02 of the Cyber Escape): the fake page the treasury email led to, then the lesson. Nothing is typed, nothing is sent.',
          kicker: 'The Strongroom · Room 02 · Mailroom',
          titre: 'What the button was hiding',
          chapo: 'This is the page “Confirm on aube-asso.fr” led to. Look at it the way the treasurer saw it last night at 11 pm, in a hurry.',
          fenetre: {
            libelle: 'Simulated browser window',
            onglet: 'Sign in · AUBE Treasury',
            marque: 'Treasury',
            titre: 'Confirm receipt of your donation',
            texte: 'A €500.00 transfer is pending for your charity. To release it, sign in and confirm the receiving account.',
            montant: 'Pending donation',
            statut: 'On hold',
            compteur: 'Automatic cancellation in',
            email: 'Login (email address)',
            mdp: 'Password',
            iban: 'IBAN of the receiving account',
            bouton: 'Confirm and release the donation',
            securise: 'Secure connection · 100% protected payment'
          },
          revele: {
            bandeau: 'Training simulation: nothing was typed, nothing was sent.',
            titre: 'Stop. That was the trap.',
            actionChamp: 'You were about to type in the “{champ}” field.',
            actionBouton: 'You clicked “{bouton}”.',
            texte: 'Had you typed your login here, it would have gone to confirmation-don.co the moment you confirmed, with nothing odd on screen: often the page then sends you on to the real site, so you suspect nothing.',
            garantie: 'Here, the fields are locked: not a single character was read, kept or sent. This page has no form and sends nothing.',
            adresse: {
              titre: 'Read the address right to left',
              texte: 'The owner of an address is read just before the first “/”: the last two parts of the name. Everything written in front of it belongs to them too.',
              libelle: 'Address, broken down',
              protocole: { nom: 'Protocol', texte: 'The padlock proves the connection is encrypted, not that the site is honest: a fake site gets its certificate in minutes.' },
              leurre: { nom: 'Decoy subdomain', texte: '“aube-asso.fr” is just a label here: whoever owns confirmation-don.co can write anything they like in front of it.' },
              domaine: { nom: 'The real domain', texte: 'confirmation-don.co: this is what controls the page. Bought for a few euros, it has nothing to do with AUBE.' },
              chemin: { nom: 'Path', texte: 'One page among others on that same site. It says nothing about the owner.' },
              mobile: 'On a phone, the address bar often cuts the end off: all you see is “aube-asso.fr…”. That is exactly what the scammer is counting on.'
            },
            signaux: {
              titre: 'The four signals in the message',
              urgence: { nom: 'Urgency', texte: '“URGENT”, “before midnight”, “or cancelled”: time pressure is there to stop you checking.' },
              expediteur: { nom: 'The sender', texte: '“AUBE Treasury <tresorerie@aube-asso.fr>” can be written freely; replies go to confirmation-don.co and the SPF check fails.' },
              donnees: { nom: 'The data requested', texte: 'Login and bank details by email: no serious organisation asks for them this way, and receiving a donation never requires your password.' },
              lien: { nom: 'Link ≠ label', texte: 'The button says “aube-asso.fr”, the status bar shows another address. Hover before you click.' }
            },
            chrono: {
              titre: 'Timeline of an ordinary scam',
              etapes: [
                { quand: 'D − 3', texte: 'The scammer buys confirmation-don.co for a few euros, under a false name.' },
                { quand: 'Last night, 22:14', texte: 'The message goes out to contact@aube-asso.fr, a public address found on the museum’s site.' },
                { quand: 'Last night, 23:02', texte: 'Click on “Confirm”, then the mailbox login and password are typed in.' },
                { quand: 'Last night, 23:03', texte: 'The login reaches the scammer; the page forwards to the real site. Nothing looks wrong.' },
                { quand: 'Tonight, 22:10', texte: 'ECLIPSE signs in with the stolen password and locks the museum down.' }
              ]
            },
            signaler: {
              titre: 'Why report it',
              texte: 'A report gets the domain blocked faster by mail services and browsers: it protects the next people on the list. In France: signal-spam.fr for emails, 33700 for text messages, cybermalveillance.gouv.fr for help. At the museum, tell the person in charge, even after clicking.',
              clique: 'Already typed a password? Change it right away, everywhere it was used, and turn on two-factor authentication.'
            },
            retour: 'Back to room 02',
            rejouer: 'See the trap page again'
          }
        },
        cyber: {
          titreOnglet: 'The Strongroom · AUBE',
          description: 'Cyber Escape: ransomware has locked the AUBE museum. Six rooms to take back, six cybersecurity puzzles (password, phishing, rogue Wi-Fi, social engineering, data leak, alarm code), checked in your browser. Aman Technologies challenge, Nuit de l\'Info 2026.',
          kicker: 'The Strongroom · Cyber Escape · Aman Technologies',
          titre: 'Cyber Escape',
          chapo: 'The night of 3 to 4 December, 10:10 pm. Ransomware has just locked the museum: doors, screens, ticketing. You are on duty. Six rooms to take back, one by one, before opening time.',
          etat: { enigmes: 'Rooms', indices: 'Hints', chrono: 'Time', etoiles: 'Stars', libelle: 'Cyber Escape status' },
          reinitialiser: 'Start over',
          reinitConfirm: 'Erase the current game? (Your best score is kept.)',
          rancon: {
            libelle: 'Message shown on every screen in the museum',
            entete: 'ECLIPSE // 22:10',
            texte: 'Your six rooms are locked. Doors, tills, ticketing, alarm: all ours. Your visitors\' data too. Pay before dawn, or we publish everything.',
            signature: 'No contact. No negotiation.'
          },
          mission: {
            titre: 'Your mission',
            texte: 'We do not pay: nothing guarantees the keys will come, and every ransom funds the next attack. Each room hides the hole ECLIPSE came through. Close it and the next room unlocks. The clock starts on your first move.'
          },
          plan: { libelle: 'Museum map', salle: 'Room {n}' },
          listeTitre: 'Six rooms to take back',
          statut: { verrouillee: 'Locked', ouverte: 'To retake', resolue: 'Retaken', revelee: 'Solution seen' },
          verrouTexte: 'Retake the previous room to unlock this one.',
          repondre: 'Your answer',
          valider: 'Check',
          indice: 'Hint',
          indiceSuivant: 'Another hint',
          solution: 'Show the solution',
          indiceLibelle: 'Hint {n}',
          solutionLibelle: 'Solution',
          pourquoi: 'Why',
          suivante: 'Next room',
          voirBilan: 'See the results',
          etoilesLib: '{n} stars out of 3',
          vide: 'Type an answer.',
          exact: 'Correct. The hole is closed, the room is yours again.',
          revelee: 'Solution shown. The room is retaken, but it counts in your tally.',
          faux: 'Not quite. Reread the brief, or take a hint.',
          regles: 'Everything happens in this browser: your answers are checked right here, the game is kept for the session (closing the tab erases it) and only your best score stays on this device. Each room offers two hints, then the solution. Scoring: three stars without a hint, one less per hint, none if the solution is shown; 100 points per room, minus 30 per hint and 10 per mistake; speed bonus of up to 300 points.',
          fin: {
            kicker: '6 / 6 · Museum retaken',
            titre: 'The doors open at dawn.',
            texte: 'Strong password, phishing hook unmasked, fake Wi-Fi avoided, fake technician turned away, leak plugged, alarm re-armed: ECLIPSE leaves empty-handed. Nobody paid.',
            parfait: 'No hint, no solution. Nothing to add.',
            bilan: 'Hints used: {n}. Solutions seen: {s}. Mistakes: {e}.',
            score: 'Score',
            temps: 'Time',
            etoiles: 'Stars',
            record: 'Best score',
            nouveauRecord: 'New record on this device.',
            recordDetail: '{score} points in {temps}',
            recap: { libelle: 'Summary by room', salle: 'Room', etoiles: 'Stars', indices: 'Hints', erreurs: 'Mistakes', points: 'Points', solution: 'solution seen' },
            rejouer: 'Play again to beat the record',
            versJeu: 'Face the break-in: the escape game',
            versQuiz: 'Take the quiz'
          },
          e1: {
            num: '01',
            salle: 'Administration',
            cat: 'Password',
            titre: 'The admin account',
            recit: 'ECLIPSE got in through the museum\'s admin account: its password was “Aube2025”. To take back control, you need a new one. Four candidates on screen. Only one would hold against a cracking tool, which first tries words from the context, dates and well-known substitutions.',
            question: 'Which one to keep?',
            options: [
              { texte: 'Aube2026!', non: 'Museum name, year, exclamation mark: exactly what an attacker tries first. Especially after “Aube2025”.' },
              { texte: 'P@ssw0rd!', non: 'Swapping a for @ and o for 0 is known to every tool: this password sits in every leak list.' },
              { texte: 'Calais62100', non: 'A town and its postcode: two public facts, easy to guess from the museum\'s website.' },
              { texte: 'galet-violon-brume-tramway', non: '' }
            ],
            indices: [
              'A cracking tool starts with what it can guess: words from the context (museum, town, year) and passwords that have already leaked.',
              'Length matters more than symbols: four random words beat eight “complicated” characters.'
            ],
            solution: 'galet-violon-brume-tramway',
            explication: 'Four unrelated words: 26 characters that owe nothing to the context, so no targeted dictionary offers them. The other three fall in seconds. On an admin account, add two-factor authentication: even if guessed, the password alone is no longer enough.'
          },
          e2: {
            num: '02',
            salle: 'Mailroom',
            cat: 'Phishing',
            titre: 'The treasury email',
            recit: 'How did ECLIPSE get that password? In the museum\'s inbox, yesterday\'s message: a €500 donation is supposedly blocked, and the details must be confirmed before midnight. The button looks official. Hover it, or tap it: the status bar shows where it really leads.',
            mail: {
              libelle: 'Message received',
              de: 'From',
              a: 'To',
              objet: 'Subject',
              deValeur: 'AUBE Treasury <tresorerie@aube-asso.fr>',
              aValeur: 'contact@aube-asso.fr',
              objetValeur: 'URGENT: €500 donation blocked, action required before midnight',
              date: 'Date',
              dateValeur: 'Yesterday, 22:14',
              corpsDebut: 'Hello, a donor tried to send you €500, but the transfer is on hold. Confirm',
              corpsDonnees: 'your login and bank details',
              corpsUrgence: 'before midnight, or the donation will be cancelled',
              deAide: 'Show the full message headers',
              entetes: {
                titre: 'Full headers',
                repondre: 'Reply-To',
                envoye: 'Sent by',
                spf: 'SPF check',
                spfValeur: 'fail: aube-asso.fr does not authorise this server',
                note: 'The display name and the “From” address can be written freely, like the return address on an envelope. The headers give away the real server.'
              },
              lienSr: '(opens a training simulation, nothing is sent)',
              bouton: 'Confirm on aube-asso.fr',
              signature: 'The treasury team',
              barre: 'This link goes to',
              barreVide: 'Hover or tap the button in the message.'
            },
            signaux: {
              titre: 'Spot the signals',
              aide: 'Tap a signal: it lights up in the message.',
              urgence: { nom: 'Urgency', texte: '“URGENT”, “before midnight”, “or the donation will be cancelled”: a made-up countdown to make you act before you think. A real donation does not vanish at midnight.' },
              expediteur: { nom: 'Sender', texte: 'The display name and the “From” address can be written freely. The full headers give away the real server: hover or tap the sender.' },
              donnees: { nom: 'Data requested', texte: 'Login and bank details by email: no bank and no charity asks for them this way. Nobody needs your password to send you a donation.' },
              lien: { nom: 'Link ≠ label', texte: 'The button says “aube-asso.fr”, the status bar shows another address. Only the real address counts.' }
            },
            question: 'Which domain name does this button really lead to?',
            placeholder: 'example.com',
            presque: 'Close: that is the full address. The domain that matters is read at the end, just before the first “/”.',
            leurre: 'No: that is what the button says, not where it goes. Look at the status bar.',
            indices: [
              'Do not read the button text: read the address in the status bar, under the message.',
              'A domain name is read right to left from the first “/”: the last two parts name the owner.'
            ],
            explication: 'In aube-asso.fr.confirmation-don.co, “aube-asso.fr” is only a prefix: the real owner is confirmation-don.co, which anyone can buy. And the urgency (“before midnight”) is there to stop you checking. Reflex: do not follow the link, type the address you know yourself, and report the message.'
          },
          e3: {
            num: '03',
            salle: 'Entrance hall',
            cat: 'Public Wi-Fi',
            titre: 'The till\'s network',
            recit: 'The till in the hall has lost its connection: it must go back online to block the stolen badges. The front desk phone sees four networks. The sign at the desk, though, is clear.',
            affiche: { titre: 'Museum Wi-Fi', texte: 'Network AUBE-Accueil, protected. Password at the desk, on request.' },
            liste: 'Nearby Wi-Fi networks',
            ouvert: 'Open',
            protege: 'Protected · WPA2',
            signal: 'signal {n} of 4',
            question: 'Which network do you reconnect the till to?',
            options: [
              { non: 'Same name as the real one, but open and with the strongest signal: an “evil twin”, a hotspot set up by the attacker a few metres away. Everything that goes through it, they read.' },
              { non: '“Free”, open, not on the sign: anyone can create this name in ten seconds, on a plain phone.' },
              { non: '' },
              { non: 'An open setup network: a broken device or a trap, never the front desk network.' }
            ],
            indices: [
              'Two networks have exactly the same name. Anyone can copy a network name.',
              'The sign says “protected”: look for the padlock, not the best signal.'
            ],
            solution: 'AUBE-Accueil (protected, WPA2)',
            explication: 'A network name (SSID) is copied in ten seconds. The attacker sets up an open twin, closer and therefore stronger, and devices latch on: they see the traffic, or show a fake login page. Reflex: the network whose password you know, never the open one “with the same name”; on public Wi-Fi, no login without HTTPS, or switch to mobile data.'
          },
          e4: {
            num: '04',
            salle: 'Staff entrance',
            cat: 'Social engineering',
            titre: 'The 10:52 pm technician',
            recit: 'Someone rings at the staff entrance. A man in a polo shirt, badge round his neck, bag on his shoulder. He talks fast.',
            dialogue: '“Evening! Julien, from NordTech, your IT provider. We saw the ransomware on our alerts: I have to plug my key into your server right now, before it hits the backups. No time to wait for a ticket. Here, my card.”',
            carte: { libelle: 'Business card handed over by the visitor', poste: 'Field technician', mention: '24/7 call-out' },
            registre: {
              libelle: 'Security register, pinned to the wall',
              titre: 'Museum security register',
              prestataire: 'IT provider',
              astreinte: 'On-call (contract number)',
              regle: 'No call-out without a ticket opened by management.'
            },
            question: 'Before you open the door, which number do you call to check?',
            placeholder: '00 00 00 00 00',
            leurre: 'That is the number on HIS card: if he is an impostor, his accomplice will answer, and confirm everything.',
            presque: 'The police, if it goes wrong. But first, check with the provider, using a number you did not get from him.',
            indices: [
              'Never check someone using the means they give you themselves.',
              'The register on the wall gives the contract number. That is the one to call.'
            ],
            explication: 'Authority (a badge, a logo), urgency (“before it hits the backups”), a credible pretext (the ransomware is real): the classic social engineering recipe. A business card costs ten euros to print. Reflex: call back through a channel you already know, and never let anyone plug in an unknown USB key. That night, NordTech had sent no one.'
          },
          e5: {
            num: '05',
            salle: 'Archives · ticketing',
            cat: 'Data leak',
            titre: 'The ticketing API',
            recit: 'ECLIPSE threatens to publish the visitors\' data. How did it get out? Here is what the ticketing app receives when a visitor views her own ticket, then the server log at 11:02 pm.',
            requete: 'App request: the visitor\'s ticket, signed in',
            journal: 'Server log, 11:02 pm',
            suite: '… and 4,812 more requests, same address, milliseconds apart.',
            question: 'In this response, which field should never have left the server?',
            placeholder: 'field_name',
            presque: 'Personal data, yes, and the attacker now has it for every visitor. But for the ticket holder, showing it makes sense. One field, though, is no use to anyone in a browser.',
            indices: [
              'Field by field, ask yourself: does the ticket screen need it?',
              'A password never leaves the server, even hashed: the hash can be cracked offline, at leisure.'
            ],
            explication: 'Two flaws. First, the API does not check that ticket 1043 belongs to whoever asks for it: counting is enough (the number one flaw in the OWASP API ranking). Then, it returns the whole record, password hash included, which the attacker can crack offline. Reflex: check the owner on every request, only return the fields the screen needs, and after a leak, notify the data protection authority within 72 hours.'
          },
          e6: {
            num: '06',
            salle: 'Main entrance',
            cat: 'Alarm code',
            titre: 'The keypad by the door',
            recit: 'Last room. ECLIPSE disarmed the alarm and wiped the code; it must be re-armed before opening time. Nobody gave you the code. On the keypad, three keys are more worn than the others. On the front desk fridge, a sticky note.',
            postit: 'Alarm code: the year of our very first Nuit de l\'Info together!',
            clavier: 'Alarm keypad',
            usee: 'worn key',
            effacer: 'Clear',
            placeholder: '····',
            question: 'What is the four-digit code?',
            horsTouches: 'The keypad beeps: this code uses keys that are not worn.',
            bonnesTouches: 'Right keys, wrong code.',
            longueur: 'Exactly four digits are needed.',
            indices: [
              'Three worn keys for a four-digit code: one digit appears twice.',
              'The sticky note means a year written with 0, 2 and 6. It is this edition\'s year.'
            ],
            solution: '2026',
            explication: 'Two flaws in one. A code drawn from a known fact (a year, a birthday) is guessed in a few tries, and keypad wear narrows it further: three digits over four positions, only 36 combinations. Reflex: a random code, changed whenever a volunteer leaves, and a keypad wiped clean.'
          }
        },
        mentions: {
          titreOnglet: 'Legal notice and privacy · AUBE',
          kicker: 'Legal notice · Privacy',
          description: 'Legal notice and privacy policy for the AUBE site, Nuit de l\'Info 2026.',
          titre: 'Who runs this museum, and what it keeps about you.',
          sections: [
            { titre: 'Publisher', texte: 'AUBE, built during the Nuit de l\'Info 2026 (3 to 4 December) by a team of students from the IUT du Littoral Côte d\'Opale (Calais). The team is responsible for publication and is the controller of the processing described below.', contact: 'Team contact (questions, exercising your rights): ' },
            { titre: 'Hosting', texte: 'OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. The server (VPS) is located in Gravelines, France: no data leaves the European Union. The source code is public on GitHub; GitHub receives no data about visitors to the site.' },
            { titre: 'Privacy, in short', texte: 'This site sets no analytics or advertising cookie, loads no third-party resource (fonts, images, scripts: everything is served by our server; the only exception, as a fallback, is a Decathlon product image whose local copy would be missing) and neither sells nor shares any data. It only processes what follows.' },
            { titre: 'Player accounts', texte: 'If you create an account in the Account area: nickname, hashed password (bcrypt, never readable), experience points, level, number of games and correct quiz answers, your last 12 gains and the creation date. Purpose: letting you progress from one visit to the next. Legal basis: providing the service you ask for (GDPR art. 6.1.b). Retention: until you delete the account yourself in the Account area (immediate erasure); at the latest 4 March 2027, when all accounts and their internal backup copies are purged. No e-mail address is asked for.' },
            { titre: 'Scoreboard', texte: 'At the end of the escape game, if you choose to enter a nickname: that nickname, your time (measured by the server) and the date. They are shown publicly on the board. Legal basis: your consent (entering a nickname is optional). Retention: until 4 March 2027; removed earlier on simple request to the contact.' },
            { titre: 'Keeping the service secure', texte: 'Two technical cookies, strictly necessary and therefore exempt from consent: "aube_jeu" (game in progress, clock kept by the server) and "aube_joueur" (Account sign-in), HttpOnly, limited to the api/ folder, 24 hours. Brute-force protection: a SHA-256 fingerprint of the IP address and nickname, kept for 60 seconds. Web server logs (IP address, page requested, date, browser): 14 days, for security only (legitimate interest, art. 6.1.f); they are NOT used for audience measurement.' },
            { titre: 'Audience measurement', texte: 'A home-made counter on our server, subject to YOUR choice: until you click "Accept" in the banner, no measurement request is sent. If you accept, each page view adds 1 to that page\'s total for the day. Nothing else is recorded: no IP, no cookie, no identifier, no browser, no referrer. So no visitor can be recognised. These totals are public (Statistics page) and kept for 13 months. Your choice is remembered for 6 months in your browser, then asked again; change it at any time with the "Audience measurement: your choice" link at the bottom of every page.', stats: 'See the statistics' },
            { titre: 'Share buttons', texte: 'The LinkedIn, Facebook and Bluesky buttons are plain links: no network script or widget is loaded on our pages, so no tracker. The chosen network is only contacted if you click; its own policy then applies, in a new tab.' },
            { titre: 'In your browser', texte: 'The site keeps a few settings in YOUR browser\'s local storage, never sent to the server: language (aube.langue), audience choice (aube.audience), escape game progress (aube_jeu_v2), nickname shown in the bar (aube.joueur), crossing mode (aube.traversee), plain reading (aube.lecture-epuree), animation fallback (aube-fond-repli), Cyber Escape best score (aube.cyber.record), a curiosity only some will find (aube.faille), and a copy of the site for offline use (service worker). Clearing the site\'s data in your browser erases everything.' },
            { titre: 'Recipients', texte: 'None. Data is only read by the team. Sole provider: the host OVH (processor, France). No external analytics service, no transfer outside the European Union.' },
            { titre: 'Your rights', texte: 'Access, rectification, erasure, restriction, objection and portability (GDPR art. 15 to 21), and withdrawal of consent at any time. Your account can be deleted directly from the Account area; for anything else, write to the contact above: answer within one month. You can also complain to the CNIL (cnil.fr).' },
            { titre: 'Credits', texte: 'Product data: Decathlon Digital, "Chameleon product description" challenge. Event: La Nuit de l\'Info (nuitdelinfo.com). Typefaces: Fraunces and Space Grotesk (SIL Open Font License), served locally.' },
            { titre: 'Transparency', texte: 'The technical groundwork was prepared before the night with the help of AI assistants. The brief, content and choices made during the night are the team\'s own.' }
          ]
        },
        stats: {
          titreOnglet: 'Museum attendance · AUBE',
          kicker: 'Museum attendance · Public read access',
          titre: 'What we count, all that we count.',
          chapo: 'The visitors\' register, room by room: page views, counted only for visitors who accepted. No IP, no cookie, no identifier: one total per page and per day, nothing more.',
          total: 'Total page views',
          aujourdhui: 'Today',
          depuis: 'Since',
          parPage: 'By page',
          parJour: 'By day',
          colPage: 'Page',
          colVues: 'Views',
          colJour: 'Day',
          maj: 'Updated at',
          rafraichir: 'Refresh',
          json: 'Raw data (JSON)',
          chargement: 'Loading…',
          erreur: 'Statistics unavailable right now (offline?).',
          vide: 'No views counted yet.',
          choix: {
            oui: 'You accepted: your visits count, this one included.',
            non: 'You declined: your visits are not counted.',
            aucun: 'You have not chosen yet: nothing is counted.'
          },
          gerer: 'Change my choice',
          noms: { accueil: 'The hall', jeu: 'Puzzle Room', quiz: 'The Workshop', boutique: 'Museum Shop', equipe: 'The curators', asso: 'Friends of the Museum', mentions: 'Legal notice', jury: 'For the judges', traversee: 'Crossing mode', connexion: 'Sign in', espace: 'Account', cyber: 'The Strongroom', stats: 'Statistics' }
        }
      },
      traversee: {
        evenements: [
          { titre: 'Choppy waters under the Channel', texte: 'The screen shakes for a moment. Nothing is lost.' },
          { titre: 'Into the tunnel', texte: 'The interface goes dark until arrival.' },
          { titre: 'British border control', texte: 'The interface switches to English.' },
          { titre: 'Back on the French side', texte: 'Back to your chosen language.' },
          { titre: 'Family break', texte: 'A five-minute quiz in three categories that works without a network.', lien: 'Start the quiz' }
        ],
        bandeau: {
          etiquette: 'Crossing status',
          titre: 'Crossing',
          coupe: 'Network cut, simulated',
          depart: 'Departure. The network is cut, the site carries on from the local copy.',
          arrivee: 'Arrival. The network is back.',
          quitter: 'Leave',
          horsLigne: 'Offline',
          horsLigneTexte: 'The site carries on from the local copy.',
          retour: 'Network is back.'
        }
      }
    }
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
