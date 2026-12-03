/* ============================================================
   OG-IMAGE — aperçu de partage 1200×630 dessiné en code (SVG).
   Fonction pure : (CONFIG, palette, polices) → chaîne SVG.
   • Couleurs : UNIQUEMENT les variables :root de variables.css,
     lues par lirePalette() (aucun hex écrit ici).
   • Polices : les woff2 auto-hébergées, embarquées en data-URI
     → SVG autonome, zéro ressource externe.
   Rastérisé en PNG par og-image.mjs (`npm run og`).
   Motif = celui du favicon : un astre or sur la nuit, à l'horizon.
   ============================================================ */
import { typo, esc } from './typo.js'

export const OG_L = 1200
export const OG_H = 630

/* { bg: 'valeur', … } depuis le bloc :root d'un CSS */
export function lirePalette(css) {
  const root = (css.match(/:root\s*\{([\s\S]*?)\}/) || [])[1] || ''
  const p = {}
  for (const [, nom, val] of root.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/g)) p[nom] = val
  return p
}

/* étoiles déterministes (même image à chaque génération) */
function etoiles(n, horizon) {
  let g = 7
  const alea = () => ((g = (g * 16807) % 2147483647) / 2147483647)
  const out = []
  for (let i = 0; i < n; i++) {
    const x = Math.round(alea() * OG_L)
    const y = Math.round(alea() * (horizon - 60))
    const r = (0.6 + alea() * 1.2).toFixed(2)
    const o = (0.18 + alea() * 0.5 * (1 - y / horizon)).toFixed(2)
    out.push(`<circle cx="${x}" cy="${y}" r="${r}" fill-opacity="${o}"/>`)
  }
  return out.join('')
}

export function svgOg(cfg, pal, polices = {}) {
  const v = cfg.meta.og.visuel
  const req = ['bg', 'bg-deep', 'border', 'text', 'muted', 'accent', 'warn']
  const manque = req.filter((k) => !pal[k])
  if (manque.length) throw new Error(`[og] variables absentes de variables.css : ${manque.join(', ')}`)
  const t = (s) => esc(typo(s))
  // champs optionnels (16h39) : vides → image identique au socle
  const court = (s, n) => {
    s = String(s || '').trim().replace(/\s+/g, ' ')
    if (s.length <= n) return s
    const c = s.slice(0, n - 1), i = c.lastIndexOf(' ')
    return (i > n / 2 ? c.slice(0, i) : c).replace(/[\s·,;:–-]+$/, '') + '…'
  }
  const equipe = court(v.equipe, 24), sujet = court(v.sujet, 26)
  const kicker = equipe ? `${v.sousTitre} · ${equipe}` : v.sousTitre
  const H = 468            // ligne d'horizon
  const sx = 905, sr = 132 // astre
  const ff = (nom, b64) => b64 ? `@font-face{font-family:"${nom}";src:url(data:font/woff2;base64,${b64}) format("woff2");}` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_L}" height="${OG_H}" viewBox="0 0 ${OG_L} ${OG_H}">
<defs>
<style>${ff('Fraunces', polices.fraunces)}${ff('Space Grotesk', polices.grotesk)}
.d{font-family:"Fraunces",Georgia,serif}.s{font-family:"Space Grotesk",system-ui,sans-serif}
.m{font-family:ui-monospace,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace}</style>
<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${pal['bg-deep']}"/><stop offset="0.74" stop-color="${pal.bg}"/><stop offset="1" stop-color="${pal['bg-deep']}"/>
</linearGradient>
<radialGradient id="halo" cx="${sx}" cy="${H}" r="520" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="${pal.warn}" stop-opacity="0.30"/><stop offset="0.45" stop-color="${pal.warn}" stop-opacity="0.07"/><stop offset="1" stop-color="${pal.warn}" stop-opacity="0"/>
</radialGradient>
<linearGradient id="reflet" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${pal.warn}" stop-opacity="0.32"/><stop offset="1" stop-color="${pal.warn}" stop-opacity="0"/>
</linearGradient>
<clipPath id="ciel-seul"><rect width="${OG_L}" height="${H}"/></clipPath>
</defs>
<rect width="${OG_L}" height="${OG_H}" fill="url(#ciel)"/>
<g fill="${pal.text}">${etoiles(90, H)}</g>
<rect width="${OG_L}" height="${OG_H}" fill="url(#halo)"/>
<circle cx="${sx}" cy="${H}" r="${sr}" fill="${pal.warn}" clip-path="url(#ciel-seul)"/>
<g fill="url(#reflet)">
<rect x="${sx - sr * 0.9}" y="${H + 14}" width="${sr * 1.8}" height="5" rx="2.5"/>
<rect x="${sx - sr * 0.62}" y="${H + 32}" width="${sr * 1.24}" height="4" rx="2"/>
<rect x="${sx - sr * 0.36}" y="${H + 48}" width="${sr * 0.72}" height="3" rx="1.5"/>
</g>
<line x1="0" y1="${H}" x2="${OG_L}" y2="${H}" stroke="${pal.border}" stroke-width="2"/>
<text class="s" x="96" y="176" font-size="24" font-weight="500" letter-spacing="5" fill="${pal.accent}">${t(kicker.toUpperCase())}</text>
<text class="d" x="88" y="356" font-size="196" font-weight="600" letter-spacing="-4" fill="${pal.text}">${t(v.marque)}</text>
<text class="s" x="96" y="416" font-size="30" fill="${pal.muted}">${t(v.lieu)}</text>
<text class="m" x="96" y="552" font-size="30" letter-spacing="1" fill="${pal.text}">${t(v.horaire)}${sujet ? `<tspan fill="${pal.muted}"> · </tspan><tspan fill="${pal.accent}">${t(sujet)}</tspan>` : ''}</text>
</svg>`
}
