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
