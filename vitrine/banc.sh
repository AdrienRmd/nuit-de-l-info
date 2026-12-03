#!/usr/bin/env bash
# banc.sh — banc de test local : dist (build Vite) + backend site/ sous
# .banc/ndi2026, servi par php -S (défaut 127.0.0.1:8099).
#   ./banc.sh              prépare puis sert (Ctrl+C pour arrêter)
#   ./banc.sh --preparer   prépare seulement (utilisé par test-joueur.mjs)
# Backend et data/ COPIÉS (pas liés) : __DIR__ des scripts PHP pointe alors
# sur la copie, et les tests n'écrivent jamais dans site/data du dépôt.
# Sessions PHP dans .banc/tmp (sys_temp_dir) : rien dans /tmp (L21).
# .banc/ est ignoré par git. Prérequis : npm run build.
set -eu
cd "$(dirname "$0")"
[ -f dist/index.html ] || { echo "dist/ absent : lancer npm run build" >&2; exit 1; }
B=.banc/ndi2026
rm -rf .banc
mkdir -p "$B" .banc/tmp
cp -r dist/. "$B/"
cp -r ../site/api ../site/lib ../site/admin ../site/cli.php ../site/.htaccess "$B/"
mkdir -p "$B/css" && cp ../site/css/style.css "$B/css/"   # comme deploy-pivot.sh : l'admin en dépend
cp -r ../site/data "$B/data"
rm -rf "$B/data/.bak" "$B/data/.joueurs.json"
echo '{}' > "$B/data/.ratelimit.json"
echo '[]' > "$B/data/scores.json"
[ -f "$B/data/terminal.json" ] || echo '{"maj":"","total":0,"bonnes":0,"questions":[],"dernieres":[]}' > "$B/data/terminal.json"   # créé au 1er POST curl en prod : amorcé ici (sinon 404 sur quiz.html)
[ "${1:-}" = "--preparer" ] && exit 0
PORT=${PORT:-8099}
echo "banc : http://127.0.0.1:$PORT/ndi2026/"
exec php -d sys_temp_dir="$PWD/.banc/tmp" -S "127.0.0.1:$PORT" -t .banc
