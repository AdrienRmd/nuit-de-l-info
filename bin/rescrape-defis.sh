#!/usr/bin/env bash
# rescrape-defis.sh — Nuit de l'Info 2026
# Re-scrape les 33 pages défis : capture « Éléments attendus » + lots révélés
# au lancement (03/12 16h39) et met à jour docs/02-defis-2026-catalogue.md.
# Usage : ~/nuit-de-linfo/bin/rescrape-defis.sh [chemin-sortie-json]
set -euo pipefail
BASE=~/nuit-de-linfo
OUT_JSON="${1:-$BASE/recherche-html/defis-data-post.json}"
FLOCK=/tmp/ndi-rescrape.lock
exec 9>"$FLOCK"; flock -n 9 || { echo "Un rescrape tourne déjà."; exit 0; }

URLS="$BASE/recherche-html/defis-urls.txt"
[ -f "$URLS" ] || { echo "Liste d'URLs introuvable : $URLS"; exit 1; }
mkdir -p "$BASE/recherche-html/defis-post"

n=0
while read -r u; do
  slug=$(basename "$u")
  ~/bin/pcurl -sL "https://www.nuitdelinfo.com$u" -o "$BASE/recherche-html/defis-post/$slug.html" --max-time 40 || true
  n=$((n+1))
done < "$URLS"
echo "→ $n pages récupérées."

python3 - "$BASE" "$OUT_JSON" <<'PYEOF'
import re, html, json, os, sys
base, out_json = sys.argv[1], sys.argv[2]
def clean(s):
    s = re.sub(r'<[^>]+>', ' ', s)
    return html.unescape(re.sub(r'\s+', ' ', s)).strip()
rows = []
for f in sorted(os.listdir(os.path.join(base, 'recherche-html/defis-post'))):
    src = open(os.path.join(base, 'recherche-html/defis-post', f)).read()
    slug = f[:-5]
    def g(p):
        m = re.search(p, src, re.S)
        return html.unescape(m.group(1)).strip() if m else ''
    m = re.search(r'<h2>Le défi:\s*(.*?)\s*</h2>', src, re.S)
    titre = clean(m.group(1)) if m else ''
    m2 = re.search(r'Elements attendus</h2>(.*?)<div class="actions', src, re.S)
    att = clean(m2.group(1)) if m2 else ''
    revele = bool(att) and 'Disponibles uniquement' not in att
    rows.append({'slug': slug, 'titre': titre, 'partenaire': g(r'<h1 class="defi__partenaire">([^<]+)</h1>'),
                 'theme': g(r'Theme:</h3>\s*<p class="defi__valeur">([^<]+)</p>'),
                 'lot': g(r'Lot:</h3>\s*<p class="defi__valeur">([^<]+)</p>'),
                 'desc': clean((re.search(r'Le défi:.*?</h2>(.*?)<h2>Elements attendus', src, re.S) or re.match(r'$', '')).group(1)) if re.search(r'Le défi:.*?</h2>(.*?)<h2>Elements attendus', src, re.S) else '',
                 'attendus_reveles': revele, 'attendus': att if revele else ''})
json.dump(rows, open(out_json, 'w'), ensure_ascii=False, indent=1)
reveles = [r for r in rows if r['attendus_reveles']]
print(f"→ {len(rows)} défis, {len(reveles)} avec éléments attendus révélés.")
if reveles:
    md = ["# Défis 2026 — éléments attendus révélés (post-lancement)", ""]
    for r in reveles:
        md += [f"## {r['titre']} — {r['partenaire']}", f"- **Lot** : {r['lot']}", f"- **URL** : https://www.nuitdelinfo.com/defis/{r['slug']}", "", r['attendus'], ""]
    path = os.path.join(base, 'docs/02b-defis-2026-attendus.md')
    open(path, 'w').write('\n'.join(md))
    print("→ écrit :", path)
PYEOF
echo "Terminé."
