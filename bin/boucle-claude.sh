#!/usr/bin/env bash
# boucle-claude.sh — production continue Claude sur le backlog AUBE (J-0).
# Une mission à la fois (verrou arbre via mission-claude.sh) → build → deploy-pivot.sh
# (smoke+rollback auto) → commit → case cochée. S'arrête : .stop-boucle, 2 échecs
# consécutifs, backlog vide, RAM < 1200 Mo (L27), ou 15h30 Europe/Paris (L1).
set -u
cd "$(dirname "$0")/.."
LOG=~/monitoring/ndi-boucle.log; mkdir -p ~/monitoring
stop(){ echo "$(TZ=Europe/Paris date '+%H:%M:%S') BOUCLE ARRÊT : $*" | tee -a "$LOG"; exit 0; }
log(){ echo "$(TZ=Europe/Paris date '+%H:%M:%S') $*" | tee -a "$LOG"; }

N=0; FAILS=0; CAP=15:30
# Compteur de run persistant : IDs mission uniques d'un lancement à l'autre
# (anomalie 12:06 : ndi-boucle-N réutilisés → « déjà terminée » → cases cochées à vide).
RUNF=~/monitoring/ndi-boucle-run.num
RUN=$( ( flock 9; R=$(( $(cat "$RUNF" 2>/dev/null || echo 0) + 1 )); echo "$R" > "$RUNF"; echo "$R" ) 9>"$RUNF.lock" )
log "démarrage — pid $$ — run r$RUN"
while :; do
  [ -f .stop-boucle ] && stop "fichier .stop-boucle"
  NOW=$(TZ=Europe/Paris date '+%H:%M'); [[ "$NOW" > "$CAP" ]] && stop "plafond horaire $CAP"
  ITEM=$(grep -n '^- \[ \] \*\*' BACKLOG.md | head -1)
  [ -z "$ITEM" ] && stop "backlog vide"
  LIGNE=${ITEM%%:*}; TITRE=$(echo "$ITEM" | sed 's/^[0-9]*:- \[ \] \*\*//; s/\*\*.*//')
  N=$((N+1)); [ $N -gt 12 ] && stop "plafond 12 itérations"
  MEM=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo); [ "$MEM" -lt 1200 ] && { log "RAM ${MEM}Mo < 1200 — pause 300s"; sleep 300; continue; }
  log "itération $N : $TITRE"

  DESC=$(sed -n "${LIGNE}p" BACKLOG.md | sed 's/^- \[ \] \*\*[^*]*\*\* — //')
  B=/tmp/brief-boucle-$N.md
  cat > "$B" <<EOF
# Mission boucle $N : $TITRE

## Contexte
Site AUBE (Nuit de l'Info, J-0, sujet 16h39) : vitrine v2 en prod à la racine aremond.ovh/ndi2026 (projet Vite \`vitrine/\` + backend PHP \`site/\`). Boucle de production continue : une case du backlog à la fois. Lis \`AGENTS.md\` (pivot + charte) et \`.agents/skills/apple-design/SKILL.md\` avant de coder.

## Tâche (case du backlog)
$DESC

## Règles strictes
- Chartre AGENTS.md : palette variables.css UNIQUEMENT, zéro hex hors variables, zéro dépendance externe, IDs JS intouchables, mobile L11, reduced-motion.
- INTERDIT : git (l'orchestrateur committe), /var/www (déploiement = boucle), site/ en écriture (backend lecture seule), /tmp pour artefacts, refonte globale.
- \`npm run build\` en fin (0 erreur) + auto-validation (captures si visuel, node --check, tests fonctionnels si logique).
- À la fin : ajouter AU MAXIMUM 3 nouvelles cases sobres à \`BACKLOG.md\` (section « À faire », format \`- [ ] **titre** — description\`) uniquement si réellement utiles. Ne jamais cocher ta propre case.
- Notice stdout ≤ 8 lignes : fait/restant/risques.

## Critère
Production déployable telle quelle : si la boucle déploie après toi, aucun test ne doit échouer.
EOF
  MID="ndi-boucle-r$RUN-$N"
  [ -e ~/monitoring/missions/$MID.log ] && stop "ID $MID déjà utilisé — refus (collision)"
  log "mission $MID lancée"
  OUT=$(~/bin/mission-claude.sh "$MID" nuit-de-linfo "$B" 2>&1); RC=$?
  printf '%s\n' "$OUT" >> "$LOG"
  grep -q 'déjà terminée' <<<"$OUT" && { RC=99; log "mission $MID « déjà terminée » = ÉCHEC (rien n'a tourné)"; }
  if [ $RC -eq 0 ]; then
    FAILS=0
    if bin/deploy-pivot.sh >> "$LOG" 2>&1; then
      git add -A -- . ':!shots-pivot' ':!brief-*.txt' ':!.stop-boucle'
      git commit -q -m "Boucle r$RUN-$N : $TITRE" 2>/dev/null || true
      sed -i "${LIGNE}s/^- \[ \]/- [x]/" BACKLOG.md
      git add BACKLOG.md && git commit -q -m "Boucle r$RUN-$N : case cochée — $TITRE" 2>/dev/null || true
      log "itération $N OK — déployée+commitée : $TITRE"
    else
      stop "déploiement KO après mission $N — rollback auto fait, inspection requise"
    fi
  else
    FAILS=$((FAILS+1)); log "mission $N rc≠0 (échec consécutif $FAILS)"
    [ $FAILS -ge 2 ] && stop "2 échecs consécutifs"
    sleep 60
  fi
done
