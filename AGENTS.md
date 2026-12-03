# AUBE — règles projet (tous agents, pi ET claude)

## Charte design (directive utilisateur 02/12 — « Apple pour tout »)
- **Langage design = Apple**, source unique : `.agents/skills/apple-design/SKILL.md` (lire INTÉGRALEMENT avant toute tâche UI — springs, momentum, interruptibilité, matériaux, typo optique, restraint, reduced-motion).
- **Palette Tokyo Night §12** de `~/CHARTES-COULEURS.md` — STRICTEMENT les variables `:root` existantes de `site/css/style.css`, 0 hex hors `:root`, dérivés rgba autorisés. Zéro nouvelle teinte.
- **Zéro dépendance externe** : fonts système, favicon data-URI, springs = CSS natif / rAF JS (pas de lib).
- **Contrats JS intouchables** : IDs `#verrous/#panel/#p-*/#g-*` (game), `#q-*/.quiz-opt` (quiz), `#countdown/#cd-*/#topbar-status` (countdown) ; classes `.btn/.card/.terminal` si JS les manipule.
- **Contenu = design seul** : textes/structure fonctionnelle inchangés (contenu adapté au déclenchement 16h39).
- **Mobile (L11)** : inputs ≥ 16px, `overflow-x:hidden`, `min-width:0`, `overflow-wrap:break-word` ; `focus-visible` conservé ; `prefers-reduced-motion` respecté.
- **Déploiement** (ops uniquement, jamais un agent design) : `sudo cp -r site/* /var/www/html/ndi2026/ && sudo chown -R www-data:www-data /var/www/html/ndi2026` + vérif `curl aremond.ovh/ndi2026/` (L10).
- **Commits** : identité `Adrien Remond <114936306+AdrienRmd@users.noreply.github.com>` (L35) ; un seul écrivain par vague (coordination intercom).
