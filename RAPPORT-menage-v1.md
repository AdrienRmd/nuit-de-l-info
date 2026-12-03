# Ménage prod v1 — dépendances admin + liste des fichiers morts (boucle 11, 03/12)

Lecture seule de `/var/www/html/ndi2026` (`sudo -n`) — rien n'a été supprimé. Exécution = ticket ops dédié.

## 1. Dépendances de l'admin — `css/style.css` est VIVANT
- `admin/index.php:271` → `<link rel="stylesheet" href="../css/style.css">`, puis `admin.css`.
- `admin.css` n'a **aucune variable propre** : il consomme 20 variables `:root` de `css/style.css`
  (`--bg --bg-deep --card --border --text --muted --accent --accent2 --ok --ko --warn --on-accent
  --font --mono --radius --radius-sm --shadow-1 --hairline --ease-out --t-fast`) + la classe `.sr-only`
  (`index.php:416`) + le reset `html, body`.
- `css/style.css` → `../fonts/fraunces-latin.woff2` : `fonts/` est de toute façon re-livré par le dist v2
  (`vitrine/public/fonts`, octets identiques à `site/fonts`) → rien à faire.
- `admin.js` : aucune ressource externe au dossier. `api/`, `lib/`, `cli.php` : aucune référence à `js/`, `css/`.
- **Fragilité** : `bin/deploy-pivot.sh` ne déploie PAS `css/style.css` (seulement api/lib/admin/cli/.htaccess + dist).
  L'admin tient grâce à un reliquat du déploiement v1 ; un `rm -rf css/` casserait son rendu sans alerter le smoke test.

## 2. Références vérifiées
- `grep` de `css/…`, `js/…`, `fonts/…`, `style.css` dans tout `/var/www/html/ndi2026` (html, php, js, css, json)
  hors des dossiers `js/` et `css/` eux-mêmes : seules occurrences = `admin/index.php`, `admin/admin.css`,
  et `style.css` (racine) vers `../fonts/`.
- Les 8 pages HTML de prod sont celles du dist v2 (09:35) : elles ne chargent que `assets/*`.
- `vitrine/dist/assets` = exactement les 24 assets référencés par la prod (HTML + `sw.js` PRECACHE + imports) → prod = build courant.

## 3. Liste EXACTE des fichiers v1 morts (à retirer, chemins relatifs à `/var/www/html/ndi2026/`)
v1 front (jamais redéployés par `deploy-pivot.sh`, copies identiques md5 de `site/`, donc récupérables) :
```
js/app.js
js/countdown.js
js/game.js
js/produits-data.js
js/produits.js
js/quiz.js
css/boutique.css
style.css
```
(`js/` devient vide → supprimer le dossier. `style.css` racine = doublon md5 de `css/style.css`, référencé par personne,
et son `../fonts/` y pointerait hors du site.)

Assets hachés orphelins des builds précédents (46, référencés ni par les pages ni par `sw.js`) :
```
assets/boutique-B0F-YRpZ.js assets/boutique-Bx68iyMF.js assets/boutique-CDfjFv2a.js assets/boutique-D0rpvrjr.js
assets/boutique-DSZ-eVJg.js assets/boutique-ZQFlaVC0.js assets/boutique-yOHKE298.js
assets/commun-2IVv48pN.js assets/commun-C1qCKjOG.js assets/commun-CEoeUkr4.css assets/commun-CRUJPP9s.js
assets/commun-DJqnalAj.js assets/commun-DmQgIMm2.css assets/commun-HKUUqSqq.js assets/commun-NhmdErZk.js
assets/commun-ZglK5Z91.js assets/commun-ddmEDGyL.css
assets/equipe-BhJGLcWC.js assets/equipe-CpjQIyKf.js assets/equipe-D6shaNl7.js assets/equipe-D8sYVIQT.js
assets/equipe-RLf_pE9Z.js assets/equipe-_tD8lAVz.js assets/equipe-_tgs-g-i.js
assets/index-B_W-JLII.js assets/index-BizuC61r.js assets/index-BxHPl9Mv.js assets/index-D0RXbP1r.js
assets/index-DTIRNwbV.js assets/index-D_jpytEz.js assets/index-iUiAooEF.js
assets/jeu-BNou8PYw.js assets/jeu-BbhfBHJ1.js assets/jeu-Bu7Dldvq.js assets/jeu-CG1rPoT9.js
assets/jeu-CimzFUmh.js assets/jeu-DJZ17DIM.js assets/jeu-De_BCJFp.js
assets/jury-DVLzHjgf.js
assets/quiz-7KZTMUTT.js assets/quiz-BSpAKZGd.js assets/quiz-BpPjpRzb.js assets/quiz-C4vZHiNw.js
assets/quiz-CQfkYdHc.js assets/quiz-C_a7-yos.js assets/quiz-DvNueycr.js
```
⚠ Liste figée à 09:35 : si un déploiement a lieu avant le ticket, la recalculer
(tous `assets/*` moins ceux cités par les `*.html` + `sw.js` PRECACHE + leurs imports).

## 4. À CONSERVER (ne pas toucher)
`css/style.css` (admin), `fonts/` (dist v2 + css/style.css), `*.html` (= dist v2), `assets/` référencés, `sw.js`,
`content/`, `og-image.png`, `api/`, `lib/`, `admin/` (dont `.htaccess`/`.htpasswd`), `cli.php`, `.htaccess`,
`data/` (dont `.bak/`, `.reponses.json`, `.ratelimit.json`, `.write.lock` — état runtime, hors périmètre v1).

## 5. Procédure proposée pour le ticket ops
1. backup tar horodaté (comme `deploy-pivot.sh` étape 1) ;
2. `cd /var/www/html/ndi2026 && sudo rm -f <liste §3>` puis `sudo rmdir js` ;
3. vérif : pages v2 en 200, `curl -s -o /dev/null -w '%{http_code}' …/css/style.css` = 200,
   `…/admin/` = 401, smoke complet `deploy-pivot.sh --no-build` (redépose le dist, n'en recrée aucun mort).
