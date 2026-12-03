/* Repli embarqué de data/produits.json : le fichier servi lui-même, importé
   au build (données Decathlon du défi, FR + surcouche « en » pour la bascule
   FR | EN). Source de vérité au runtime : data/produits.json (admin). */
import PRODUITS_JSON from '../../../site/data/produits.json'
export const PRODUITS = PRODUITS_JSON
