#!/usr/bin/env bash
# Rapatrie data/*.json de prod (modifiés via l'admin / l'API) dans site/data/ du dépôt,
# à lancer avant un commit (et avant le figeage). N'écrit QUE dans site/data/.
# Copie préalable de la version du dépôt dans site/data/.bak/pull-AAAAMMJJ-HHMMSS/ (ignoré par git).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="${NDI_DEST:-/var/www/html/ndi2026}/data"
DST="$ROOT/site/data"
SUDO="${NDI_SUDO-sudo -n}"
exec 9>"${XDG_RUNTIME_DIR:-/tmp}/ndi2026-deploy.lock"
flock -n 9 || { echo "✖ Un déploiement est en cours." >&2; exit 1; }
TS="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$DST/.bak/pull-$TS"
cp -p "$DST"/*.json "$DST/.bak/pull-$TS/"
$SUDO rsync -a --itemize-changes --no-owner --no-group --chmod=F664 \
  --include='*.json' --exclude='*' "$SRC/" "$DST/"
$SUDO chown "$(id -u):$(id -g)" "$DST"/*.json
for f in "$DST"/*.json; do python3 -m json.tool "$f" >/dev/null || echo "⚠ JSON invalide : $f"; done
echo "✔ data/ de prod rapatrié (ancienne version du dépôt : site/data/.bak/pull-$TS/). Vérifier : git diff site/data"
