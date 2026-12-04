// préchargé (NODE_OPTIONS=--import) : le sémaphore machine fait attendre les navigateurs headless
// jusqu'à 900 s → même délai pour le lancement Playwright (tests inchangés)
import { createRequire } from 'node:module'
const require = createRequire('/home/ubuntu/ndi-lanes/frise/vitrine/package.json')
const pw = require('playwright')
const orig = pw.chromium.launch.bind(pw.chromium)
pw.chromium.launch = (o = {}) => orig({ timeout: 900000, ...o })
