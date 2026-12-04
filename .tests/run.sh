#!/usr/bin/env bash
# suites de la lane frise : ports isolés (copies .t-*.mjs), séquentiel, 1 reprise si Chromium ne démarre pas
cd /home/ubuntu/ndi-lanes/frise/vitrine
L=/home/ubuntu/ndi-lanes/frise/.tests
# sémaphore machine (wrapper chrome-headless-shell : 2 navigateurs headless max) :
# on attend qu'un créneau soit libre avant de lancer, sans jamais le garder
creneau() { until flock -n /tmp/ndi-test-browser.A.lock true || flock -n /tmp/ndi-test-browser.B.lock true; do sleep 3; done; }
lancer() { # nom commande...
  local n=$1; shift
  for essai in 1 2 3 4 5 6; do
    creneau
    timeout 1800 "$@" > $L/$n.log 2>&1; rc=$?
    grep -q "browserType.launch: Timeout" $L/$n.log && [ $essai -lt 6 ] && { echo "$n : créneau navigateur pris, reprise $essai" >> $L/resume.txt; continue; }
    break
  done
  echo "$n exit $rc :: $(grep -v '^\s*$' $L/$n.log | tail -1 | cut -c1-200)" >> $L/resume.txt
}
[ "${1:-}" = "--suite" ] || : > $L/resume.txt
export NODE_OPTIONS="--import=$L/lent.mjs"
./banc.sh --preparer > /dev/null
php -d sys_temp_dir=$PWD/.banc/tmp -S 127.0.0.1:8397 -t .banc > $L/banc.log 2>&1 & B=$!
sleep 1
if [ "${1:-}" != "--suite" ]; then
lancer traversee node test-traversee.mjs http://127.0.0.1:8397/ndi2026/
lancer nav node test-nav-mobile.mjs http://127.0.0.1:8397/ndi2026/
fi
kill $B
lancer test node .t-joueur.mjs
lancer robustesse node .t-robustesse.mjs
lancer images node .t-images.mjs
lancer i18n node .t-i18n.mjs
lancer 3d node .t-3d.mjs
lancer csp node .t-csp.mjs
echo FIN >> $L/resume.txt
