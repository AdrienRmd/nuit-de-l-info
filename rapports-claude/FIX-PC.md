# FIX PC PRE-GEL — vitrine AUBE

> Branche `lane-pc-fix`, commit `e929694`.
> Base : audit `lane-pc-audit` (SHA `8d09447`), constats BLOQUANTS + MAJEURS.
> Build Vite : OK (432 ms, 72 fichiers pre-caches).
> Date : 2026-12-04 ~05h50 (heure Paris).

---

## BLOQUANTS

| # | Constat | Statut | Detail |
|---|---------|--------|--------|
| B1 | `equipe.faits` EN sans `chiffre` (3 objets) | **fixed** | Ajout `chiffre: '4:39 pm'`, `'6,177'`, `'2nd'` dans les 3 objets EN (config.js:2051-2053). |
| B2 | `espace.stats.aucun` manquant EN | **fixed** | Ajout `aucun: '\u2014'` dans le bloc `stats` EN (config.js:2131). |
| B3 | `avis.liste` EN : 170 champs structurels absents | **fixed** | Ajout `note`, `auteur`, `niveau`, `date`, `utile` sur les 34 objets EN, dupliques depuis le FR (invariants). |

## MAJEURS

| # | Constat | Statut | Detail |
|---|---------|--------|--------|
| M1 | `og:image` equipe/sujet vides | **fixed** | `equipe: 'Equipe AEIC'`, `sujet: 'Reussites de l\'Humanite'` (config.js:39-40). Note : `npm run og` non lance (commande non disponible dans ce worktree) ; a relancer avant deploiement si l'image OG doit etre regeneree. |
| M2 | `asso.html` placeholder visible | **fixed** | Paragraphe d'attente (`asso-attente`) mis en commentaire HTML (asso.html:97). Les coordonnees restent en attente de l'association. |
| M3 | 6 boutons cyber sans aria-label | **fixed** | Ajout `data-t-aria="pages.cyber.suivante" aria-label="{{pages.cyber.suivante}}"` sur les 6 boutons `cy-e*-suite` (cyber.html:92,136,174,223,277,315). |
| M4 | 5 images boutique `alt=""` | **fixed** | Remplacement par les noms produits : Chaussettes RS 100, RS 500, Gravel GRVL AF Apex, Gravel AF Discover, Roller Swerve junior (boutique.html:29-33). |
| M5 | Placeholder `"····"` cyber e6 non i18n | **fixed** | Ajout cle `placeholder: '····'` dans FR (config.js:1089) et EN (config.js:2356). Input HTML passe en `placeholder="{{pages.cyber.e6.placeholder}}"` (cyber.html:308). |

## MINEURS

Ignores conformement a la consigne.

## Ecarts

- **M1** : les champs `equipe`/`sujet` sont remplis dans le code, mais `npm run og` (generation de l'image OG) n'a pas ete lance car la commande necessite un environnement graphique/canvas. L'image OG existante reste inchangee. A relancer manuellement : `npm run og && npm run build`.
- **M2** : les coordonnees reelles de l'AEIC ne sont pas connues ; le paragraphe d'attente est masque plutot que remplace par de vraies coordonnees. Le bloc HTML commente reste pret a etre decommente.

---

## Fichiers modifies

```
vitrine/src/config.js  — B1, B2, B3, M1, M5
vitrine/cyber.html     — M3, M5
vitrine/boutique.html  — M4
vitrine/asso.html      — M2
```

> SHA du commit : `e929694`
