#!/usr/bin/env bash
# deploy-pivot.sh — déploiement du site AUBE v2 (vitrine dist + backend site/)
# Usage : bin/deploy-pivot.sh [--no-build]
# Garde-fous : backup tar horodaté AVANT tout ; build vérifié ; data/ de prod
# JAMAIS écrasé ; smoke tests curl (L10) ; ROLLBACK AUTO si un test échoue.
set -u
cd "$(dirname "$0")/.."
PROD=/var/www/html/ndi2026
TS=$(TZ=Europe/Paris date '+%Y%m%d-%H%M%S')
BAK=~/backups/ndi2026-$TS.tar.gz
mkdir -p ~/backups
# journal persistant (L6 : tout échec est fail-closed ET journalisé)
LOG=~/backups/deploy-pivot.log
exec > >(tee -a "$LOG") 2>&1
echo "=== $TS deploy-pivot.sh ${*:-} (HEAD $(git rev-parse --short HEAD 2>/dev/null)) ==="

# abandon AVANT rsync : la prod n'a pas été touchée, pas de rollback
abandon(){ echo "DÉPLOIEMENT ABANDONNÉ : $1 — prod intacte" >&2; echo "=== $TS ABANDON : $1 ==="; exit 1; }
fail(){ echo "DÉPLOIEMENT KO : $1 — ROLLBACK" >&2; echo "=== $TS ROLLBACK : $1 ==="; sudo rm -rf "$PROD" && sudo tar -xzf "$BAK" -C /var/www/html && sudo chown -R www-data:www-data "$PROD" || echo "rollback manuel : $BAK" >&2; exit 1; }

# 1) backup complet de la prod actuelle
sudo tar -czf "$BAK" -C "$PROD/.." ndi2026 || abandon "backup impossible"
echo "backup : $BAK"

# 2) build frais (sauf --no-build)
if [ "${1:-}" != "--no-build" ]; then
  ( cd vitrine && npm run build >/tmp/ndi-build.log 2>&1 ) || { cat /tmp/ndi-build.log; abandon "npm run build"; }
  grep -qi 'warning' /tmp/ndi-build.log && echo "⚠ build avec warning (non bloquant)"
fi
[ -f vitrine/dist/index.html ] && [ -f vitrine/dist/jeu.html ] || abandon "dist incomplet"

# version du cache SW actuellement en prod (Getlink) : comparée après rsync
SWV_RE="const VERSION = '[0-9a-f]\{12\}'"
SWV_OLD=$(sudo grep -o "$SWV_RE" "$PROD/sw.js" 2>/dev/null | head -1)
SWV_NEW=$(grep -o "$SWV_RE" vitrine/dist/sw.js | head -1)
[ -n "$SWV_NEW" ] || abandon "dist/sw.js sans « const VERSION = '<12 hex>' »"

# 2b) gates navigateur sur le dist FRAIS (Playwright, bancs locaux) — échec = abandon, prod intacte
#   robustesse : vite preview :8097 (boutique corrompue, quiz tardif, pagehide) ; i18n : banc php :8094 (FR↔EN)
gate(){ # gate <script npm> <port>
  if ss -ltnH "sport = :$2" | grep -q .; then abandon "gate $1 : port $2 déjà occupé (serveur orphelin ? ss -ltnp | grep $2)"; fi
  echo "gate $1 (:$2)…"
  ( cd vitrine && timeout 300 npm run --silent "$1" >"/tmp/ndi-gate-$1.log" 2>&1 ) \
    || { tail -40 "/tmp/ndi-gate-$1.log"; abandon "gate $1 (npm run $1) en échec"; }
  echo "gate $1 : $(grep -E 'tests OK|tout est vert' "/tmp/ndi-gate-$1.log" | tail -1)"
  rm -f "/tmp/ndi-gate-$1.log"
}
gate test:robustesse 8097
gate test:i18n 8094

