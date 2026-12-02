# Nuit de l'Info 2026 — Documentation (étape 0)

> Recherche complète effectuée le **02/12/2026 au soir** (J-1). La Nuit : **jeudi 03/12/2026 16h39 → vendredi 04/12 08h01**.
> Brute : `recherche-html/` (HTML sources, JSON, PDF). Synthèses : ce dossier.

## Index
| Fichier | Contenu |
|---|---|
| `01-evenement-regles-planning-2026.md` | Présentation, règles du jeu, concepts clés, planning 2026, FAQ, Discord, charte graphique |
| `02-defis-2026-catalogue.md` | **Les 33 défis 2026** : partenaire, hub, thème, description complète (éléments attendus masqués jusqu'au lancement) |
| `03-hubs-2026.md` | Les 63 hubs ouverts 2026 + procédure d'inscription par hub |
| `04-historique-editions.md` | Toutes les éditions 2007→2025 : sujets, stats, constantes observées |
| `05-resultats-2025.md` | Podiums 2025 par défi — qui gagne, patterns |
| `06-exemples-defis-2025.md` | Descriptions complètes de défis 2025 (format référence : partenaire/thème/lot/description/attendus) |
| `07-implications-strategiques.md` | **Plan d'action pour notre projet** : préparation J-1, méthode de sélection des 5 défis, risques, déroulé de la Nuit |

## Les 5 choses à retenir
1. **Sujet national secret** révélé demain 16h39 (application web complète, partenaire associatif) — 15h22 de dev, rendu en ligne figé vendredi 08h01
2. **Max 5 défis par équipe**, choisis PENDANT la nuit (inscription ouverte au lancement) — catalogue des 33 défis déjà documenté
3. Inscriptions équipes closes le 30/11 → **vérifier ce soir** le statut d'inscription (hub probable : IUT du Littoral Côte d'Opale, qui a eu un podium en 2025)
4. Tout passe par le **Discord officiel** (sujet, ressources, support) : https://discord.gg/JpXAz7A
5. Le jury **visite l'appli en ligne** : hébergement stable + dépôt pérenne + coordonnées complètes obligatoires

## Sources
- Site officiel : https://www.nuitdelinfo.com/ (homepage, /defis + 33 pages, /hubs, /faq, /charte, /mentions-legales, /archives, /archives/2025, /statistiques/2025)
- Sujet 2024 PDF (format de référence) : https://www.nuitdelinfo.com/materiel_communication/2024/La%20Nuit%20de%20l%E2%80%99Info%202024.pdf
- Pas d'article Wikipédia (404 vérifié)
- Scrapes locaux : `recherche-html/` (home, faq, charte, hubs, archives, archives-2025, 33× defis/*.html, defis-data.json, defis-2025-data.json, resultats-2025.txt, sujet-2024.txt/pdf)

## À faire au lancement (16h39 demain)
- Re-scrape des 33 pages défis (éléments attendus + lots révélés) → mise à jour `02-defis-2026-catalogue.md`
- Capture du sujet national (page/Discord) → nouveau doc `08-sujet-2026.md`
- Sélection des ≤ 5 défis + plan d'architecture final
