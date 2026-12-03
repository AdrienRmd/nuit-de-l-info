# Implications stratégiques pour NOTRE projet (édition 2026)

> Synthèse actionnable — rédigée le 02/12/2026 au soir (**J-1** : la Nuit démarre demain jeudi 03/12 à 16h39, fin vendredi 04/12 à 08h01).

## 0. Contraintes temps
- **~15h22 de développement effectif** (16h39 → 08h01)
- Budget réaliste : ~30 % cadrage/design, ~45 % dev, ~25 % packaging/présentation/dépôt
- Le rendu doit être **en ligne et visitable par le jury** AVANT le figeage (vendredi 08h01) — les jurys passent vendredi en journée

## 1. À vérifier TONIGHT (bloquant, côté utilisateur)
- [ ] L'équipe est-elle déjà inscrite sur un hub ? (inscriptions nationales closes le 30/11 19h — hub probable : **IUT du Littoral Côte d'Opale**, présent dans les 63 hubs 2026 : https://www.nuitdelinfo.com/hubs/01a1ba7e-4ea6-7ee4-a4ae-43e52a4c51bb cf `03-hubs-2026.md`)
- [ ] Qui est le leader de l'équipe (il seul crée l'équipe / accepte les membres / inscrit aux défis) ?
- [ ] Chaque membre a-t-il un compte activé sur le site du hub ?
- [ ] Être sur le **Discord officiel** (https://discord.gg/JpXAz7A) : c'est là que le sujet + fichiers ressources sont diffusés et où le support répond
- ⚠️ L'inscription aux défis se fait PENDANT la nuit (ouverte à 16h39, max 5 défis, avant une heure impartie) → décider la sélection de défis TÔT dans la nuit

## 2. Ce qui peut être préparé AVANT le lancement (indépendant du sujet)
| Domaine | Préparation possible |
|---|---|
| **Stack** | Boilerplate complet prêt : framework choisi, auth, base de données, structure front/admin, design system basique |
| **Hébergement** | VPS (aremond.ovh) prêt : vhost, HTTPS, domaine/sous-domaine, script de déploiement 1 commande, CI/CD |
| **Dépôt** | Dépôt Git + branche main protégée + tags de figeage |
| **Charte** | Palette + composants réutilisables (cartes, tableaux, formulaires) — à réutiliser quel que soit le thème |
| **Défis** | Étudier les 33 défis 2026 (`02-defis-2026-catalogue.md`) et pré-sélectionner ~8 candidats ; concevoir des MODULES génériques adaptables (un défi = aspect orthogonal intégrable dans n'importe quelle appli) |
| **Présentation** | Template de page « présentation équipe/projet », template de pitch, checklist éléments attendus |
| **Équipe** | Répartition des rôles (dev front, back, design, contenu/communication), convention de nommage, rituel standup 30 min |

## 3. Choix de défis — méthode
- Le jury de chaque défi évalue selon SES modalités (révélées au lancement avec les « éléments attendus »)
- **Max 5 défis** → viser : 1 « signature » bien maîtrisé + 2-3 défis « techniques » que la stack couvre naturellement + 1 fun/facile
- Le défi doit rester un **module orthogonal** au sujet principal, pas le cœur de l'appli
- Piste déjà repérée : **Cyber Escape Challenge** (Aman Technologies, hub SupNum) — mini-jeu d'évasion à énigmes cybersécu intégré à l'appli : catégories WebSec/Crypto/Pwn/RE/Forensics/Network ; scénario et technos libres ( lien : /defis/01a205a9-f4a1-7e6a-8b5e-90b5bf3a70d6 )
- Après le lancement : re-scaper les pages défis (les « éléments attendus » et lots apparaissent) → matcher avec nos capacités → décision < 1h

## 4. Ce que révèlent les résultats 2025 (docs/05)
- Les équipes gagnantes viennent de hubs très variés (Montpellier, Toulouse, SupNum Tunisie, CESI, UPPA…)
- **IUT du Littoral Côte d'Opale a déjà podium (2e, « Les guignols de l'info », défi Nettoyez le web)** — l'IUT sait faire
- Les équipes qui gagnent souvent apparaissent sur PLUSIEURS podiums (SOUEIC KCORP, Pau'Ney, équipes SupNum) → **stratégie multi-défis efficace**
- Noms d'équipes mémorables = avantage communication (les jurés s'en souviennent)

## 5. Risques & parades
| Risque | Parade |
|---|---|
| Sujet incompatible avec la stack préparée | Stack volontairement générique (CRUD + front moderne), pas de techno exotique |
| Hébergement down en pleine nuit | 2 canaux de déploiement (VPS + repli), healthcheck, déploiable en 1 commande |
| Perdre du temps sur le choix des défis | Pré-sélection ce soir + re-scrape automatisé au lancement |
| Fatigue 03h-06h | Plan de nuit avec pauses, tâches créatives/contenu laissées aux heures creuses |
| Ressources du sujet (audio/vidéo/PDF) fournies via Discord | Être connecté + quelqu'un dédié au canal annonces |
| Deadline 08h01 figeage | Tag Git « FIGEAGE » + freeze deploy à 07h30, plus que des correctifs cosmétiques |

## 6. Fiche réflexe — déroulé de la Nuit (proposition)
1. **16h00** : équipe prête, environnement booted, Discord ouvert
2. **16h39** : sujet révélé → lecture COMPLÈTE en groupe (15 min), extraction : objectifs, éléments attendus, contraintes, ressources
3. **16h55-17h40** : cadrage — user stories minimales, périmètre réaliste, wireframes papier, sélection défis (re-scrape)
4. **17h40-18h10** : inscription aux défis (≤ 5) + dépôt initial squelette appli en ligne
5. **18h10-00h30** : dev — MVP fonctionnel déployé en continu ; contenu rédigé en parallèle
6. **00h30-01h00** : bilan milieu de nuit — couper le superflu, consolider ce qui marche
7. **01h00-05h00** : dev + modules défis + tests ; pause de récupération planifiée
8. **05h00-07h00** : polish, habillage, accessibilité, mobile, page de présentation, checklist éléments attendus de CHAQUE défi choisi
9. **07h00-07h30** : dépôt final (rendu pérenne + coordonnées complètes), figeage
10. **07h30-08h01** : marge de sécurité, vérifications, repos

## 7. Ce que le projet devra livrer (à confirmer demain avec le sujet)
- Application web **complète et en ligne** : contenu réel, design soigné, responsive, présentation/projet d'équipe
- La ou les intégrations de défis (max 5) comme modules
- Coordonnées de l'équipe correctes sur le dépôt (remise des lots)
- ⚠️ Vérifier aussi les modalités de dépôt précises (plateforme nuitdelinfo.com, ouverture 16h39)

---

## Plan de la journée du 03/12 (verdict R3 du mentor — rapports-claude/R3-verdict.md)

### 11h00 (au réveil) — vérifs humaines BLOQUANTES
- Inscription équipe hub IUT LCO + QUI est le chef (seul à inscrire aux défis) + comptes activés + Discord officiel
- Nom d'équipe + e-mail de contact (→ data/equipe.json via admin, mentions légales, v2)
- ✅ déjà fait cette nuit : plancher verrou corrigé, score de test supprimé, nav mobile corrigée

### 11h30-12h15 — préparation cadrage
- Fiche d'extraction du sujet (modèle docs/08-sujet-2026.md) + grille de choix des défis pré-notée (5 retenus + 5 réserves)
- Pause repas à 12h15

### 12h45-14h45 — Getlink « Traversée sous la Manche » (défi de notre hub)
- Service worker : cache pages+polices, **network-first sur data/*.json**, JAMAIS api/ ni admin/, version de cache incrémentée par deploy.sh
- Bouton « Mode traversée » (simulation coupure), 5 événements (tremblement off en reduced-motion, tunnel sombre, EN/FR, activité famille = quiz)
- File d'attente escape hors ligne : DÉJÀ FAITE (R2)

### 14h45-15h45 — page jury + pitch
- jury.html (footer) : un bloc par défi « comment tester en 30 s » (escape : réponses jamais côté client, temps serveur, rate-limit ; curl : commande à copier ; Getlink : bouton traversée ; Caméléon : lien)
- Storyboard pitch 6×30s, qui filme, créneau 04h-05h, musique libre en local

### 15h45-16h30 — marge + répétition, tag PRE-SUJET, Discord ouvert

### Plan de nuit ajusté (R3 §4)
- 16h39 : lecture groupe + fiche remplie EN DIRECT + rescrape-defis.sh en parallèle
- 17h15 : décision « le sujet demande-t-il une gestion asso ? » (→ entité admin supplémentaire ou rien)
- 17h40-18h10 : remplir content/vitrine.json + data/cause.json + data/quiz.json via l'ADMIN (le site parle du sujet à 18h10)
- Rôles par FICHIER : contenu=admin seul (0 commit) · dev sujet=nouvelles pages site/ · dev défis=Getlink+curl (chaque nouvelle page → RewriteRule + rendu texte cli.php) · ops=seul à lancer deploy.sh
- Chaque bilan (00h30, 05h00) : bin/pull-data.sh (le contenu admin vit en prod, pas en git)
- 05h-07h : test escape sur téléphone en 4G (SameSite=Strict+Secure), test curl depuis un autre réseau, page jury remplie, purge scores de test
- 07h00 : pull-data → commit → deploy (gardes) → tag FIGEAGE → dépôt nuitdelinfo.com → **plus AUCUNE écriture admin après 07h30**

### Si le temps manque, couper dans l'ordre : pitch → squelette jury → Getlink réduit. JAMAIS les vérifs équipe (1) ni la fiche extraction (3).
