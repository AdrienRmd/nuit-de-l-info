# AUDIT PC PRE-GEL — vitrine AUBE

> Branche `lane-pc-audit`, base `cbc19ab`.
> Build Vite 8.4.1 : **OK** (417 ms, 72 fichiers pre-caches, 0 erreur, 0 warning bloquant).
> Date : 2026-12-04 ~05h30 (heure Paris).

---

## BLOQUANT

### B1 — i18n EN : champ `chiffre` absent dans `equipe.faits` (3 objets)
**Fichier** : `vitrine/src/config.js:2051-2053`
Les trois objets de `i18n.en.pages.equipe.faits` ne contiennent que `unite` et `texte` ; le champ `chiffre` present en FR (lignes 707-709 : `'16h39'`, `'6 177'`, `'2e'`) est absent. Tout code qui lit `.chiffre` en mode EN obtient `undefined`.
**Fix** : ajouter `chiffre: '4:39 pm'`, `chiffre: '6,177'`, `chiffre: '2nd'` dans chaque objet EN.

### B2 — i18n EN : cle `espace.stats.aucun` manquante
**Fichier** : `vitrine/src/config.js:2126-2131`
Le bloc FR (`ligne 859`) contient `aucun: '\u2014'` (tiret cadratin affiche quand aucune stat n'existe). Le bloc EN (`lignes 2126-2131`) ne le contient pas. En mode EN sans donnee, le texte de remplacement est `undefined`.
**Fix** : ajouter `aucun: '\u2014'` apres la ligne 2130 (`acquisesDetail: 'each one pays out once'`).

### B3 — i18n EN : `avis.liste` incomplet (170 champs manquants)
**Fichier** : `vitrine/src/config.js:~2000-2045`
Les 34 objets de `i18n.en.pages.boutique.avis.liste.*` ne contiennent que `texte`. Les champs `note`, `auteur`, `niveau`, `date`, `utile` presents en FR (lignes 643-688) sont absents. Le tri par utilite et l'affichage des etoiles/auteurs cassent en EN.
**Fix** : dupliquer les champs structurels (`note`, `auteur`, `niveau`, `date`, `utile`) depuis le FR dans chaque objet EN (ces champs sont invariants sauf `auteur` si localise).

---

## MAJEUR

### M1 — og:image : champs `equipe` et `sujet` vides
**Fichier** : `vitrine/src/config.js:39-40`
`equipe: ''` et `sujet: ''` : l'image Open Graph (1200x630) est generee sans nom d'equipe ni mot-cle du sujet. Le partage sur LinkedIn / Facebook affiche une image incompleto.
**Fix** : remplir les deux champs puis `npm run og && npm run build`.

### M2 — asso.html : coordonnees de l'association absentes (placeholder visible)
**Fichier** : `vitrine/asso.html:120-127` (et `dist/asso.html:120-127`)
Le bloc contact (e-mail, telephone, reseaux) est en commentaire HTML ; un paragraphe de remplacement est visible : *"Les coordonnees de l'association arrivent bientot ici."* Le jury verra un contenu inacheve.
**Fix** : decomenter les lignes 121-123, remplir les coordonnees de l'AEIC, retirer le `<p>` d'attente ligne 127.

### M3 — cyber.html : 6 boutons "suite" vides et sans aria-label
**Fichier** : `vitrine/cyber.html:92,136,174,223,277,315`
Les `<button>` de progression (`cy-e1-suite` a `cy-e6-suite`) sont rendus vides dans le HTML. Le JS les remplit au clic (ligne 201 de `src/pages/cyber.js`) mais **avant** interaction ils sont visibles (non `hidden` une fois l'etape resolue) sans texte ni `aria-label`. Un lecteur d'ecran annonce "bouton" sans libelle.
**Fix** : ajouter `aria-label="Salle suivante"` (ou `data-t-aria`) sur chaque bouton, ou initialiser `textContent` cote serveur.

### M4 — boutique.html : 5 images produit avec `alt=""` (vides)
**Fichier** : `vitrine/boutique.html:70-74` (et `dist/boutique.html:70-74`)
Les `<img>` dans les boutons de choix de produit ont `alt=""`. Elles sont `hidden` au chargement mais affichees par JS. Quand visible, aucune description alternative n'est lue.
**Fix** : remplacer `alt=""` par un alt descriptif (ex. `alt="Chaussettes RS 100"`) ou alimenter via `data-t-alt`.

### M5 — cyber.html:308 : placeholder `"····"` non internationalise
**Fichier** : `vitrine/cyber.html:308`
L'input du code alarme (etape 6) a un `placeholder="····"` en dur. Tous les autres inputs cyber utilisent `data-ta-placeholder` pour le i18n, sauf celui-ci. Le placeholder reste identique FR/EN, mais le pattern est inconsistant et l'attribut n'est pas gere par `langue.js`.
**Fix** : ajouter `placeholder` dans `config.js` sous `pages.cyber.e6` et utiliser `data-ta-placeholder` sur l'input.

---

## MINEUR

### m1 — config.js:39-40 : commentaires mentionnent "16h39" comme moment de remplissage
**Fichier** : `vitrine/src/config.js:38-40`
Les commentaires `// 16h39 : remplir puis npm run og` sont utiles en pre-event mais polluent le code livre. Pas de bug, mais un signal de travail en cours pour le jury.
**Fix** : supprimer les commentaires de timing une fois les champs remplis.

### m2 — Nuit a Mulhouse vs Calais : texte potentiellement confus
**Fichier** : `vitrine/src/config.js:707` (FR) et `2051` (EN)
`equipe.faits[0]` mentionne *"Du coucher au lever du soleil a Mulhouse"* ; le reste du site dit Calais. La Nuit de l'Info a lieu simultanement dans tous les hubs, mais le jury local de Calais pourrait trouver la reference a Mulhouse (siege national) confuse.
**Fix** : preciser *"a Mulhouse (siege national), et sur 79 sites dont Calais"* ou retirer la ville.

### m3 — z-index eleves sans systeme de tokens
**Fichiers** : `vitrine/src/styles/base.css:59` (900), `base.css:99` (950), `site.css:16` (850), `site.css:535` (870)
Les valeurs z-index montent jusqu'a 950 sans variables CSS centralisees. Risque d'empilement imprevu si un composant futur depasse 950.
**Fix** : definir `--z-barre`, `--z-curseur`, `--z-voile` dans `variables.css` et les utiliser.

### m4 — joueur.css:11 : `!important` sur `.barre-compte`
**Fichier** : `vitrine/src/styles/joueur.css:11`
`display: inline-flex !important;` force l'affichage du lien compte dans la barre. Signe d'un conflit de specificite avec la barre de navigation.
**Fix** : augmenter la specificite du selecteur (`.barre .barre-compte`) au lieu de `!important`.

### m5 — site.css:319 : `display: flex !important` sur `.barre-nav`
**Fichier** : `vitrine/src/styles/site.css:319`
Meme pattern que m4 : un `!important` pour forcer le flex sur le menu au-dela de 900 px.
**Fix** : revoir la cascade du menu mobile/desktop pour eviter le `!important`.

### m6 — Build warning : engine mismatch node
**Observation** : `npm ci` emet `EBADENGINE` (node 22.14.0 vs >=22.19.0 requis par jsdom 26 et w3c-xmlserializer 6). Pas de casse au build, mais les tests Playwright / jsdom pourraient echouer.
**Fix** : mettre a jour node vers 22.19+ ou figer les versions de jsdom dans package.json.

### m7 — Contenu fictif futur non source
**Fichier** : `vitrine/src/config.js:1277-1279`
Les pieces de collection fictives (2034, 2039, 2046) ont `source: ''`. L'interface affiche un libelle "Source" sans valeur.
**Fix** : mettre `source: 'Fiction'` ou `source: 'Souvenir de 2046'` pour les pieces non reelles, ou masquer le champ quand vide.

---

## Synthese

| Niveau     | Nombre | Exemples cles                                        |
|------------|--------|------------------------------------------------------|
| BLOQUANT   | 3      | i18n EN incomplet (equipe, espace, avis)             |
| MAJEUR     | 5      | og vide, asso placeholder, a11y cyber/boutique       |
| MINEUR     | 7      | z-index, !important, engine mismatch, sources vides  |
| **Total**  | **15** |                                                      |

Les 3 bloquants sont tous dans `config.js` (bloc `i18n.en`) : un diff de quelques lignes les corrige.

---

> SHA du commit : `b4c67b0`
