#!/usr/bin/env bash
# Miroir brut du site dans crawl/ (lecture seule ensuite). Reprenable : -nc ignore ce qui existe déjà.
#
# Étape 1 : les pages HTML (inventory/urls.txt), avec le crawl-delay du robots.txt (10 s).
# Étape 2 : les assets (CSS, JS, images, polices, audio) référencés par ces pages, avec un
#           délai court (1 s). Deux passes : la 2e récupère les assets cités par les CSS.
#
# Usage : ./scripts/mirror.sh        (PAGE_WAIT=10 ASSET_WAIT=1 par défaut)
set -euo pipefail
cd "$(dirname "$0")/.."
PAGE_WAIT="${PAGE_WAIT:-10}"
ASSET_WAIT="${ASSET_WAIT:-1}"
UA="pays-gavot-migration"

[ -f inventory/urls.txt ] || ./scripts/inventory.sh
mkdir -p crawl logs

echo "== Étape 1 : pages (délai ${PAGE_WAIT}s) =="
(cd crawl && wget -x -nH -nc --restrict-file-names=unix \
  --wait="$PAGE_WAIT" --random-wait --user-agent="$UA" \
  --domains=gap-pays-gavot.asso-web.com \
  -o ../logs/mirror-pages.log -i ../inventory/urls.txt) || echo "wget pages : code $? (erreurs 404 possibles, voir logs/mirror-pages.log)"

for pass in 1 2; do
  echo "== Étape 2, passe $pass : assets (délai ${ASSET_WAIT}s) =="
  python3 -I scripts/extract-assets.py crawl > "logs/assets-pass$pass.txt"
  n=$(wc -l < "logs/assets-pass$pass.txt" | tr -d ' ')
  echo "$n assets à télécharger"
  [ "$n" -eq 0 ] && break
  (cd crawl && wget -x -nH -nc --restrict-file-names=unix \
    --wait="$ASSET_WAIT" --user-agent="$UA" \
    --domains=gap-pays-gavot.asso-web.com,static.asso-web.com \
    -o "../logs/mirror-assets$pass.log" -i "../logs/assets-pass$pass.txt") \
    || echo "wget assets : code $? (404 possibles, voir logs/mirror-assets$pass.log)"
done

echo "== Bilan =="
echo "Pages HTML/PHP : $(find crawl -maxdepth 1 -type f \( -name '*.html' -o -name '*.php' \) | wc -l | tr -d ' ') / $(wc -l < inventory/urls.txt | tr -d ' ')"
du -sh crawl
