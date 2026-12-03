# SUIVI-DEFIS — 5 défis sélectionnés (03/12 17h55)

Source attendus : rescrape officiel 16h41 (`recherche-html/defis-data-post.json`). Màj au fil des livraisons flotte.

## 1. Decathlon Digital — Description Produit Caméléon (Smart description)
**Lot** : 1er 300 € · 2e 200 € · 3e 100 € (carte Decathlon). Hub : IUT LCO.
**Attendus officiels (4 niveaux)** :
- N1 Interface à géométrie variable : chaussettes (lots, résistance) ↔ vélo Gravel (géométrie, composants, atelier)
- N2 Créativité UX : guide des tailles intelligent, recommandation contextuelle, Seconde Vie/réparabilité, mise en situation
- N3 (bonus) Accessibilité augmentée : fondamentaux + modes adaptatifs (lecture épurée, synthèse audio, typo)
- N4 (bonus) IA contextuelle (API LLM **ou moteur intelligent**) : débutant↔expert, tri intelligent des avis
**Notre réponse** : N1 ✅ (fiches + 3D interactives) · N2 🔄 brief 05 en cours (guide tailles + Seconde Vie) · N3 🔄 brief 06 en file (lecture épurée) · N4 🔄 brief 10 en file (moteur déterministe débutant/expert + tri avis, PAS d'API LLM en prod — décision orchestrateur RAM/dispo).

## 2. Getlink — Mission sous la Manche
**Lot** : 1er = goodies + **accès prioritaire entretien stage** · 2e/3e = goodies. Hub : IUT LCO.
**Attendus officiels (6)** : hors-connexion/dégradé · maintien des fonctionnalités essentielles · réaction à plusieurs événements de traversée · messages clairs · intégration sujet principal · familial + bilingue.
**Notre réponse** : ✅ 6/6 — traversée 90 s (5 événements), SW cache, verdicts, « Pause en famille », FR/EN. **STATUT : TERMINÉ, déployé.**

## 3. Othila — curl-moi ça
**Barème /20** : accueil texte éliminatoire · parcours 6 pts (≥3 écrans, vrai contenu) · interaction 6 pts (POST modifie état, visible terminal+web) · panache 6 pts (ANSI, ASCII) · sujet national 2 pts. Règles : <10 s, 80 col, UTF-8, sans auth, en ligne jusqu'au 11/12.
**Notre réponse** : accueil ✅ EN PROD (cli.php ASCII, 0 HTML, vérifié 17h25) · parcours/interaction/panache 🔄 brief 07 en file (écrans quiz/boutique/équipe + POST score + ANSI + smoke deploy).

## 4. Aman — Cyber Escape Challenge
**Attendus officiels** : section « Cyber Escape » DANS l'appli principale · 2-3 énigmes · réponses vérifiables · lien contexte · pas d'appli indépendante · bonus graphique.
**Notre réponse** : 🔄 brief 08 en file — section distincte adossée à l'escape existant, énigmes cybersécurité, FR+EN.

## 5. IUT Bayonne — Conforme by design
**Attendus officiels** : site CNIL-safe + PDF ≤ 4 p. · mentions + politique confidentialité DÉCRIVANT le site · partage ≥ 2 réseaux · mesure d'audience qui fonctionne (compteur maison OK) · aucun traceur avant choix · refus aussi simple qu'acceptation · PDF : URL + stats en lecture + registre traitements + preuves. Jour J : visite témoin du jury dans les stats.
**Notre réponse** : mentions ✅ (page dédiée) · zéro traceur par construction ✅ · 🔄 brief 09 en file (compteur maison PHP agrégé + URL stats lecture + partage ×2 + bandeau accepter/refus symétrique + PDF registre).

## File flotte (ordre) — 03/12 17h55
05 caméléon N2 (EN COURS) → 06 N3 → **06b i18n EN complet (priorité utilisateur 17h50)** → 07 curl → 08 cyber → 09 conforme → 10 N4.
Règle permanente : toute nouvelle mission = FR+EN obligatoire + verrou balayage EN (06b).

## Réservé humain
Inscription des 5 défis au hub IUT LCO par le chef d'équipe + nom/membres → data/equipe.json + pitch (04h-05h).
