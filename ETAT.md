# ÉTAT — Nuit de l'Info, 03/12 09h57 (passage en mode autonome)

## Ce qui s'est passé ce matin
| Heure | Fait |
|---|---|
| 08:26-08:51 | **Pivot v2** : mission Claude — la vitrine devient LE site (jeu/quiz/boutique/équipe portés dans le projet Vite), 101/101 tests OK |
| 08:55-09:12 | Verdict mentor (36 captures) + 5 correctifs (verrou 03 mobile, Calais/Mulhouse, phrase coupée, quiz plié, s3) |
| 09:12-09:52 | **Fonds animés** : brume crème qui dérive derrière le hero d'accueil + en-têtes des 5 pages (boucle unique, reduced-motion OK, contraste ≥ 4,73:1) |
| 09:44-09:47 | Analyses parallèles : **terrain/stratégie** + **critique design 14/20** (rapports dans ~/rapports/) |
| 09:55 | **DÉPLOIEMENT v2 EN LIGNE** : https://aremond.ovh/ndi2026 — 5 hero + pages + backend verrou/admin/cli, smoke OK, backup `~/backups/ndi2026-20261203-095556.tar.gz` |

## En cours (autonome jusqu'à ton retour)
**Boucle Claude continue** (`bin/boucle-claude.sh`, log `~/monitoring/ndi-boucle.log`) : prend les cases de `BACKLOG.md` une à une (audit code → og-image → brume/couture → mobile → fps adaptatif → page jury → Getlink → ménage) ; chaque itération = mission Claude → build → `deploy-pivot.sh` (smoke+rollback auto) → commit. S'arrête seule : `.stop-boucle`, 2 échecs, backlog vide, RAM<1200 Mo, ou 15h30.

## ⚠️ RÉSERVÉ HUMAIN (bloquant pour la nuit — docs/07)
1. **Inscription équipe au hub IUT LCO + désigner le chef** (seul à inscrire aux défis) + Discord officiel — avant 12h si possible
2. **Nom d'équipe + e-mail + membres** → admin (page « L'équipe » vide : `data/equipe.json`)
3. Pitch : qui filme, créneau 04h-05h

## Fichiers clés
- Rapports : `~/rapports/20261203-0850_claude_pivot-v2.md`, `_0944_claude_critique-design.md`, `_0945_claude_terrain-ndi.md`
- Déploiement : `bin/deploy-pivot.sh` (v1 `bin/deploy.sh` est OBSOLÈTE — il recopierait le front v1 !)
- Contenu 16h39 : tout dans `vitrine/src/config.js` + admin (`data/*.json`)
- Git : commits jusqu'à 5974ac0, identité GitHub OK

## À ton retour
- `tail ~/monitoring/ndi-boucle.log` (état boucle) · `git log --oneline` (itérations déployées)
- Décisions attendues : rien de bloquant avant midi sauf les 3 points humains ci-dessus

## Sélection officielle des 5 défis (03/12 17h40 — décision suite lecture intégrale des 33)
1. Decathlon Caméléon (imposé) — 300/200/100 € — N2+N3 en vol flotte
2. Getlink Mission sous la Manche — 6/6 couvert — lot stage prioritaire
3. curl-moi ça (Othila) — palier 1 déjà en prod — brief flotte 07
4. Cyber Escape Challenge (Aman) — réuse escape verrous — brief flotte 08
5. Conforme by design (IUT Bayonne) — brief flotte 09 (partage + audience maison + PDF)
Substitutes si besoin : GreenSkill, IA qu'à demander, Le pingouin.
⚠️ INSCRIPTION HUB = chef d'équipe (humain) + data/equipe.json à remplir.

## Remarque utilisateur 17h50 — i18n EN incomplet
« La version anglaise ne couvre pas tout le site » → brief flotte 06b-i18n-complet (audit exhaustif + fix front commun/main/cursor/transitions + contenus serveur data/*.json bilingues + verrou test). File : après 06, avant 07. Toutes missions suivantes : FR+EN obligatoire, test de balayage EN = garde permanent.

## 19h10 — 5 défis livrés (bilan SUIVI-DEFIS.md)
Getlink 6/6 · Decathlon N1-N4 · curl-moi ça (barème complet) · Cyber Escape · Conforme by design. i18n EN intégral (bug produits corrigé : data servi sans bloc en). Parallelisation lanes git + intégrateur. Reste humain : inscription hub + équipe + pitch.

## 19h20 — SUJET NATIONAL CHOISI : 2026 « musée des réussites de l'Humanité »
(3 sujets possibles — PDF dans recherche-html/sujets/ ; explorateur 2018 et surfeurs 2020 écartés : apps utilitaires incompatibles avec nos 5 défis.) Rethème narratif en lane-musee : chaque page = une salle, visite guidée, FR/EN. À déclarer sur la page équipe du hub (humain). SUIVI-DEFIS.md à mettre à jour après merge.
