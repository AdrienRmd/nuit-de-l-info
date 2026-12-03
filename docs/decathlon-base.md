# Défi Decathlon « Caméléon » : la base officielle et notre enrichissement

## 1. Base officielle utilisée

Le défi fournit une base JSON pour deux produits opposés :
**https://github.com/Weamix/nuit_info_2026_decathlon_smart_description**
(commit `c3f9b65`, 02/12/2026 ; extraction Decathlon datée du 16/11/2026).

| Fichier de la base | Produit | supermodelId | Copie versionnée (inchangée, md5 vérifié) |
|---|---|---|---|
| `chaussettes.json` (212 Ko, 55 clés) | Chaussettes de sport hautes RS 100 (Artengo / DECATHLON) | 300219 | `site/data/base/chaussettes.json` |
| `velo.json` (159 Ko, 56 clés) | Vélo gravel SRAM Apex 1x12v, GRVL AF Beige (Van Rysel) | 342976 | `site/data/base/velo.json` |

Le README du défi est copié dans `site/data/base/README-defi.md`. Les copies sont
déployées avec le backend (`data/base/*.json`) : le jury peut les consulter.

Chaque fiche dérivée de la base porte une clé `source` dans `site/data/produits.json`
(`base`, `fichier`, `supermodelId`, `maj`, `copie`).

## 2. Notre enrichissement

On part de la base, on ne la remplace pas : les fiches `chaussettes` et `velo` sont
extraites champ par champ des deux JSON, puis enrichies.

- **Catalogue de 5 produits** (« vous êtes libres d'y ajouter d'autres équipements
  Decathlon ») : les 2 de la base, plus `rs500` (chaussettes RS 500), `grlvl`
  (gravel GRVL AF Discover) et `roller` (Rollerblade Swerve junior). Ces trois-là
  ont été relevés sur decathlon.fr en suivant le même schéma.
- **Bilingue** : un bloc `en` par fiche reprend en anglais chaque texte affiché
  (FR | EN à chaud, avec un balayage automatique qui vérifie qu'aucun texte
  français ne reste en mode EN).
- **Deux registres (caméléon)** : un score de complexité calculé sur les données
  de la base (bénéfices, fonctionnalités, niveau de pratique, poids, longueur
  des textes) choisit une peau « chaleureuse » (débutant) ou « technique »
  (expert).
- **Prix** : `prix` (valeur, prix barré `initial`, prix `parUnite`, date du
  relevé). Ils concordent avec les `skus[].price` de la base : 3,99 € pour les
  modèles RS 100 disponibles, 1 149,99 € au lieu de 1 349,99 € pour le vélo.
- **Images locales** : les URL `models[].medias.images.product[].url` de la base
  sont conservées dans `images` et servies en copie locale WebP
  (`vitrine/src/data/produits-images.js`, aucune dépendance externe), avec
  repli sur l'URL Decathlon.
- **Rédaction marketing** : `pastilles`, `caracteristiques` (table clé/valeur),
  `pointFort`, `verbatims`, `repartition` des avis, et les guides de taille.

## 3. Correspondance des champs : base → notre schéma

