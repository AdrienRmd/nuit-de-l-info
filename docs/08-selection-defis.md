# Sélection des défis 2026 — analyse et recommandation

> Analyse du 02/12/2026 au soir (J-1) sur les 33 défis. Choix final ≤ 5 défis à faire PENDANT la nuit (inscription ouverte au lancement). Base : descriptions officielles (`recherche-html/defis-data.json`), éléments attendus révélés seulement à 16h39.

## ⭐ Notre avantage : deux défis portés par NOTRE hub (IUT du Littoral Côte d'Opale)
1. **🏋️ La Description Produit Caméléon (Smart description)** — Decathlon Digital — données fournies (JSON vélo Van Rysel + chaussettes RS 100 sur GitHub)
2. **Défi Getlink Eurotunnel : Mission sous la Manche** — Getlink — résilience/UX pendant une traversée de 35 min à connexion instable → offline-first

Un défi apporté par son propre hub = jury local, visibilité auprès de l'IUT, cohérence avec l'organisation du site. On les prend.

## Sélection recommandée (5 défis)
| # | Défi | Partenaire | Pourquoi | État de préparation |
|---|---|---|---|---|
| 1 | 🏋️ Description Produit Caméléon | Decathlon Digital (hub LCO) | Choix utilisateur, données fournies, autonome, jury local | **Moteur caméléon pré-construit ce soir** (produit.html) |
| 2 | Getlink Eurotunnel : Mission sous la Manche | Getlink (hub LCO) | 2e défi de notre hub ; offline-first (PWA/service worker) à brancher sur l'appli | Archi statique légère déjà adaptée ; SW à ajouter |
| 3 | Cyber Escape Challenge | Aman Technologies | **Déjà construit** (jeu.html, 6 énigmes jouables) | ✅ Jouable dès maintenant |
| 4 | curl-moi ça | Othila Academy | Terminal : détecter curl et servir une version CLI (ASCII, docs) — rapide, spectaculaire | À faire (détection User-Agent côté serveur, 1 page) |
| 5 | Pitch | SI4P | Vidéo 180 s sur le sujet — toujours gagnable, valorise toute la nuit | À filmer pendant la nuit |

**Réserves de qualité** (remplacements selon le sujet révélé) : Conforme by design (RGPD — notre site est déjà sans traceur externe, atout), Développez façon TPS (discipline/qualité), Making-of automatisé (CAPCOD), Litha Coffee Loading (écran de chargement créatif), IA qu'à demander (serveur MCP).

## Panorama des 33 défis (triés par compatibilité)

### 🟢 Forte compatibilité avec notre préparation

