#!/usr/bin/env bash
# Déploie site/ → /var/www/html/ndi2026/ puis lance les tests de fumée.
#
#   bin/deploy.sh                 déploiement normal
#   DRY_RUN=1 bin/deploy.sh       montre ce que rsync ferait, n'écrit rien, pas de smoke
#   SMOKE_ONLY=1 bin/deploy.sh    tests de fumée seuls
#   FORCE_DATA=1 bin/deploy.sh    écrase data/*.json de prod par ceux du dépôt
#                                 (copie préalable de la prod dans data/.bak/deploy-AAAAMMJJ-HHMMSS/)
#   FORCE_HTPASSWD=1 …            remplace aussi admin/.htpasswd de prod
#
# Règles : rsync -a SANS --delete (jamais de rm dans /var/www) ; fichiers cachés (.htaccess) inclus ;
# data/ et admin/.htpasswd ne sont jamais écrasés une fois en prod (l'admin y écrit) : seuls les
# fichiers NOUVEAUX sont ajoutés (--ignore-existing). Idempotent, protégé par flock.
#
# Variables de test : NDI_DEST (destination), NDI_URL (URL des smoke tests), NDI_SUDO ("" si la
# destination est inscriptible sans sudo), NDI_OWNER (propriétaire, www-data par défaut).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/site"
DEST="${NDI_DEST:-/var/www/html/ndi2026}"
URL="${NDI_URL:-https://aremond.ovh/ndi2026/}"
SUDO="${NDI_SUDO-sudo -n}"
OWNER="${NDI_OWNER-www-data:www-data}"
TS="$(date +%Y%m%d-%H%M%S)"

exec 9>"${XDG_RUNTIME_DIR:-/tmp}/ndi2026-deploy.lock"
flock -n 9 || { echo "✖ Un déploiement est déjà en cours." >&2; exit 1; }

say() { printf '\033[1m▸ %s\033[0m\n' "$*"; }
ok() { printf '  \033[32m✔\033[0m %s\n' "$*"; }
ko() { printf '  \033[31m✖\033[0m %s\n' "$*"; FAILS=$((FAILS + 1)); }
FAILS=0

