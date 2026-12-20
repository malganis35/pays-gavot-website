#!/usr/bin/env bash
# Miroir brut du site dans crawl/ (lecture seule ensuite).
# Respecte robots.txt : crawl-delay 10 s, pas de ?m= / ?a=. Durée : plusieurs dizaines de minutes.
# Usage : WAIT=10 ./scripts/mirror.sh
set -euo pipefail
cd "$(dirname "$0")/.."
BASE="https://gap-pays-gavot.asso-web.com"
WAIT="${WAIT:-10}"

[ -f inventory/urls.txt ] || ./scripts/inventory.sh

mkdir -p crawl
cd crawl
# -x : conserve l'arborescence ; -p : CSS/JS/images ; pas de -k pour garder les liens d'origine intacts
wget -x -nH -p -nc -E --restrict-file-names=unix \
  --wait="$WAIT" --random-wait \
  --user-agent="pays-gavot-migration" \
  --domains=gap-pays-gavot.asso-web.com \
  -i ../inventory/urls.txt

# Médias non référencés par le HTML des galeries (originaux) : récupérés via les liens href des pages
echo "Miroir terminé. Taille :"
du -sh .
