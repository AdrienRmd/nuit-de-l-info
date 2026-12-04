# N3B-PC -- Synthese audio du produit (defi Decathlon Cameleon)

> Statut : **IMPLEMENTE**
> Branche : `lane-pc-n3b`
> Base : `cbc19ab`
> SHA : `4420cd2`

## Ecart comble

| Critere | Avant | Apres |
|---------|-------|-------|
| N3b Synthese audio | ABSENT | LIVRE -- bouton "Ecouter la fiche" / "Listen to the sheet" |

## Implementation

**API** : `window.speechSynthesis` (Web Speech API, navigateur natif, zero service externe).

**Fichiers modifies** :

| Fichier | Modification |
|---------|-------------|
| `vitrine/boutique.html` | Bouton `#audio-produit` + aide `#audio-aide` ajoutes apres la bascule lecture epuree |
| `vitrine/src/pages/boutique.js` | ~55 lignes : `lancerAudio()` / `arreterAudio()` via `SpeechSynthesisUtterance`, detection API, arret au changement de produit ou de langue |
| `vitrine/src/config.js` | Cles i18n `pages.boutique.audio` (FR : "Ecouter la fiche" / EN : "Listen to the sheet") |
| `vitrine/src/styles/boutique.css` | Styles `.audio-bascule`, `.audio-icone` (icone haut-parleur SVG inline, etat actif colore) |

**Comportement** :
- Clic sur "Ecouter la fiche" : lit le titre, accroche, pour-qui, puis chaque section du canevas marketing (avantages, caracteristiques, usage, avis).
- Langue : `fr-FR` ou `en-GB` selon la langue courante du site.
- Arret : re-clic, changement de produit, changement de langue.
- Degradation : bouton masque si `speechSynthesis` absent du navigateur.
- Accessibilite : `aria-pressed`, `aria-describedby`, libelle change en cours de lecture ("Arreter la lecture").

## Verification manuelle

1. Ouvrir `vitrine/boutique.html` dans un navigateur supportant Web Speech API (Chrome, Edge, Safari, Firefox).
2. Cliquer "Ecouter la fiche" : la voix lit la description du produit.
3. Changer de produit pendant la lecture : la voix s'arrete.
4. Basculer en EN, re-cliquer : la voix parle en anglais.
5. Re-cliquer pendant la lecture : arret immediat.
