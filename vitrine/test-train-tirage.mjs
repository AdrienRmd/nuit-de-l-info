/* Test du tirage du train de navigation (lib/train-tirage.js) — Node pur.
   Probabilité ≈ 1/5, graine reproductible, injections booléen/fonction. */
import { tirerTrain, generateur, CHANCE } from './src/lib/train-tirage.js'
let ko = 0
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) ko++ }

ok(CHANCE === 0.2, 'chance = 1/5')
ok(tirerTrain(true) === true && tirerTrain(false) === false, 'injection booléenne forcée (captures)')
ok(tirerTrain(() => true) === true && tirerTrain(() => 0) === false, 'injection fonction')
ok(tirerTrain(undefined, () => 0.19) === true && tirerTrain(undefined, () => 0.2) === false, 'seuil strict < 0,2 sur Math.random')

// probabilité : 200 000 tirages graines → 20 % ± 0,5
const g = generateur(42); let n = 0; const N = 200000
for (let i = 0; i < N; i++) if (g() < CHANCE) n++
ok(Math.abs(n / N - 0.2) < 0.005, `fréquence générateur ${(100 * n / N).toFixed(2)} % ≈ 20 %`)
// Math.random réel (défaut)
n = 0; for (let i = 0; i < N; i++) if (tirerTrain(undefined)) n++
ok(Math.abs(n / N - 0.2) < 0.005, `fréquence Math.random ${(100 * n / N).toFixed(2)} % ≈ 20 %`)

// graine : même suite pour même graine, suites différentes sinon
const suite = (s, k = 40) => { const r = generateur(s); return Array.from({ length: k }, () => r() < CHANCE ? 1 : 0).join('') }
ok(suite(7) === suite(7), 'graine 7 reproductible')
ok(suite(7) !== suite(8), 'graines 7 et 8 différentes')
const viaTirer = Array.from({ length: 40 }, () => tirerTrain(7) ? 1 : 0).join('')
ok(viaTirer === suite(7), 'tirerTrain(graine) suit le générateur seedé')
// valeurs de générateur dans [0, 1)
const r = generateur(0); ok(Array.from({ length: 1000 }, r).every((x) => x >= 0 && x < 1), 'valeurs dans [0, 1)')

console.log(ko ? `\n${ko} échec(s)` : '\nOK — tirage du train')
process.exit(ko ? 1 : 0)
