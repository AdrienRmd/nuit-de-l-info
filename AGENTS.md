# AUBE — règles projet (tous agents, pi ET claude)

## PIVOT 03/12 08h30 (directive utilisateur) — la vitrine v2 devient LE site
- **v1 (`site/`) est ABANDONNÉE comme front** (« vraiment laid, trop IA ») : seul son **backend** est conservé et déployé (`api/`, `lib/`, `data/`, `admin/`, `cli.php`, `.htaccess`).
- Le front = build du projet Vite `vitrine/` (multi-pages), déployé à la RACINE `/ndi2026/` (base `./`, chemins relatifs `api/…`/`data/…`).
- Déploiement (ops uniquement) : `cd vitrine && npm run build` puis copie `dist/*` + backend `site/` → `/var/www/html/ndi2026/` + vérif `curl aremond.ovh/ndi2026/` (L10).

## Charte design (directive utilisateur 02/12 — « Apple pour tout »)
- **Langage design = Apple**, source unique : `.agents/skills/apple-design/SKILL.md` (lire INTÉGRALEMENT avant toute tâche UI — springs, momentum, interruptibilité, matériaux, typo optique, restraint, reduced-motion).
- **Palette Tokyo Night §12** de `~/CHARTES-COULEURS.md` — STRICTEMENT les variables `:root` de `vitrine/src/styles/variables.css` (famille Tokyo Night §12 + extension crème/papier), 0 hex hors variables, dérivés rgba autorisés. Zéro nouvelle teinte.
- **Zéro dépendance externe** : fonts système, favicon data-URI, springs = CSS natif / rAF JS (pas de lib).
- **Contrats JS intouchables** : IDs `#verrous/#panel/#p-*/#g-*` (game), `#q-*/.quiz-opt` (quiz), `#countdown/#cd-*/#topbar-status` (countdown) ; classes `.btn/.card/.terminal` si JS les manipule.
- **Contenu = design seul** : textes/structure fonctionnelle inchangés (contenu adapté au déclenchement 16h39).
- **Mobile (L11)** : inputs ≥ 16px, `overflow-x:hidden`, `min-width:0`, `overflow-wrap:break-word` ; `focus-visible` conservé ; `prefers-reduced-motion` respecté.
- **Déploiement** (ops uniquement, jamais un agent design) : `sudo cp -r site/* /var/www/html/ndi2026/ && sudo chown -R www-data:www-data /var/www/html/ndi2026` + vérif `curl aremond.ovh/ndi2026/` (L10).
- **Commits** : identité `Adrien Remond <114936306+AdrienRmd@users.noreply.github.com>` (L35) ; un seul écrivain par vague (coordination intercom).
