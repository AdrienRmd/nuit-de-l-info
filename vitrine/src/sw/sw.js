/* ============================================================
   SERVICE WORKER AUBE — défi Getlink « Traversée sous la Manche ».
   MODÈLE : le build (plugin aubeServiceWorker, vite.config.js) remplace
   __AUBE_VERSION__ (empreinte du dist → nouvelle version de cache à
   chaque build qui change quelque chose) et __AUBE_PRECACHE__ (pages
   + assets + polices du dist), puis écrit dist/sw.js.
   Stratégies (chemins relatifs au dossier du SW, /ndi2026/) :
   • api/, admin/, cli.php, segments cachés, ?nosw : JAMAIS touchés
     (aucun respondWith, aucune mise en cache). Seule exception :
     pendant une traversée SIMULÉE, api/ répond une erreur réseau
     (comme un vrai tunnel) — rien n'est mis en cache.
   • pages HTML : réseau d'abord (délai 4 s), repli cache.
   • data/*.json, content/*.json : réseau d'abord (3 s), repli cache
     (les modifs faites dans l'admin apparaissent tout de suite).
   • assets/ (noms hachés) : cache d'abord.
   • traversée simulée : tout depuis le cache, rien du réseau.
   Coupe-circuit : ?nosw=1 sur n'importe quelle page désinscrit le SW.
   ============================================================ */
const VERSION = '__AUBE_VERSION__'
const PRECACHE = __AUBE_PRECACHE__
const CACHE = 'aube-' + VERSION
const ETAT = 'aube-etat'          // drapeau de traversée simulée (survit au réveil du SW)
const BASE = new URL('./', self.location).pathname
// données utiles hors ligne, mises en cache à l'installation (au mieux)
const DONNEES = ['data/quiz.json', 'data/enigmes.json', 'data/produits.json', 'data/equipe.json', 'content/vitrine.json']

/* ---------- traversée simulée ---------- */
let simFin = 0
async function lireSim() {
  try {
    const c = await caches.open(ETAT)
    const r = await c.match('traversee')
    simFin = r ? Number(await r.text()) || 0 : 0
  } catch { simFin = 0 }
  return simFin
}
const simActive = () => simFin > Date.now()
const pret = lireSim()   // au réveil du SW : drapeau relu avant de servir

/* les pages HTML sont demandées avec Accept: text/html : sans lui,
   le .htaccess « curl-moi ça » renverrait la version texte (cli.php) */
function requetePage(url) {
  return new Request(url, { headers: { Accept: 'text/html' }, cache: 'reload', credentials: 'same-origin' })
}
const estHtml = (rel) => rel === '' || rel.endsWith('.html')

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE)
    const tout = PRECACHE.map((rel) => estHtml(rel) ? requetePage(rel) : new Request(rel, { cache: 'reload' }))
      .concat(DONNEES.map((rel) => new Request(rel, { cache: 'no-cache' })))
    await Promise.allSettled(tout.map(async (req) => {
      const r = await fetch(req)
      if (r.ok && accepte(req, r)) await c.put(req, r)
    }))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const noms = await caches.keys()
    await Promise.all(noms.filter((n) => n.startsWith('aube-') && n !== CACHE && n !== ETAT).map((n) => caches.delete(n)))
    await lireSim()
    await self.clients.claim()
  })())
})

self.addEventListener('message', (e) => {
  const d = e.data || {}
  if (d.type === 'traversee') { simFin = Number(d.fin) || 0; return }
  if (d.type === 'version' && e.ports[0]) e.ports[0].postMessage({ version: VERSION, simulation: simActive() })
})

/* une réponse HTML qui n'est pas du HTML (cli.php) ne doit jamais entrer en cache */
function accepte(req, r) {
  if (r.type === 'opaque' || r.status !== 200) return false
  const rel = new URL(req.url).pathname.slice(BASE.length)
  if (estHtml(rel)) return (r.headers.get('content-type') || '').includes('text/html')
  return true
}

const OPTS = { ignoreSearch: true, ignoreVary: true }
async function depuisCache(req, rel) {
  const c = await caches.open(CACHE)
  const r = await c.match(req, OPTS) || (rel === '' ? await c.match('index.html', OPTS) : undefined)
  if (r) return r
  if (req.mode === 'navigate') {
    const accueil = await c.match('index.html', OPTS)
    if (accueil) return accueil
  }
  return Response.error()
}

async function mettreEnCache(req, r) {
  if (!accepte(req, r)) return
  const c = await caches.open(CACHE)
  await c.put(req, r)
}

/* réseau d'abord ; si le réseau traîne plus de `ms`, le cache répond
   (connexion instable) et la réponse réseau, si elle finit par arriver,
   rafraîchit le cache pour la prochaine fois */
function reseauDabord(e, rel, ms) {
  const req = e.request
  const reseau = fetch(req).then((r) => {
    e.waitUntil(mettreEnCache(req, r.clone()).catch(() => {}))
    return r
  })
  return new Promise((ok) => {
    let fini = false
    const repli = async () => {
      if (fini) return
      const r = await depuisCache(req, rel)
      if (fini) return
      if (r.type !== 'error') { fini = true; ok(r) }
      else reseau.then((rr) => { if (!fini) { fini = true; ok(rr) } }, () => { if (!fini) { fini = true; ok(r) } })
    }
    const t = setTimeout(repli, ms)
    reseau.then((r) => { clearTimeout(t); if (!fini) { fini = true; ok(r) } }, () => { clearTimeout(t); repli() })
  })
}

async function cacheDabord(e, rel) {
  const r = await caches.open(CACHE).then((c) => c.match(e.request, OPTS))
  if (r) return r
  const rr = await fetch(e.request)
  e.waitUntil(mettreEnCache(e.request, rr.clone()).catch(() => {}))
  return rr
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' && !(simActive() && req.url.includes('/api/'))) return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return
  const rel = url.pathname.slice(BASE.length)
  if (rel.startsWith('admin/') || rel === 'cli.php' || /(^|\/)\./.test(rel) || url.searchParams.has('nosw') || rel === 'sw.js') return
  if (rel.startsWith('api/')) {
    // jamais de cache pour l'API ; en traversée simulée : coupure franche
    if (simActive()) e.respondWith(Response.error())
    return
  }
  e.respondWith(pret.then(() => {
    if (simActive()) return depuisCache(req, rel)
    if (req.mode === 'navigate' || estHtml(rel)) return reseauDabord(e, rel, 4000)
    if (/^(data|content)\/[^/]+\.json$/.test(rel)) return reseauDabord(e, rel, 3000)
    if (rel.startsWith('assets/')) return cacheDabord(e, rel)
    // le reste (og-image…) : réseau, repli cache sans écriture
    return fetch(req).catch(() => depuisCache(req, rel))
  }))
})