| Défi | Partenaire | Analyse |
|---|---|---|
| **🏋️ La Description Produit Caméléon (Smart description)** | Decathlon Digital | hub IUT LCO — données JSON fournies, sous-page produit qui se métamorphose selon l'article (chaussettes vs vélo gravel). ANCRE. |
| **Cyber Escape Challenge** | Aman Technologies | Escape game à énigmes cybersécu intégré à l'appli — DÉJÀ CONSTRUIT. |
| **Défi Getlink Eurotunnel : Mission sous la Manche** | Getlink | hub IUT LCO — app résiliente à connexion instable pendant 35 min (offline, reprise de session, feedback patient). |
| **curl-moi ça** | Othila Academy | Le jury n'ouvre pas de navigateur : curl voit un terminal, le navigateur voit le site. Détection UA + version ASCII. |
| **Pitch** | SI4P | 180 s pour présenter le sujet national de façon originale. Vidéo pendant la nuit. |
| **Conforme by design** | IUT de Bayonne | RGPD/traceurs/mentions — privacy by design, 2 fonctionnalités obligatoires (partage social + mesure d'audience). Notre site sans traceur externe = base idéale. |
| **Développez façon TPS** | Toyota France | Usine logicielle : Quality Gate, tests, couverture, régularité des commits (Kaizen). Compatible avec notre discipline git/CI. |
| **Litha Coffee Loading** | Litha Espresso Chartres | Transformer un temps de chargement en expérience (écrans d'attente créatifs). Léger, orthogonal. |
| **Making-of automatisé** | CAPCOD | Suivre l'avancée de la nuit en continu, contenus générés automatiquement (git/CI → timeline). Automatisable avec notre stack. |

### 🟡 Possible mais effort/risque moyen

| Défi | Partenaire | Analyse |
|---|---|---|
| **All in sur l'expérience utilisateur** | CGI | Fonctionnalité originale inspirée du casino (roulette, jetons, probabilités) intégrée au projet. Fun mais gameplay à écrire. |
| **Le pingouin prend la page !** | Kernel Panic Systems | Mini-jeu DANS la page HTML du défi principal en exploitant les éléments du DOM. Créatif, temps moyen. |
| **Info ou intox ?** | A2TS Sousse | Module d'estimation de fiabilité d'un texte collé (indices, score, incertitudes). Faisable avec heuristiques+LLM local. |
| **Un café, deux sucres, trois erreurs dans les logs.** | Lycée la Futaie | Exploitation : raconter/l'exploitation de logs d'incident (histoire + outil d'analyse). Sympa, moyen. |
| **Data Detective** | BGH Experts | Contrôle de cohérence et traçabilité d'un chiffre/classement affiché par l'appli. Bon si le sujet manipule des données. |
| **Faire revenir une mascotte d'antan** | CESI Arras | Compagnon d'interface façon Clippy pour guider l'utilisateur. Amusant, temps moyen. |
| **Frugal AI Challenge 2026** | FST Nouakchott | Assistant IA léger, offline-first, ressources limitées — colle au LLM local Qwen, mais intégration non triviale en une nuit. |
| **IA qu'à demander 🙋** | Cyberg | Serveur MCP sur notre site pour qu'une IA l'utilise comme un visiteur. Forte tendance, protocole à monter. |
| **Débranchez le serveur!** | AXOPEN | P2P, zéro serveur (WebRTC/peer-to-peer). Recompose l'archi — risqué sur notre socle Apache. |
| **Copilote Responsable** | École Polytechnique de Sousse | Assistant IA ciblé, utile, transparent sur ses limites. Besoin d'un cas d'usage fort du sujet. |
| **To IA or not to BE** | Deliwrapp | Une IA vous soupçonne d'être une IA — la convaincre. Chatbot scénarisé. |
| **DocAgent** | Quicky Prime | Système multi-agents d'édition documentaire (RAG). Lourd pour une nuit. |

### 🔴 À éviter pour nous

| Défi | Partenaire | Analyse |
|---|---|---|
| **Casse-site** | Capgemini | Casse-briques original — présentation 5 min devant examinateurs. Jeu complet à coder + présentation live. |
| **Dédale emagresal of ze night** | Lasergame-Evolution | Labyrinthe 2D avec portes à effets, multijoueur optionnel. Grosse mécanique de jeu. |
| **Programmez en langage D, c'est la vie !** | SMAO#LAB | Développement en langage D — pile hors de notre stack (et du web). |
| **Re-bienvenue au PHP** | UFA Schuman Dugny | PHP pur, sans JS/framework — inverserait notre socle statique+JS. |
| **GreenSkill** | Salvia | Skill IA de détection de code éco-cédant — hors périmètre d'une nuit (l'outil, pas l'appli). |
| **EROOM (loi de Moore inversée)** | Numérique Essentiel | Éco-conception par optimisation continue d'un logiciel — métrique à documenter longuement. |
| **Prends tes ailes !** | Red Bull | Optimisation mémoire (conteneurs/ressources) — orienté bas niveau, hors appli web classique. |
| **Ctrl+Alt+Lab** | myDiL Lille | Objet connecté imaginaire + jumeau numérique avec mesures simulées. Faisable mais gadget si mal intégré. |
| **TELEVORA** | Televora | Vidéo animée de 30 s du projet — chevauche Pitch (on garde Pitch, 180 s). |
| **Jour 1 → Dernier jour** | FläktGroup | Workflow RH onboarding/offboarding multi-acteurs — app métier dédiée, éloignée d'une appli grand public. |

## Logique de la sélection
1. **Ancrage hub** : Decathlon + Getlink (notre hub IUT LCO) — jurys locaux.
2. **Préparation possible avant 16h39** : Caméléon (données déjà intégrées), Cyber Escape (fini), offline (socle statique léger).
3. **Orthogonalité** : les 5 se branchent sur N'IMPORTE QUEL sujet national (module produit + résilience + jeu + CLI + vidéo).
4. **Budget temps nuit** : ~70 % sujet national, ~30 % défis — les 5 choisis sont tous < 1h30 d'adaptation.
5. **Décision finale demain 16h39** : après lecture des « éléments attendus » révélés + du sujet (contraintes possibles : audio/vidéo, intégration partenaire…).

## Base de données Decathlon (déjà récupérée)
- `decathlon-data/velo.json` — Vélo gravel SRAM Apex 1x12 GRVL AF Beige (Van Rysel) : produit technique, 137 avis, specs denses, niveau confirmé
- `decathlon-data/chaussettes.json` — Chaussettes de sport hautes RS 100 (Artengo) : produit simple, 6927 avis, niveau débutant
- Source : https://github.com/Weamix/nuit_info_2026_decathlon_smart_description/
- Champs exploitables : webLabel, catchline, description, designedFor, productBenefits (specs+pictos), functionalities, models (couleurs, médias, SKUs), reviews (note+count), structurationValues (niveau de pratique), careInstructions, guarantee, productOrigin, sports, categoriesNames…
