/* ============================================================
   MOTEUR D'AVIS — Caméléon N4 (tri intelligent, déterministe).
   Pas de LLM : un lecteur à règles, explicable et instantané.
   Chaque avis est lu (texte FRANÇAIS canonique, même sens en EN) :
   • terrain  : vécu chiffré ou daté (« trois mois », « 1 200 km »,
                « quarantaine de lavages », « depuis l'hiver »…)
   • détail   : longueur informative (mots, plafonnée)
   • nuance   : un avis qui pèse le pour ET le contre (« mais »,
                « par contre »…) vaut plus qu'un « Top ! »
   • votes    : « utile » des autres lecteurs (échelle log)
   • récence  : léger bonus aux avis récents
   • niveau   : bonus si l'auteur a le niveau du lecteur
   → score d'utilité 0–100 + raisons affichées (le classement s'explique).
   Thèmes : dictionnaire par produit, pour filtrer par sujet cité.
   Fonctions pures, zéro DOM, zéro dépendance.
   ============================================================ */

const L = '\\p{L}'
const mot = (s) => new RegExp(`(?<![${L}])(?:${s})(?![${L}])`, 'iu')

const NOMBRE = '\\d[\\d\\s\\u00A0,.]*|une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|vingt|trente|quarante|cinquante|cent|quarantaine|vingtaine|dizaine|centaine'
const UNITE = 'km|kilomètres?|mois|semaines?|ans?|années?|jours?|heures?|h|lavages?|séances?|matchs?|sorties?|fois|pointures?'
const TERRAIN = [
  new RegExp(`(?<![${L}])(?:${NOMBRE})\\s+(?:de\\s+)?(?:${UNITE})(?![${L}])`, 'iu'),
  mot('depuis|en compétition|bikepacking|vélotaf')
]
const NUANCE = mot('mais|par contre|en revanche|cependant|toutefois|seul bémol|dommage|juste un')

export const THEMES = {
  chaussettes: {
    confort: mot('confort\\p{L}*|douces?|moelleu\\p{L}*|ampoules?|irritations?'),
    durabilite: mot('tien\\p{L}*|tassée?|détend|usée?s?|trous?|renforcé|solides?'),
    taille: mot('taillent|tailles?|pointure|serrent|petit|grand'),
    lavage: mot('lavages?|sèchent|séchage|humidité')
  },
  velo: {
    confort: mot('confort\\p{L}*|vibrations?|position|raide'),
    freinage: mot('freins?|freinage'),
    transmission: mot('manette|pignons?|vitesses?|côtes|câble'),
    poids: mot('\\d+(?:,\\d+)?\\s?kg|poids|lourd|léger|montées'),
    pneus: mot('pneus?|tubeless|crevaisons?|roues'),
    taille: mot('tailles?|potence|trop long|essayer')
  },
  roller: {
    maintien: mot('maintien|sangle|serrage|cheville|tenue?'),
    taille: mot('coque|pointures?|tailles?|réglage|allongé'),
    roues: mot('roues?|roulements?|platine'),
    freinage: mot('freins?|freinage'),
    poids: mot('lourds?|légers?|poids')
  },
  tente: {
    montage: mot('mont\\p{L}*|repli\\p{L}*|pliage|geste|deux secondes'),
    obscurite: mot('nuit|obscurité|sombre|fresh & black|étouffe|°C'),
    pluie: mot('orages?|pluie|goutte|condensation|aérations?'),
    vent: mot('vent|haubans?'),
    taille: mot('spacieuse|matelas|housse|kg|coffre')
  },
  sac: {
    portage: mot('bretelles?|épaules?|ceinture ventrale|poids|dos'),
    poches: mot('poches?|séparateur|ordinateur|porte-gourdes?'),
    pluie: mot('averse|pluie|mouillé|déperlant|imperméable|housse'),
    durabilite: mot('décousue?|craqué\\p{L}*|échangé|tien\\p{L}*')
  },
  ballon: {
    rebond: mot('rebond\\p{L}*|frappe|travers'),
    pression: mot('pression|regonfl\\p{L}*|gonfl\\p{L}*'),
    durabilite: mot('coutures?|enveloppe|râpée|décolle|tiennent'),
    taille: mot('taille ?\\d|lourd|âge')
  },
  montre: {
    gps: mot('gps|trace|dénivelé|baromètre'),
    autonomie: mot('autonomie|batterie|jours'),
    nage: mot('piscine|natation|longueurs'),
    appli: mot('application|strava|synchronisation'),
    poids: mot('\\d+\\s?g|poignet|légère')
  }
}
/* même famille, même dictionnaire : RS 500 ⇄ chaussettes, AF Discover ⇄ vélo */
THEMES.rs500 = THEMES.chaussettes
THEMES.grlvl = THEMES.velo

