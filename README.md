# AUBE — Nuit de l'Info 2026 (IUT du Littoral Côte d'Opale)

Projet de participation à la **Nuit de l'Info 2026** (jeudi 03/12/2026 16h39 → vendredi 04/12 08h01).

## Structure
- `docs/` — recherche complète sur l'événement (lire `docs/00-SYNTHESE.md` d'abord)
- `site/` — l'application (source de vérité)
- `recherche-html/` — scrapes bruts du site officiel (référence)

## Le site (socle prêt avant le sujet)
- **En ligne** : https://aremond.ovh/ndi2026/
- **Local** : `site/` (statique, zéro dépendance externe)
- Pages : `index.html` (accueil + compte à rebours), `quiz.html` (module sensibilisation), `jeu.html` (Cyber Escape — 6 énigmes), `a-propos.html` (équipe)
- Palette : registre `~/CHARTES-COULEURS.md` §12 — famille Tokyo Night, accents cyan/violet
- Déploiement : `sudo cp -r site/* /var/www/html/ndi2026/ && sudo chown -R www-data:www-data /var/www/html/ndi2026`

## Au lancement (03/12 16h39)
1. Re-scrape des 33 défis (éléments attendus révélés) : `recherche-html/defis-urls.txt`
2. Capture du sujet national → `docs/08-sujet-2026.md`
3. Sélection des ≤ 5 défis + adaptation du contenu (cause → quiz + escape + agir)
4. Personnaliser l'équipe dans `a-propos.html`, le nom d'équipe partout

## Rappel règles
Max 5 défis/équipe · rendu en ligne figé vendredi 08h01 · coordonnées complètes sur le dépôt · Discord officiel : https://discord.gg/JpXAz7A