# ---------------------------------------------------------------- vérifications
if [[ -z "${SMOKE_ONLY:-}" ]]; then
  say "Vérifications de la source ($SRC)"
  [[ -f "$SRC/index.html" && -f "$SRC/.htaccess" && -f "$SRC/cli.php" ]] || { echo "✖ site/ incomplet (index.html, .htaccess, cli.php)" >&2; exit 1; }
  [[ -f "$SRC/data/.reponses.json" ]] || { echo "✖ site/data/.reponses.json absent : l'escape game ne pourrait rien valider" >&2; exit 1; }
  if grep -qE '"(answer|hints|expl)"' "$SRC/data/enigmes.json"; then
    echo "✖ site/data/enigmes.json contient des réponses (answer/hints/expl) : elles vont dans data/.reponses.json" >&2; exit 1
  fi
  [[ -f "$SRC/admin/.htpasswd" ]] || { echo "✖ site/admin/.htpasswd absent : l'admin renverrait une erreur 500" >&2; exit 1; }
  while IFS= read -r -d '' f; do
    php -l "$f" >/dev/null 2>&1 || { php -l "$f"; echo "✖ Erreur de syntaxe PHP : $f" >&2; exit 1; }
  done < <(find "$SRC" -name '*.php' -not -path '*/.bak/*' -print0)
  ok "PHP : syntaxe OK"
  for f in "$SRC"/data/*.json "$SRC"/data/.reponses.json; do
    python3 -m json.tool "$f" >/dev/null 2>&1 || { echo "✖ JSON invalide : $f" >&2; exit 1; }
  done
  ok "data/*.json : JSON valides"

  RS=(rsync -a --itemize-changes --exclude='.bak/' --exclude='.write.lock' --exclude='.tmp-*'
      --exclude='*.swp' --exclude='*~' --exclude='.DS_Store')
  [[ -n "${DRY_RUN:-}" ]] && RS+=(--dry-run)

  say "Copie vers $DEST ${DRY_RUN:+(simulation)}"
  $SUDO mkdir -p "$DEST"

  # data/ et .htpasswd déjà en prod = propriété de la prod (l'admin et l'API y écrivent).
  PROD_DATA=""; PROD_PW=""
  [[ -d "$DEST/data" ]] && PROD_DATA=1
  [[ -e "$DEST/admin/.htpasswd" && -z "${FORCE_HTPASSWD:-}" ]] && PROD_PW=1
  EXCL=(--exclude='/admin/deploy-info.json')
  [[ -n "$PROD_DATA" ]] && EXCL+=(--exclude='/data/')
  [[ -n "$PROD_PW" ]] && EXCL+=(--exclude='/admin/.htpasswd')

  # 1. Le site (premier déploiement : data/ et .htpasswd compris).
  $SUDO "${RS[@]}" "${EXCL[@]}" "$SRC/" "$DEST/"
  [[ -n "$PROD_PW" ]] && ok "admin/.htpasswd de prod conservé"

  # 2. data/ déjà en prod : on n'ajoute que les fichiers NOUVEAUX, sauf FORCE_DATA.
  if [[ -n "$PROD_DATA" ]]; then
    if [[ -n "${FORCE_DATA:-}" ]]; then
      say "FORCE_DATA : copie de la prod dans data/.bak/deploy-$TS/ puis écrasement"
      if [[ -z "${DRY_RUN:-}" ]]; then
        $SUDO mkdir -p "$DEST/data/.bak/deploy-$TS"
        $SUDO find "$DEST/data" -maxdepth 1 -name '*.json' -exec cp -p {} "$DEST/data/.bak/deploy-$TS/" \;
      fi
      $SUDO "${RS[@]}" "$SRC/data/" "$DEST/data/"
    else
      $SUDO "${RS[@]}" --ignore-existing "$SRC/data/" "$DEST/data/"
      ok "data/ de prod conservé (seuls les nouveaux fichiers sont ajoutés)"
    fi
  fi

  if [[ -n "${DRY_RUN:-}" ]]; then
    echo "Simulation terminée : rien n'a été écrit."
    exit 0
  fi

  # 4. Propriétaire + droits (data/ inscriptible par Apache, .htpasswd non lisible par les autres).
  if [[ -n "$OWNER" ]]; then
    $SUDO chown -R "$OWNER" "$DEST"
  fi
  $SUDO chmod 640 "$DEST/admin/.htpasswd"
  $SUDO chmod 775 "$DEST/data"
  ok "Fichiers copiés, propriétaire ${OWNER:-inchangé}"

  # 5. Informations de déploiement pour le tableau de bord de l'admin.
  if git -C "$ROOT" rev-parse --git-dir >/dev/null 2>&1; then
    INFO="$(mktemp)"
    php -r 'echo json_encode([
        "deployed_at" => date("d/m/Y H:i:s"),
        "commit" => $argv[1], "subject" => $argv[2], "commit_date" => $argv[3],
        "count" => (int)$argv[4], "dirty" => (int)$argv[5] > 0,
      ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT), "\n";' \
      "$(git -C "$ROOT" log -1 --format=%h)" "$(git -C "$ROOT" log -1 --format=%s)" \
      "$(git -C "$ROOT" log -1 --format='%cd' --date=format:'%d/%m/%Y %H:%M')" \
      "$(git -C "$ROOT" rev-list --count HEAD)" "$(GIT_OPTIONAL_LOCKS=0 git -C "$ROOT" status --porcelain -- site | wc -l)" > "$INFO"
    $SUDO install -m 640 ${OWNER:+-o "${OWNER%%:*}" -g "${OWNER##*:}"} "$INFO" "$DEST/admin/deploy-info.json"
    rm -f "$INFO"
    ok "admin/deploy-info.json : $(git -C "$ROOT" log -1 --format='%h %s')"
  fi
fi

# ---------------------------------------------------------------- tests de fumée
say "Tests de fumée sur $URL"
NAV='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
BODY="$(mktemp)"
trap 'rm -f "$BODY"' EXIT

# check LIBELLÉ CHEMIN UA ACCEPT CODES_ATTENDUS [MOTIF_DANS_LE_CORPS]
check() {
  local label="$1" path="$2" ua="$3" accept="$4" codes="$5" motif="${6:-}" code
  code="$(curl -s -o "$BODY" -w '%{http_code}' --max-time 10 -A "$ua" -H "Accept: $accept" "$URL$path" || echo 000)"
  if [[ " $codes " != *" $code "* ]]; then
    ko "$label → HTTP $code (attendu : $codes)  /$path"
  elif [[ -n "$motif" ]] && ! grep -qF -- "$motif" "$BODY"; then
    ko "$label → HTTP $code mais « $motif » absent  /$path"
  else
    ok "$label → HTTP $code  /$path"
  fi
}

check "Navigateur : accueil HTML"       ""                 "$NAV"       "text/html,application/xhtml+xml" "200" "<title>"
check "Navigateur : quiz HTML"          "quiz.html"        "$NAV"       "text/html,application/xhtml+xml" "200" "<title>"
check "curl : accueil en texte"         ""                 "curl/8.5.0" "*/*"  "200" "Version terminal"
check "curl : quiz en texte"            "quiz.html"        "curl/8.5.0" "*/*"  "200" "Question 1/"
check "Wget : escape game en texte"     "jeu.html"         "Wget/1.21"  "*/*"  "200" "VERROU"
check "curl ?html=1 : HTML forcé"       "?html=1"          "curl/8.5.0" "*/*"  "200" "<title>"
check "data/quiz.json servi tel quel"   "data/quiz.json"   "curl/8.5.0" "*/*"  "200" '"questions"'
check "API scores (GET)"                "api/score.php"    "$NAV"       "*/*"  "200" "["
check "Admin sans mot de passe"         "admin/"           "$NAV"       "text/html" "401"
check ".htpasswd non téléchargeable"    "admin/.htpasswd"  "$NAV"       "*/*"  "401 403 404"
check "Sauvegardes data/.bak/ fermées"  "data/.bak/"       "$NAV"       "*/*"  "403 404"
check "lib/ fermé"                      "lib/store.php"    "$NAV"       "*/*"  "403 404"
check "Réponses privées (.reponses.json)" "data/.reponses.json" "$NAV"  "*/*"  "403 404"
check "API verrou (état de session)"    "api/verrou.php"   "$NAV"       "*/*"  "200" '"totaux"'
check "score.php lisible avec curl"      "api/score.php"    "curl/8.5.0" "*/*"  "200" "["
code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 -X POST -H 'Content-Type: application/json' -d '{"pseudo":"smoke","time":99999}' "${URL}api/score.php" || echo 000)"
if [[ "$code" == "410" ]]; then ok "POST direct sur score.php → HTTP 410"; else ko "POST direct sur score.php → HTTP $code (attendu 410 : triche possible)"; fi
if curl -s --max-time 10 "${URL}data/enigmes.json" | grep -qE '"(answer|hints|expl)"'; then
  ko "data/enigmes.json de prod contient encore les réponses → relancer avec FORCE_DATA=1"
else
  ok "data/enigmes.json de prod sans réponses"
fi

if (( FAILS > 0 )); then
  echo "✖ $FAILS test(s) en échec." >&2
  exit 1
fi
echo "✔ Déploiement OK et vérifié."