const mois = (d) => { const m = /^(\d{4})-(\d{2})/.exec(String(d || '')); return m ? +m[1] * 12 + (+m[2] - 1) : 0 }

/* lit une liste d'avis bruts (config) → avis enrichis {…, i, mots, terrain, nuance, themes, base} */
export function analyser(liste, produit) {
  const avis = (Array.isArray(liste) ? liste : []).filter((a) => a && typeof a.texte === 'string')
  const maxVotes = Math.max(1, ...avis.map((a) => Math.max(0, Number(a.utile) || 0)))
  const recent = Math.max(0, ...avis.map((a) => mois(a.date)))
  const themes = THEMES[produit] || {}
  return avis.map((a, i) => {
    const texte = a.texte
    const mots = texte.split(/\s+/).filter(Boolean).length
    const terrain = TERRAIN.some((r) => r.test(texte))
    const nuance = NUANCE.test(texte)
    const votes = Math.max(0, Number(a.utile) || 0)
    const age = recent - mois(a.date)
    const base =
      30 * Math.min(1, mots / 40) +
      25 * (terrain ? 1 : 0) +
      15 * (nuance ? 1 : 0) +
      15 * (Math.log1p(votes) / Math.log1p(maxVotes)) +
      5 * Math.max(0, 1 - age / 18)
    return {
      ...a, i, mots, terrain, nuance, votes,
      note: Math.min(5, Math.max(1, Math.round(Number(a.note) || 0))),
      niveau: a.niveau === 'expert' ? 'expert' : 'debutant',
      t: mois(a.date),
      themes: Object.keys(themes).filter((k) => themes[k].test(texte)),
      base
    }
  })
}

/* score final (dépend du niveau du lecteur) + raisons lisibles, par ordre de poids */
export function noter(a, niveauLecteur) {
  const accord = a.niveau === niveauLecteur
  const score = Math.round(Math.min(100, a.base + (accord ? 10 : 0)))
  const raisons = []
  if (a.terrain) raisons.push(['terrain'])
  if (a.nuance) raisons.push(['nuance'])
  if (a.mots >= 25) raisons.push(['detail'])
  if (a.votes >= 10) raisons.push(['votes', a.votes])
  if (accord) raisons.push(['niveau'])
  return { score, raisons }
}

/* nombre d'avis par thème (puces de filtre), thèmes sans avis écartés */
export function compterThemes(avis, produit) {
  return Object.keys(THEMES[produit] || {})
    .map((k) => [k, avis.filter((a) => a.themes.includes(k)).length])
    .filter(([, n]) => n > 0)
}

/* filtres + classement. f = { note: 'tout'|'5'|'4'|'3', terrain, niveau: bool, theme, ordre } */
export function trier(avis, f, niveauLecteur) {
  const garde = avis.filter((a) =>
    (f.note === '5' ? a.note === 5 : f.note === '4' ? a.note === 4 : f.note === '3' ? a.note <= 3 : true) &&
    (!f.terrain || a.terrain) &&
    (!f.niveau || a.niveau === niveauLecteur) &&
    (!f.theme || a.themes.includes(f.theme)))
  const notes = garde.map((a) => ({ a, ...noter(a, niveauLecteur) }))
  const parDate = (x, y) => y.a.t - x.a.t || x.a.i - y.a.i
  const cmp = {
    utilite: (x, y) => y.score - x.score || parDate(x, y),
    recents: parDate,
    haute: (x, y) => y.a.note - x.a.note || y.score - x.score,
    basse: (x, y) => x.a.note - y.a.note || y.score - x.score
  }[f.ordre] || ((x, y) => y.score - x.score || parDate(x, y))
  return notes.sort(cmp)
}