# 3) backend (SANS data/ de prod) puis front dist
sudo rsync -a --delete site/api/  "$PROD/api/"
sudo rsync -a --delete site/lib/  "$PROD/lib/"
sudo rsync -a --delete site/admin/ "$PROD/admin/"
sudo rsync -a site/cli.php site/.htaccess "$PROD/"
sudo mkdir -p "$PROD/css" && sudo rsync -a site/css/style.css "$PROD/css/"   # l'admin en dépend (../css/style.css + ../fonts/ du dist)
sudo rsync -a vitrine/dist/ "$PROD/"   # SANS --delete : api/lib/admin/data/cli/.htaccess restent
# assets/ orphelins (hachés d'anciens builds) : purge ciblée du SEUL dossier assets/, jamais de --delete global
[ -n "$(ls -A vitrine/dist/assets 2>/dev/null)" ] || fail "dist/assets vide (purge refusée)"
ORPH=0
while IFS= read -r -d '' f; do
  n=${f##*/}; [ -e "vitrine/dist/assets/$n" ] || { sudo rm -f -- "$f"; ORPH=$((ORPH+1)); }
done < <(sudo find "$PROD/assets" -maxdepth 1 -type f -print0)
echo "assets orphelins purgés : $ORPH"
sudo rm -rf "$PROD/v2" "$PROD/verrou.php"   # vestiges v1/v2 (dans le backup)
# ménage v1 (RAPPORT-menage-v1.md §3) : front v1 mort, jamais livré par le dist ; css/style.css GARDÉ (admin)
( cd "$PROD" && sudo rm -f -- js/app.js js/countdown.js js/game.js js/produits-data.js js/produits.js js/quiz.js css/boutique.css style.css )
sudo test -d "$PROD/js" && { sudo rmdir "$PROD/js" || fail "js/ non vide après ménage v1 (fichier inconnu)"; }
sudo chown -R www-data:www-data "$PROD"

# 4) smoke tests (L10 : curl + grep du contenu attendu)
U=https://aremond.ovh/ndi2026
UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36'
for p in '' jeu.html quiz.html boutique.html a-propos.html mentions-legales.html jury.html traversee.html cyber.html; do
  curl -sf -A "$UA" -H 'Accept: text/html' "$U/$p" -o /tmp/ndi-smoke.html || fail "page $p injoignable"
done
grep -qi 'fraunces\|AUBE' /tmp/ndi-smoke.html || fail "index ne rend pas la v2"
curl -s -A "$UA" -H 'Accept: text/html' "$U/" | grep -q 'hero' || fail "index sans hero"
CODE=$(curl -s -o /tmp/ndi-v.json -w '%{http_code}' -X POST "$U/api/verrou.php" -H 'Content-Type: application/json' -d '{"action":"start"}')
[ "$CODE" = 200 ] && grep -q '"ok":true' /tmp/ndi-v.json || fail "verrou.php start ($CODE)"
curl -s -o /dev/null -w '%{http_code}' "$U/data/.reponses.json" | grep -q 403 || fail ".reponses.json accessible"
curl -s -o /dev/null "$U/admin/" -w '%{http_code}' | grep -q 401 || fail "admin sans 401"
curl -s -o /dev/null "$U/css/style.css" -w '%{http_code}' | grep -q 200 || fail "css/style.css (admin) absent"
for f in js/app.js js/game.js css/boutique.css style.css; do   # vestiges v1 plus servis
  curl -s -o /dev/null -A "$UA" -w '%{http_code}' "$U/$f" | grep -q 404 || fail "$f (v1) encore servi"
done
# après purge : chaque asset référencé par les pages du dist doit répondre 200
for a in $(grep -oh 'assets/[^"'"'"' )?]*' vitrine/dist/*.html | sort -u); do
  curl -s -o /dev/null -w '%{http_code}' "$U/$a" | grep -q 200 || fail "$a absent après purge"
done
curl -s -A curl "$U/" | head -c 200 | grep -q '.' || fail "cli.php muet pour curl"
# en-têtes sécurité : XFO + Referrer + CSP, et chaque <script> inline du dist autorisé par son hash
H=$(curl -sI -A "$UA" -H 'Accept: text/html' "$U/jeu.html" | tr -d '\r')
grep -qi '^x-frame-options: SAMEORIGIN' <<<"$H" && grep -qi '^referrer-policy: same-origin' <<<"$H" || fail "X-Frame-Options/Referrer-Policy absents"
CSP=$(grep -i '^content-security-policy:' <<<"$H") || fail "CSP absente"
python3 - "$CSP" vitrine/dist/*.html <<'PY' || fail "script inline du dist non couvert par la CSP (recalculer le hash dans site/.htaccess)"
import sys, re, hashlib, base64
csp = sys.argv[1]
for f in sys.argv[2:]:
    for s in re.findall(r'<script>(.*?)</script>', open(f, encoding='utf-8').read(), re.S):
        h = "'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'"
        if h not in csp: print(f, h); sys.exit(1)
PY
# og: image de partage servie en PNG + balise og:image sur les 9 pages (?html=1 force le HTML)
OG=$(curl -s -o /dev/null -w '%{http_code} %{content_type} %{size_download}' "$U/og-image.png")
case "$OG" in "200 image/png "[1-9]*) ;; *) fail "og-image.png ($OG)";; esac
for p in '' jeu.html quiz.html boutique.html a-propos.html mentions-legales.html jury.html traversee.html cyber.html; do
  curl -sf -A curl "$U/$p?html=1" | grep -q 'property="og:image" content="[^"]*og-image\.png' || fail "og:image absent de /$p"
done
# jury.html : les commandes affichées tiennent leur promesse (403 réponses, 410 score manuel, curl en texte)
grep -q 'data/\.reponses\.json' vitrine/dist/jury.html && grep -q 'api/score\.php' vitrine/dist/jury.html || fail "jury.html ne montre plus les commandes testées ici"
curl -s -o /dev/null -w '%{http_code}' "$U/data/.reponses.json" | grep -qx 403 || fail "jury : .reponses.json ≠ 403"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$U/api/score.php" -H 'Content-Type: application/json' -d '{"pseudo":"jury","time":1}')
[ "$CODE" = 410 ] || fail "jury : POST api/score.php ≠ 410 ($CODE)"
curl -s "$U/quiz.html" | grep -qi '<html' && fail "jury : curl quiz.html rend du HTML (cli.php attendu)"
# garde-fou RewriteRule .htaccess : traversee/jury rendus en texte par cli.php pour curl
for pc in 'traversee.html:Pause en famille' 'jury.html:reponses.json'; do
  T=$(curl -s -A curl "$U/${pc%%:*}")
  grep -qiF '<html' <<<"$T" && fail "curl ${pc%%:*} rend du HTML (RewriteRule cli.php ?)"
  grep -qF "${pc#*:}" <<<"$T" || fail "curl ${pc%%:*} sans « ${pc#*:} »"
done
curl -s -A Discordbot -H 'Accept: */*' "$U/" | grep -q 'og:image' || fail "robots de partage sans og:image"
# curl-moi ça : chemins propres (texte, 0 <html), quiz/N, POST lisible (réponse invalide → 400, état intact), anti-rejeu privé
for pc in 'quiz:Question 1/' 'quiz/2:curl -s -d reponse=b' 'boutique:Marque' 'equipe:Journal de nuit' 'jeu:Tableau des scores' 'defis:défis' 'joueurs:Classement XP'; do
  T=$(curl -s -A curl "$U/${pc%%:*}?couleur=0")
  grep -qiF '<html' <<<"$T" && fail "curl /${pc%%:*} rend du HTML"
  grep -qF "${pc#*:}" <<<"$T" || fail "curl /${pc%%:*} sans « ${pc#*:} »"
done
curl -s -A curl "$U/quiz" | grep -q $'\e\[' || fail "curl /quiz sans couleurs ANSI"
CODE=$(curl -s -o /tmp/ndi-t.txt -w '%{http_code}' -d reponse=zz "$U/quiz/2")
[ "$CODE" = 400 ] && grep -qF 'Réponse illisible' /tmp/ndi-t.txt || fail "POST /quiz/2 invalide ($CODE)"
curl -s -o /dev/null -w '%{http_code}' "$U/data/.terminal-rl.json" | grep -qx 403 || fail ".terminal-rl.json accessible"
curl -s -o /dev/null -w '%{http_code} %{redirect_url}' -A "$UA" -H 'Accept: text/html' "$U/quiz" | grep -q '^302 .*quiz\.html' || fail "navigateur /quiz sans redirection vers quiz.html"
rm -f /tmp/ndi-t.txt
# Getlink : sw.js servi en JavaScript, avec la VERSION du build (≠ backup sauf build identique → même empreinte)
SWH=$(curl -s -o /tmp/ndi-sw.js -w '%{http_code} %{content_type}' "$U/sw.js")
case "$SWH" in "200 "*javascript*) ;; *) fail "sw.js ($SWH)";; esac
SWV=$(grep -o "$SWV_RE" /tmp/ndi-sw.js | head -1)
[ -n "$SWV" ] || fail "sw.js servi sans « const VERSION = '<12 hex>' »"
[ "$SWV" = "$SWV_NEW" ] || fail "sw.js servi ($SWV) ≠ dist ($SWV_NEW) : cache non renouvelé"
if [ "$SWV" = "$SWV_OLD" ]; then echo "sw.js : version inchangée ${SWV#*= } (contenu pré-caché identique au backup)"
else echo "sw.js : cache renouvelé ${SWV_OLD#*= } → ${SWV#*= }"; fi
# espace joueur : pages, API d'état, fichier des comptes privé, échec de connexion générique
for p in connexion.html espace.html; do
  curl -sf -A "$UA" -H 'Accept: text/html' "$U/$p" | grep -q 'joueur.*\.css\|joueur-' || fail "$p absente ou sans styles"
