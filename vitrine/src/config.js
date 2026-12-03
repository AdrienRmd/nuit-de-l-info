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
    titre: 'AUBE · Nuit de l\'Info 2026',
    description: 'AUBE : l\'équipe de l\'IUT du Littoral Côte d\'Opale à la Nuit de l\'Info 2026 (16h39 → 08h01).',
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
        equipe: '',   // nom d'équipe → ajouté au surtitre (≤ 24 car.)
        sujet: ''     // mot-clé du sujet → après l'horaire, en accent (≤ 26 car.)
      }
    }
  },

  /* ---------- Section 1 : galerie courbée ----------
     Rôle après 16h39 : visuels / faits du partenaire (1 carte = 1 fait). */
  galerie: {
    kicker: 'NUIT DE L\'INFO 2026 · CALAIS',
    titre: 'On ne connaît pas encore le sujet',
    accroche: 'Mais on sait déjà qu\'on le rendra à 08h01.',
    // action = URL relative à la racine du site (/ndi2026/) ou ancre '#hero-n'
    boutons: [
      { libelle: 'Tester le quiz', action: './quiz.html' },
      { libelle: 'Jouer à l\'escape game', action: './jeu.html' }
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
      hautDroite: 'Départ national (coucher du soleil) : 16h39',
      basGauche: '2 / 5',
      basDroite: 'Lever : 08h01'
    },
    // bouton pause (WCAG 2.2.2) : aria-label selon l'état
    libelles: { pause: 'Mettre le bandeau en pause', lecture: 'Relancer le bandeau' }
  },

  /* ---------- Section 3 : éditorial ----------
     Rôle après 16h39 : le problème + LE chiffre clé (compteur). */
  editorial: {
    surtitre: 'IUT DU LITTORAL CÔTE D\'OPALE · L\'ÉQUIPE',   // 16h39 : remplacer « L'ÉQUIPE » par le vrai nom
    titreLignes: ['UNE NUIT,', 'UNE ASSO,', 'UNE APPLI'],
    texte: 'À 16h39, une association nous confie un vrai problème. On a 15 h 22 pour lui rendre un outil qui marche.',
    bouton: 'Faire le quiz',
    lienBouton: './quiz.html',         // URL ou ancre ; vide → <button> sans action
    chiffre: { valeur: 922, suffixe: ' min', libelle: 'entre le sujet (16h39) et le figeage (08h01)' },
    nbFormes: 1,         // 1 forme pleine (V6) ; 2-3 = compositions
    photo: ''            // ex. 'content/equipe.jpg' → remplit la forme (masque organique conservé)
  },

  /* ---------- Section 4 : paysage 3D brumeux ----------
     Rôle après 16h39 : le terrain (où ça se passe, données). */
  paysage: {
    texte: 'En 2025, 6 177 étudiants ont fait pareil, dans 79 hubs.',
    etiquette: 'HUB · CALAIS',
    repere: { coordonnees: '50.95° N · 1.86° E', alt: 'NATIONAL · 16H39 → 08H01' },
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
      // mêmes libellés et même ordre que la nav du haut (site.nav)
      { libelle: 'Escape game', action: './jeu.html' },
      { libelle: 'Quiz', action: './quiz.html' },
      { libelle: 'Caméléon', action: './boutique.html' },
      { libelle: 'L\'équipe', action: './a-propos.html' }
    ]
  },

  /* ============================================================
     SITE — chrome commun à toutes les pages (barre du haut, pied).
     Rendu AU BUILD par le plugin de vite.config.js (premier écran
     sans JS), surchargeable au runtime par content/vitrine.json.
     ============================================================ */
  site: {
    marque: 'AUBE',
    accueil: './index.html',
    navLabel: 'Pages du site',
    // cle = identifiant de page (aria-current) ; mêmes libellés que nuit.navigation
    nav: [
      { cle: 'jeu', libelle: 'Escape game', href: './jeu.html' },
      { cle: 'quiz', libelle: 'Quiz', href: './quiz.html' },
      { cle: 'boutique', libelle: 'Caméléon', href: './boutique.html' },
      { cle: 'equipe', libelle: 'L\'équipe', href: './a-propos.html' },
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
    }
  },

  /* ============================================================
     PAGES — tous les textes des pages modules. Les données métier
     (énigmes, questions, produits, équipe) restent dans data/*.json
     (éditables depuis l'admin) ; ici, seulement le texte de page.
     ============================================================ */
  pages: {
    jeu: {
      titreOnglet: 'Escape game · AUBE',
      kicker: 'Défi Cyber Escape · Aman Technologies',
      titre: 'Opération Aube Rouge',
      chapo: '23h41. Le serveur de l\'asso ne répond plus. Six verrous. Vous avez la nuit.',
      etat: { verrous: 'Verrous', chrono: 'Chrono', indices: 'Indices' },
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
      titreOnglet: 'Quiz · AUBE',
      kicker: 'Le quiz',
      titre: 'Deux minutes, et chaque réponse expliquée.',
      chapo: 'Même les bonnes. Surtout les bonnes, en fait : c\'est là qu\'on apprend pourquoi.',
      suivant: 'Suivant',
      resultat: 'Voir le résultat',
      rejouer: 'Rejouer',
      versJeu: 'Poursuivre avec l\'escape game',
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
      titreOnglet: 'Caméléon · AUBE',
      kicker: 'Défi Decathlon Digital',
      titre: 'La page produit caméléon',
      chapo: 'Des chaussettes et un vélo gravel ne se vendent pas avec la même page. Changez de produit : la page change avec.',
      choixLabel: 'Choix du produit',
      produits: { chaussettes: 'Chaussettes RS 100', velo: 'Vélo gravel Van Rysel' },
      peaux: { chaleureuse: 'chaleureuse', technique: 'technique' },
      simple: { avis: 'avis de sportifs contents', pour: 'Pensées pour', couleur: 'Ta couleur', cta: 'Voir chez Decathlon', aime: 'Ce qu\'on aime tout de suite', matiere: 'La matière, simplement', durent: 'Pour qu\'elles durent' },
      tech: { avis: 'retours terrain', fiche: 'Fiche technique', couleur: 'Coloris', cta: 'Fiche constructeur', conception: 'Conception détaillée', labo: 'Labo et terrain', entretien: 'Entretien et garantie', donnees: 'Données constructeur' },
      signaux: { peau: 'Peau choisie', score: 'Score de complexité', seuil: 'seuil', benefices: 'Bénéfices structurés', fonctionnalites: 'Sections fonctionnalités', niveau: 'Niveau de pratique', poids: 'Poids', variantes: 'Variantes', sports: 'Sports listés' },
      vue3d: { label: 'Modèle 3D interactif', aide: 'Glisser pour faire tourner', photo: 'Photo', modele: '3D' },
      /* Caméléon N3 : lecture épurée (anti-surcharge cognitive), choix gardé localement */
      lecture: { libelle: 'Lecture épurée', aide: 'Sans 3D ni animation, texte plus grand et plus contrasté.' },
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
        ]
      },
      signauxKicker: 'Sous le capot',
      signauxTitre: 'Comment la page choisit sa peau',
      signauxTexte: 'Le moteur lit les données Decathlon du produit (bénéfices, fonctionnalités, niveau de pratique, poids, longueur du texte) et en tire un score de complexité. Au-dessus de 12 sur 20, la page passe en fiche technique.',
      source: 'Données : le JSON fourni par Decathlon pour le défi.',
      sourceHref: 'https://github.com/Weamix/nuit_info_2026_decathlon_smart_description'
    },
    equipe: {
      titreOnglet: 'L\'équipe · AUBE',
      kicker: 'L\'équipe',
      titre: 'L\'équipe',                // remplacé par data/equipe.json → nom
      chapo: 'Des étudiants de l\'IUT du Littoral Côte d\'Opale, à Calais. Le nom, on le choisit en début de nuit.',
      journalKicker: 'Journal de nuit',
      journalTitre: 'Ce qu\'on a vraiment fait, heure par heure.',
      ndiKicker: 'La Nuit de l\'Info',
      faits: [
        { chiffre: '16h39', unite: '→ 08h01', texte: 'Du coucher au lever du soleil à Mulhouse, les 3 et 4 décembre. Vingtième édition depuis 2007.' },
        { chiffre: '6 177', unite: 'étudiants', texte: '903 équipes et 79 sites en 2025, tous sur le même sujet, révélé au coucher du soleil.' },
        { chiffre: '2e', unite: 'en 2025', texte: 'L\'équipe « Les guignols de l\'info » de l\'IUT a fini deuxième sur le défi « Nettoyez le web ». On vise plus haut.' }
      ]
    },
    jury: {
      titreOnglet: 'Espace jury · AUBE',
      kicker: 'Espace jury',
      titre: 'Chaque défi se vérifie en 30 secondes.',
      chapo: 'Pas besoin de nous croire sur parole : une commande, un lien ou un bouton par défi, et le résultat attendu.',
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
        texte: 'Touchez « Mode traversée » : le réseau est coupé 90 secondes et cinq événements du tunnel s\'enchaînent, le site reste lisible. Second test : coupez le réseau sur l\'escape game et validez une réponse, elle est gardée puis envoyée au retour du réseau.',
        bouton: 'Mode traversée',
        lien: 'Tester sur l\'escape game'
      }
    },
    /* Espace joueur (connexion.html + espace.html). L'XP est calculée par
       le serveur (site/api/joueur.php, site/lib/joueur.php) : ici, seulement
       les textes. Noms et seuils des niveaux : servis par l'API. */
    connexion: {
      titreOnglet: 'Connexion · AUBE',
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
      kicker: 'Espace joueur',
      titre: 'Bonjour.',
      bonjour: 'Bonjour, {pseudo}.',
      chapo: 'Votre progression, vérifiée par le serveur : le navigateur envoie vos réponses, jamais vos points.',
      chargement: 'Chargement de votre espace…',
      redirection: 'Vous n\'êtes pas connecté. Direction la page de connexion…',
      versConnexion: 'Se connecter',
      horsLigne: 'Hors ligne : votre espace s\'affichera au retour du réseau.',
      erreur: 'Votre espace est momentanément indisponible. Réessayez dans un instant.',
      profil: { rang: 'Rang', classement: 'Classement', depuis: 'Membre depuis', sur: 'sur' },
      xp: { kicker: 'Progression', niveau: 'Niveau', encore: 'Encore {n} XP avant {nom}.', max: 'Niveau maximal : le soleil est levé.', barre: 'Progression vers le niveau suivant' },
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
      titreOnglet: 'Mode traversée · AUBE',
      kicker: 'Défi Getlink · Traversée sous la Manche',
      titre: 'Le réseau tombe. Le site continue.',
      chapo: 'Lancez la traversée : le réseau est coupé pour de faux pendant 90 secondes, et cinq événements du tunnel arrivent l\'un après l\'autre. Naviguez pendant ce temps, tout reste lisible.',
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
    mentions: {
      titreOnglet: 'Mentions légales et confidentialité · AUBE',
      kicker: 'Mentions légales · Confidentialité',
      titre: 'Qui fait ce site, et ce qu\'il garde de vous.',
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
        { id: 'navigateur', titre: 'Dans votre navigateur', texte: 'Le site garde quelques réglages dans le stockage local de VOTRE navigateur, jamais envoyés au serveur : langue (aube.langue), choix de mesure d\'audience (aube.audience), progression de l\'escape game (aube_jeu_v2), pseudo affiché dans la barre (aube.joueur), mode traversée (aube.traversee), lecture épurée (aube.lecture-epuree), repli d\'animation (aube-fond-repli), et une copie du site pour le hors-ligne (service worker). Vider les données du site dans votre navigateur efface tout.' },
        { id: 'destinataires', titre: 'Destinataires', texte: 'Aucun. Les données ne sont lues que par l\'équipe. Seul prestataire : l\'hébergeur OVH (sous-traitant, France). Aucun service de statistiques externe, aucun transfert hors de l\'Union européenne.' },
        { id: 'droits', titre: 'Vos droits', texte: 'Accès, rectification, effacement, limitation, opposition et portabilité (RGPD, art. 15 à 21), et retrait du consentement à tout moment. Le compte se supprime directement depuis l\'Espace ; pour le reste, écrivez au contact ci-dessus : réponse sous un mois. Vous pouvez aussi saisir la CNIL (cnil.fr).' },
        { id: 'credits', titre: 'Crédits', texte: 'Données produits : Decathlon Digital, défi « La Description Produit Caméléon ». Événement : La Nuit de l\'Info (nuitdelinfo.com). Typographie : Fraunces et Space Grotesk (SIL Open Font License), servies localement.' },
        { id: 'transparence', titre: 'Transparence', texte: 'Le socle technique a été préparé avant la nuit avec l\'aide d\'assistants IA. Le sujet, les contenus et les choix de la nuit sont ceux de l\'équipe.' }
      ]
    },
    stats: {
      titreOnglet: 'Statistiques · AUBE',
      kicker: 'Mesure d\'audience · lecture publique',
      titre: 'Ce que nous comptons, tout ce que nous comptons.',
      chapo: 'Des pages vues, comptées seulement chez les visiteurs qui ont accepté. Pas d\'IP, pas de cookie, pas d\'identifiant : un total par page et par jour, rien de plus.',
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
      noms: { accueil: 'Accueil', jeu: 'Escape game', quiz: 'Quiz', boutique: 'Caméléon', equipe: 'L\'équipe', mentions: 'Mentions légales', jury: 'Espace jury', traversee: 'Mode traversée', connexion: 'Connexion', espace: 'Espace joueur', stats: 'Statistiques' }
    }
  },

  /* ============================================================
     TRAVERSÉE — moteur du mode « Traversée sous la Manche » (Getlink),
     src/lib/traversee.js. Le temps fait foi : l'état se déduit des
     secondes écoulées depuis le départ, donc il suit la navigation.
     a = seconde d'arrivée de l'événement ; duree = fin de la coupure.
     ============================================================ */
  traversee: {
    duree: 90,
    evenements: [
      { cle: 'remous', a: 5, titre: 'Remous sous la Manche', texte: 'L\'écran tremble un instant. Rien n\'est perdu.' },
      { cle: 'tunnel', a: 18, titre: 'Passage dans le tunnel', texte: 'L\'interface passe en sombre jusqu\'à l\'arrivée.' },
      { cle: 'anglais', a: 34, titre: 'Contrôle britannique', texte: 'L\'interface passe en anglais.' },
      { cle: 'francais', a: 50, titre: 'Retour côté français', texte: 'Retour à la langue choisie.' },
      { cle: 'famille', a: 62, titre: 'Pause en famille', texte: 'Un quiz de deux minutes, jouable sans réseau.', lien: 'Lancer le quiz', href: './quiz.html' }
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

  /* Anglais (événement « Contrôle britannique ») : mêmes chemins que
     ci-dessus ; une clé absente reste en français. */
  i18n: {
    en: {
      site: {
        nav: [{ libelle: 'Escape game' }, { libelle: 'Quiz' }, { libelle: 'Chameleon' }, { libelle: 'The team' }, { libelle: 'Account' }],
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
      // accueil (sections construites en JS : data-t posés par src/sections/*)
      galerie: {
        kicker: 'NUIT DE L\'INFO 2026 · CALAIS',
        titre: 'We don\'t know the brief yet',
        accroche: 'But we already know we\'ll hand it in at 8:01 am.',
        boutons: [{ libelle: 'Try the quiz' }, { libelle: 'Play the escape game' }]
      },
      editorial: {
        surtitre: 'IUT DU LITTORAL CÔTE D\'OPALE · THE TEAM',
        titreLignes: ['ONE NIGHT,', 'ONE CHARITY,', 'ONE APP'],
        texte: 'At 4:39 pm, a charity hands us a real problem. We have 15 h 22 to give it back a tool that works.',
        bouton: 'Take the quiz',
        chiffre: { libelle: 'between the brief (4:39 pm) and code freeze (8:01 am)' }
      },
      paysage: { texte: 'In 2025, 6,177 students did the same, in 79 hubs.' },
      nuit: {
        texteGauche: 'HANDED IN AT 8:01 AM. SLEEP CAN WAIT.',
        navigation: [{ libelle: 'Escape game' }, { libelle: 'Quiz' }, { libelle: 'Chameleon' }, { libelle: 'The team' }]
      },
      pages: {
        traversee: {
          titreOnglet: 'Crossing mode · AUBE',
          kicker: 'Getlink challenge · Under the Channel',
          titre: 'The network drops. The site carries on.',
          chapo: 'Start the crossing: the network is cut, on purpose, for 90 seconds, and five tunnel events arrive one after another. Keep browsing meanwhile, everything stays readable.',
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
          titreOnglet: 'Escape game · AUBE',
          regles: 'Answers ignore case and accents. Each hint adds 2 minutes to the clock. Progress stays in this browser; the answers themselves never leave the server.',
          vide: 'Pick a lock. They open in any order you like.',
          kicker: 'Cyber Escape challenge · Aman Technologies', titre: 'Operation Red Dawn', chapo: '11:41 pm. The charity\'s server is down. Six locks. You have the night.',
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
          titreOnglet: 'Quiz · AUBE',
          kicker: 'The quiz', titre: 'Two minutes, every answer explained.', chapo: 'Even the right ones. Especially the right ones: that is where you learn why.',
          suivant: 'Next', resultat: 'See the result', rejouer: 'Play again', exact: 'Correct', non: 'No', versJeu: 'Carry on with the escape game',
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
        boutique: { titreOnglet: 'Chameleon · AUBE', signauxKicker: 'Under the hood', signauxTitre: 'How the page picks its skin',
          signauxTexte: 'The engine reads the product\'s Decathlon data (benefits, features, skill level, weight, text length) and derives a complexity score. Above 12 out of 20, the page turns into a spec sheet.',
          kicker: 'Decathlon Digital challenge', titre: 'The chameleon product page', chapo: 'Socks and a gravel bike do not sell with the same page. Switch products: the page switches too.',
          vue3d: { label: 'Interactive 3D model', aide: 'Drag to rotate', photo: 'Photo', modele: '3D' },
          lecture: { libelle: 'Focused reading', aide: 'No 3D, no animation, larger text with more contrast.' },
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
            ]
          } },
        equipe: { titreOnglet: 'The team · AUBE', titre: 'The team', journalKicker: 'Night log', journalTitre: 'What we actually did, hour by hour.', ndiKicker: 'The Nuit de l\'Info',
          kicker: 'The team', chapo: 'Students from IUT du Littoral Côte d\'Opale, in Calais. We pick the name at the start of the night.' },
        connexion: {
          titreOnglet: 'Sign in · AUBE', kicker: 'Player account', titre: 'Your night, counted in points.',
          chapo: 'An account keeps your progress: every escape game you finish and every right quiz answer moves you up, from nightfall to sunrise.',
          donnees: 'What we keep: your name, your password in hashed form (unreadable, even to us), your email if you give it, and your points. Nothing else, and you can delete it all from your account.',
          gainsKicker: 'How you score',
          gains: [{ texte: 'per escape game finished' }, { texte: 'if your time makes the top 10' }, { texte: 'per right quiz answer, once per question' }]
        },
        espace: { titreOnglet: 'Your account · AUBE', kicker: 'Player account', chapo: 'Your progress, checked by the server: the browser sends your answers, never your points.' },
        jury: { titreOnglet: 'For the judges · AUBE', kicker: 'For the judges', titre: 'Every challenge checks out in 30 seconds.', chapo: 'No need to take our word for it: one command, link or button per challenge, and the expected result.',
          getlink: {
            kicker: 'Offline crossing · Getlink',
            titre: 'The network drops. The site carries on.',
            texte: 'Tap “Crossing mode”: the network is cut for 90 seconds and five tunnel events follow one another, the site stays readable. Second test: cut the network on the escape game and submit an answer, it is kept and sent once the network is back.',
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
        mentions: {
          titreOnglet: 'Legal notice and privacy · AUBE',
          kicker: 'Legal notice · Privacy',
          titre: 'Who makes this site, and what it keeps about you.',
          sections: [
            { titre: 'Publisher', texte: 'AUBE, built during the Nuit de l\'Info 2026 (3 to 4 December) by a team of students from the IUT du Littoral Côte d\'Opale (Calais). The team is responsible for publication and is the controller of the processing described below.', contact: 'Team contact (questions, exercising your rights): ' },
            { titre: 'Hosting', texte: 'OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. The server (VPS) is located in Gravelines, France: no data leaves the European Union. The source code is public on GitHub; GitHub receives no data about visitors to the site.' },
            { titre: 'Privacy, in short', texte: 'This site sets no analytics or advertising cookie, loads no third-party resource (fonts, images, scripts: everything is served by our server; the only exception, as a fallback, is a Decathlon product image whose local copy would be missing) and neither sells nor shares any data. It only processes what follows.' },
            { titre: 'Player accounts', texte: 'If you create an account in the Account area: nickname, hashed password (bcrypt, never readable), experience points, level, number of games and correct quiz answers, your last 12 gains and the creation date. Purpose: letting you progress from one visit to the next. Legal basis: providing the service you ask for (GDPR art. 6.1.b). Retention: until you delete the account yourself in the Account area (immediate erasure); at the latest 4 March 2027, when all accounts and their internal backup copies are purged. No e-mail address is asked for.' },
            { titre: 'Scoreboard', texte: 'At the end of the escape game, if you choose to enter a nickname: that nickname, your time (measured by the server) and the date. They are shown publicly on the board. Legal basis: your consent (entering a nickname is optional). Retention: until 4 March 2027; removed earlier on simple request to the contact.' },
            { titre: 'Keeping the service secure', texte: 'Two technical cookies, strictly necessary and therefore exempt from consent: "aube_jeu" (game in progress, clock kept by the server) and "aube_joueur" (Account sign-in), HttpOnly, limited to the api/ folder, 24 hours. Brute-force protection: a SHA-256 fingerprint of the IP address and nickname, kept for 60 seconds. Web server logs (IP address, page requested, date, browser): 14 days, for security only (legitimate interest, art. 6.1.f); they are NOT used for audience measurement.' },
            { titre: 'Audience measurement', texte: 'A home-made counter on our server, subject to YOUR choice: until you click "Accept" in the banner, no measurement request is sent. If you accept, each page view adds 1 to that page\'s total for the day. Nothing else is recorded: no IP, no cookie, no identifier, no browser, no referrer. So no visitor can be recognised. These totals are public (Statistics page) and kept for 13 months. Your choice is remembered for 6 months in your browser, then asked again; change it at any time with the "Audience measurement: your choice" link at the bottom of every page.', stats: 'See the statistics' },
            { titre: 'Share buttons', texte: 'The LinkedIn, Facebook and Bluesky buttons are plain links: no network script or widget is loaded on our pages, so no tracker. The chosen network is only contacted if you click; its own policy then applies, in a new tab.' },
            { titre: 'In your browser', texte: 'The site keeps a few settings in YOUR browser\'s local storage, never sent to the server: language (aube.langue), audience choice (aube.audience), escape game progress (aube_jeu_v2), nickname shown in the bar (aube.joueur), crossing mode (aube.traversee), plain reading (aube.lecture-epuree), animation fallback (aube-fond-repli), and a copy of the site for offline use (service worker). Clearing the site\'s data in your browser erases everything.' },
            { titre: 'Recipients', texte: 'None. Data is only read by the team. Sole provider: the host OVH (processor, France). No external analytics service, no transfer outside the European Union.' },
            { titre: 'Your rights', texte: 'Access, rectification, erasure, restriction, objection and portability (GDPR art. 15 to 21), and withdrawal of consent at any time. Your account can be deleted directly from the Account area; for anything else, write to the contact above: answer within one month. You can also complain to the CNIL (cnil.fr).' },
            { titre: 'Credits', texte: 'Product data: Decathlon Digital, "Chameleon product description" challenge. Event: La Nuit de l\'Info (nuitdelinfo.com). Typefaces: Fraunces and Space Grotesk (SIL Open Font License), served locally.' },
            { titre: 'Transparency', texte: 'The technical groundwork was prepared before the night with the help of AI assistants. The brief, content and choices made during the night are the team\'s own.' }
          ]
        },
        stats: {
          titreOnglet: 'Statistics · AUBE',
          kicker: 'Audience measurement · public read access',
          titre: 'What we count, all that we count.',
          chapo: 'Page views, counted only for visitors who accepted. No IP, no cookie, no identifier: one total per page and per day, nothing more.',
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
          noms: { accueil: 'Home', jeu: 'Escape game', quiz: 'Quiz', boutique: 'Chameleon', equipe: 'The team', mentions: 'Legal notice', jury: 'For the judges', traversee: 'Crossing mode', connexion: 'Sign in', espace: 'Account', stats: 'Statistics' }
        }
      },
      traversee: {
        evenements: [
          { titre: 'Choppy waters under the Channel', texte: 'The screen shakes for a moment. Nothing is lost.' },
          { titre: 'Into the tunnel', texte: 'The interface goes dark until arrival.' },
          { titre: 'British border control', texte: 'The interface switches to English.' },
          { titre: 'Back on the French side', texte: 'Back to your chosen language.' },
          { titre: 'Family break', texte: 'A two-minute quiz that works without a network.', lien: 'Start the quiz' }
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
