# Rapport : extraction du contenu (R1 §3 point 2)

Date : 03/12/2026 (J-0). Périmètre : `site/data/*.json` créés, `site/js/{quiz,game,produits}.js` refactorés. HTML/CSS, git, déploiement et npm non touchés.

## 1. Fichiers créés (`site/data/`)

| Fichier | Schéma effectif | Contenu |
|---|---|---|
| `quiz.json` | `{"questions":[{"q":str,"opts":[str],"a":int,"expl":str}]}` | 5 questions extraites de `quiz.js`, à l'identique |
| `enigmes.json` | `[{"id","num","cat","titre","story","content","question","answer":[str],"hints":[str],"expl"}]` | 6 énigmes extraites de `game.js`. `content` reste du HTML (spans `ln-*`, `t-head`, `t-dot`) |
| `produits.json` | tableau `PRODUITS` de `produits-data.js`, tel quel | chaussettes, velo |
| `equipe.json` | `{"nom":"","membres":[{"prenom":"","ligne":""}],"journal":[{"heure":"","texte":""}]}` | vide |
| `cause.json` | `{"titre":"","texte":"","chiffres":[]}` | vide |
| `defis.json` | `[{"titre","partenaire","choisi":bool,"checklist":[{"item","fait":bool}]}]` | les 5 défis de `docs/08` §Sélection, `checklist: []` |
| `scores.json` | `[]` (les lignes attendues ont la forme `{"pseudo":str,"time":ms,"date":ms}`, comme dans localStorage) | vide |

L'extraction s'est faite par évaluation des littéraux JS (pas de recopie à la main), donc les textes sont identiques à l'octet près. Contrôle : 5 questions, 6 énigmes (`crypto, websec, forensic, network, reverse, stegano`), 2 produits.

## 2. Comment marche le repli

Les données embarquées restent dans les JS : c'est le **repli**. Le JSON est la **source de vérité** quand il est joignable.

- **quiz.js** : `charger()` fait un fetch de `data/quiz.json` (`cache: no-cache`, abandon au bout de 3 s via AbortController). Si la réponse est OK **et** la forme valide (`questions` non vide, `a` dans les bornes de `opts`), le JSON est utilisé. Sinon (file://, 404, JSON cassé, timeout, navigateur sans fetch), on garde `EMBARQUE`. `show()` attend le chargement, sans affichage intermédiaire de l'ancien contenu.
- **game.js** : même principe pour `data/enigmes.json` (validation : `id`, `titre`, `answer` non vide, `hints` tableau). Le rendu des verrous et la détection « partie déjà finie » attendent le chargement. Les écouteurs sont branchés tout de suite (un clic pendant le chargement agit sur les énigmes embarquées).
- **produits.js** : le fallback est `window.PRODUITS` (toujours chargé par `produits-data.js`, le HTML n'a pas changé). Le **premier rendu reste synchrone** avec les données embarquées (comme avant, pour éviter un saut de mise en page). On ne re-rend que si `data/produits.json` diffère réellement (comparaison JSON), et il doit contenir les ids `chaussettes` et `velo`, utilisés par les boutons.
- La validation utilise `Array.isArray`, pas `instanceof Array`.

### Tableau des scores (game.js)
- localStorage : **inchangé**, toujours écrit en premier.
- `saveScore()` → `POST api/score.php`, corps JSON `{"pseudo":str,"time":ms}`, `Content-Type: application/json`, abandon au bout de 2,5 s. Ensuite `GET api/score.php` pour rafraîchir. Ce GET part aussi à l'affichage de l'écran de victoire.
- Réponse GET acceptée : un tableau, ou `{"scores":[…]}`. Seules les lignes `{pseudo: string, time: number fini}` sont gardées, puis triées par temps. Le top 5 est affiché.
- Si l'API est absente, en erreur, renvoie du non-JSON ou une liste vide → **repli silencieux** sur le tableau localStorage. Aucun message d'erreur visible.

## 3. Validation
- `node --check` OK sur les 3 JS ; `python3 -m json.tool` OK sur les 7 JSON.
- Test de fumée sous node, avec un DOM et un fetch simulés, en 3 scénarios × 3 moteurs :
  - fetch OK : rendu identique ;
  - fetch en échec : rendu identique grâce au repli, score local affiché ;
  - JSON modifié : la modification apparaît bien (preuve que le JSON est réellement lu). L'API simulée renvoie une ligne invalide, qui est filtrée, et le tableau partagé est affiché.
- **Aucun texte visible modifié** : le diff des JS ne retire que 5 lignes de code (init/rendu), aucune chaîne.
- **Non testé dans un vrai navigateur.**

## 4. Points ouverts
1. **Contrat `api/score.php` à aligner avec l'agent admin** : j'ai supposé POST JSON `{pseudo,time}` + GET qui renvoie un tableau (ou `{scores}`), avec `time` en millisecondes, pénalités incluses. Le serveur doit valider et borner (pseudo ≤ ~20 caractères, time > 0) : le temps est calculé côté client, donc falsifiable. C'est acceptable pour un jeu, mais à savoir.
2. **Le score envoyé n'est pas le même calcul que le score local** : en local, `time` est figé dans `saveScore` ; le POST appelle `scoreMs()` juste après. La valeur est identique, puisque `state.finished` est fixé. Pas de souci aujourd'hui, à garder en tête si on touche au chrono.
3. **Comportement existant non corrigé** (hors mission) : au rechargement d'une partie finie, `finish()` remet `state.finished = Date.now()`, ce qui gonfle le temps. Autre cas : si les ids de `enigmes.json` changent alors qu'un joueur a une progression en localStorage, `state.solved` peut contenir des ids obsolètes. Changer la clé `KEY = "aube_jeu_v1"` si les énigmes sont refondues.
4. **`defis.json`** : les 5 défis sont en `choisi: true` (la sélection recommandée). À repasser à `false` pour ceux non retenus après 16h39. Les checklists « éléments attendus » sont à remplir après la révélation.
5. **Cache / service worker** (défi Getlink) : les JSON sont chargés en `no-cache`. Le futur SW devra mettre `data/*.json` en cache pour le mode hors ligne. Le repli embarqué garantit déjà un fonctionnement minimal.
6. **Double source** : tant que le repli embarqué existe, une modif faite seulement dans le JSON ne s'applique pas en file://. Ce soir, éditer les JSON (source de vérité). Avant le figeage, éventuellement resynchroniser les données embarquées (script d'extraction inverse, ou accepter l'écart).
7. **Déploiement** : `data/` doit être exclu du rsync si l'admin écrit en prod (cf. R1 §3 point 3).

EXTRACTION TERMINÉE