done
# garde-fou RewriteRule .htaccess : connexion/espace rendus en texte par cli.php pour curl (rubrique joueurs)
for p in connexion.html espace.html; do
  T=$(curl -s -A curl "$U/$p")
  grep -qiF '<html' <<<"$T" && fail "curl $p rend du HTML (RewriteRule cli.php ?)"
  grep -qF 'Créer un compte' <<<"$T" || fail "curl $p sans « Créer un compte »"
done
curl -s "$U/api/joueur.php" | python3 -c 'import json,sys; d=json.load(sys.stdin); assert d["ok"] and d["connecte"] is False and [n["seuil"] for n in d["niveaux"]]==[0,100,250,500,900,1400]' || fail "api/joueur.php etat (JSON)"
curl -s -o /dev/null -w '%{http_code}' "$U/data/.joueurs.json" | grep -q 403 || fail ".joueurs.json accessible"
CODE=$(curl -s -o /tmp/ndi-j.json -w '%{http_code}' -X POST "$U/api/joueur.php" -H 'Content-Type: application/json' -d "{\"action\":\"connexion\",\"pseudo\":\"smoke-$TS\",\"mdp\":\"pas-le-bon\"}")
[ "$CODE" = 401 ] && grep -q '"ok":false' /tmp/ndi-j.json || fail "api/joueur.php connexion ($CODE)"
rm -f /tmp/ndi-sw.js /tmp/ndi-j.json /tmp/ndi-v.json /tmp/ndi-smoke.html /tmp/ndi-build.log
echo "SMOKE OK — v2 en ligne : $U ($(TZ=Europe/Paris date '+%H:%M'))"
echo "=== $TS OK ==="