| Base Decathlon | `produits.json` | Remarque |
|---|---|---|
| `webLabel` | `label` | |
| `catchline` | `catchline` | |
| `description` (HTML) / `designedFor` | `description` / `designedFor` | balises `<p>` retirées |
| `brandLabel` | `marque` | |
| `url` | `url` | préfixée par `https://www.decathlon.fr/` |
| `models[].medias.images.product[].url` | `images` | 4 premières, puis copie locale |
| `availableColors[].values[]` {label, hexa} | `couleurs` {label, hex} | |
| `reviews.notation` / `reviews.count` | `note` / `avis` | |
| `structurationValues` (type « niveau de pratique ») | `niveau` | |
| `structurationValues` (autres types) | `caracteristiques` | sélection et reformulation |
| `productBenefits[]` {Label, Value} | `benefices` {label, valeur} | |
| `functionalities[]` {Title, Value} | `fonctionnalites` {titre, valeur} | |
| `careInstructions[].name` | `entretien` | + conseils et stockage (voir §4) |
| `careSymbols[].careSymbolLabel` | `symbolesEntretien` (+ résumé dans `entretien` pour RS 100) | ajouté le 03/12 |
| `models[].composition` | `composition` | |
| `guarantee` | `garantie` | le premier entier donne la durée affichée |
| `maintenanceAdv` (+ `storageAdv`) | `maintenance` | |
| `labTests` | `tests` | |
| `communicationWeight` | `poids` | |
| `sports[].sportLabel` | `sports` | |
| `categoriesNames` (feuille) | `categorie` | |
| `models.length` | `nbVariantes` | |
| `models[].skus[].price` / `informativePrices` / `previousPrice` / `pricePerUnit` | `prix.valeur` / `prix.initial` / `prix.parUnite` | contrôlé avec le relevé du 03/12 |
| `climateImpactKgCO2e` | `impactClimat` (+ ligne « Empreinte carbone ») | ajouté le 03/12, RS 100 uniquement (absent de `velo.json`) |
| `usageRestriction` | `restrictionUsage` (+ ligne « Charge maximale ») | ajouté le 03/12 |
| `notice` | `notice` | ajouté le 03/12, PDF du manuel vélo |
| `supermodelId`, `freshness.loaderUpdateDate` | `source.supermodelId`, `source.maj` | traçabilité |

Champs de la base **non repris**, parce qu'ils sont internes et sans valeur
éditoriale : `categories` (UUID), `rankings`, `varianceCodes`, `channels`,
`gtins`, `brandLogo*`, `productNature*`, `types`, `eligible`, `marketplace`, ids
internes.

## 4. Intégration du 03/12 (données de la base absentes de nos fiches)

**Chaussettes RS 100**
- `sports` : on passe à la liste complète de la base, soit 16 sports au lieu de 6.
  **Tennis** manquait alors que c'est un produit de tennis ; il est désormais en tête.
- `caracteristiques` : ajout de « Épaisseur : fine » (structurationValues) et de
  « Empreinte carbone : 1,45 kg CO₂e » (climateImpactKgCO2e).
- `entretien` : ajout d'un résumé des symboles d'entretien (40 °C maximum,
  sèche-linge à basse température, ni repassage, ni javel, ni nettoyage à sec).
- Nouveaux champs bruts : `impactClimat`, `symbolesEntretien`, `source`.

**Vélo GRVL AF Apex**
- `fonctionnalites` : on passe de 4 à 11 sections reprises de la base. Les 7
  ajoutées sont transmission SRAM Apex, freinage, roues, pneus Hutchinson,
  position, contenu du carton et poids par taille. Les 3 autres sections de la
  base sont déjà couvertes ailleurs : conseils d'entretien et protection du
  cadre dans `entretien`, choix de la taille dans le guide de tailles.
- `entretien` / `maintenance` : ajout des conseils d'entretien et de `storageAdv`.
- `caracteristiques.Tailles` : XS à **XXL** (`skus[].size` de la base, XXL disponible).
- `garantie` : remise à la valeur exacte de la base. L'ancienne valeur y
  concaténait par erreur le texte de maintenance.
- Nouveaux champs bruts : `notice`, `restrictionUsage`, `symbolesEntretien`, `source`.

Toutes les additions sont traduites dans le bloc `en`. Aucun contrat n'est touché
(ids, clés existantes, structure `k/v`, `titre/valeur`). Script d'intégration
idempotent : il ne crée pas de doublon s'il est relancé.

## 5. Écarts connus entre la base et nos fiches (assumés)

- **Tailles RS 100** : la base ne liste que 35/38, 39/42 et 43/46 ; notre fiche
  affiche en plus 27/30 et 31/34 (relevé antérieur sur decathlon.fr, laissé tel quel).
- **Poids du vélo** : la base donne trois valeurs (`communicationWeight` 11,3 kg,
  structuration 10,5 kg, fonctionnalité « 10,88 kg en M »). On affiche 10,88 kg
  en M dans les caractéristiques et 11,3 kg dans `poids`.
- **Prix RS 100** : deux anciens modèles de la base sont à 3,00 € et 3,79 €
  (indisponibles). On affiche 3,99 €, le prix des modèles disponibles.
