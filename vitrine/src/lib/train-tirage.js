/* ============================================================
   TIRAGE DU TRAIN DE NAVIGATION — module pur (aucun DOM, aucun CSS),
   importé par lib/passage.js et testable sous Node (test-train-tirage.mjs).
   À chaque arrivée sur une page, 1 chance sur 5 de voir le Shuttle passer.
   Injection (captures, tests) — window.__trainRoll :
     • true / false        → force le résultat ;
     • fonction () => bool → décide (ex. () => true) ;
     • nombre (graine)     → suite pseudo-aléatoire reproductible (mulberry32) ;
     • absent              → Math.random.
   ============================================================ */
export const CHANCE = 1 / 5

/* mulberry32 : générateur 32 bits déterministe, assez bon pour un décor */
export function generateur(graine) {
  let a = (Number(graine) >>> 0) || 0x9e3779b9
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

let suite = null, graineSuite = null
/* tirage : `injection` = valeur de window.__trainRoll (ou undefined) */
export function tirerTrain(injection, alea = Math.random) {
  if (typeof injection === 'boolean') return injection
  if (typeof injection === 'function') return !!injection()
  if (typeof injection === 'number' && Number.isFinite(injection)) {
    if (graineSuite !== injection) { graineSuite = injection; suite = generateur(injection) }
    return suite() < CHANCE
  }
  return alea() < CHANCE
}
