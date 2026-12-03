#!/usr/bin/env bash
# menage-v1.sh — retrait des fichiers v1 morts + assets orphelins de la prod (RAPPORT-menage-v1.md §3/§5)
# Usage : bin/menage-v1.sh            → DRY-RUN (lecture seule, sudo -n) : affiche la liste recalculée
#         bin/menage-v1.sh --apply    → backup tar, rm, vérifs, smoke deploy-pivot.sh --no-build
# Orphelins RECALCULÉS à chaque lancement : assets/* non atteints depuis *.html + sw.js (fermeture transitive).
# GARDE : css/style.css (admin), fonts/, data/, admin/, api/, lib/… jamais touchés.
# Rollback auto depuis le backup si une vérif post-ménage échoue.
set -u
cd "$(dirname "$0")/.."
PROD=/var/www/html/ndi2026
U=https://aremond.ovh/ndi2026
UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36'
APPLY=0; [ "${1:-}" = "--apply" ] && APPLY=1

die(){ echo "MÉNAGE ANNULÉ : $1" >&2; exit 1; }

# --- 1) fichiers v1 figés (§3) — seuls ceux présents sont retenus
V1=(js/app.js js/countdown.js js/game.js js/produits-data.js js/produits.js js/quiz.js css/boutique.css style.css)
DEAD=()
for f in "${V1[@]}"; do sudo -n test -f "$PROD/$f" && DEAD+=("$f"); done

# --- 2) assets orphelins : fermeture transitive depuis les pages + sw.js
mapfile -t ALL < <(sudo -n find "$PROD/assets" -maxdepth 1 -type f -printf '%f\n' | sort)
[ "${#ALL[@]}" -gt 0 ] || die "assets/ vide ou illisible"
mapfile -t ROOTS < <(sudo -n find "$PROD" -maxdepth 1 -type f \( -name '*.html' -o -name 'sw.js' \) | sort)
[ "${#ROOTS[@]}" -ge 6 ] || die "pages racine introuvables (${#ROOTS[@]})"
declare -A LIVE=()
FRONT=("${ROOTS[@]}")
while [ "${#FRONT[@]}" -gt 0 ]; do
  NEXT=()
  for a in "${ALL[@]}"; do
    [ -n "${LIVE[$a]:-}" ] && continue
    if sudo -n grep -qF -- "$a" "${FRONT[@]}"; then LIVE[$a]=1; NEXT+=("$PROD/assets/$a"); fi
  done
  FRONT=("${NEXT[@]}")
done
ORPH=()
for a in "${ALL[@]}"; do [ -z "${LIVE[$a]:-}" ] && ORPH+=("assets/$a"); done

# --- 3) garde-fous
[ "${#LIVE[@]}" -ge 10 ] || die "seulement ${#LIVE[@]} assets vivants : calcul suspect"
for r in "${ROOTS[@]}"; do   # chaque asset cité par une page doit exister
  for ref in $(sudo -n grep -oE 'assets/[A-Za-z0-9._-]+\.(js|css|woff2)' "$r" | sort -u); do
    sudo -n test -f "$PROD/$ref" || die "$(basename "$r") cite $ref absent"
  done
done
if [ -d vitrine/dist/assets ]; then   # info : prod = build courant ?
  D=$(ls vitrine/dist/assets | sort | tr '\n' ' '); L=$(printf '%s\n' "${!LIVE[@]}" | sort | tr '\n' ' ')
  [ "$D" = "$L" ] || echo "⚠ vitrine/dist/assets ≠ assets vivants de prod (smoke redéposera le dist courant)"
fi
for f in "${DEAD[@]}" "${ORPH[@]}"; do
  case "$f" in css/style.css|fonts/*|data/*|admin/*|api/*|lib/*|*.html|sw.js|.htaccess|cli.php) die "liste contient $f";; esac
done

echo "v1 morts : ${#DEAD[@]} — assets vivants : ${#LIVE[@]} / ${#ALL[@]} — orphelins : ${#ORPH[@]}"
printf '  %s\n' "${DEAD[@]}" "${ORPH[@]}"
[ $((${#DEAD[@]} + ${#ORPH[@]})) -gt 0 ] || { echo "rien à retirer (déjà propre)"; exit 0; }
[ "$APPLY" = 1 ] || { echo "DRY-RUN — relancer avec --apply pour exécuter"; exit 0; }

# --- 4) exécution : backup → rm → vérifs (rollback auto) → smoke complet
TS=$(TZ=Europe/Paris date '+%Y%m%d-%H%M%S'); BAK=~/backups/ndi2026-menage-$TS.tar.gz
mkdir -p ~/backups
sudo tar -czf "$BAK" -C "$PROD/.." ndi2026 || die "backup impossible"
echo "backup : $BAK"
rollback(){ echo "VÉRIF KO : $1 — ROLLBACK" >&2; sudo rm -rf "$PROD" && sudo tar -xzf "$BAK" -C /var/www/html && sudo chown -R www-data:www-data "$PROD" || echo "rollback manuel : $BAK" >&2; exit 1; }

( cd "$PROD" && sudo rm -f -- "${DEAD[@]}" "${ORPH[@]}" ) || rollback "rm"
sudo test -d "$PROD/js" && { sudo rmdir "$PROD/js" || rollback "js/ non vide"; }

code(){ curl -s -o /dev/null -A "$UA" -w '%{http_code}' "$U/$1"; }
[ "$(code css/style.css)" = 200 ] || rollback "css/style.css ≠ 200 (admin)"
[ "$(code admin/)" = 401 ] || rollback "admin/ ≠ 401"
for p in '' jeu.html quiz.html boutique.html a-propos.html mentions-legales.html traversee.html jury.html; do
  curl -sf -A "$UA" -H 'Accept: text/html' "$U/$p" -o /dev/null || rollback "page /$p"
done
for a in "${!LIVE[@]}"; do [ "$(code "assets/$a")" = 200 ] || rollback "assets/$a ≠ 200"; done
for f in js/app.js style.css css/boutique.css; do [ "$(code "$f")" = 404 ] || rollback "$f encore servi"; done
echo "vérifs ménage OK — smoke complet :"
bin/deploy-pivot.sh --no-build || { echo "smoke KO (deploy-pivot a fait son propre rollback) ; backup pré-ménage : $BAK" >&2; exit 1; }
echo "MÉNAGE OK ($(TZ=Europe/Paris date '+%H:%M')) — backup : $BAK"
