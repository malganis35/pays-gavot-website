#!/usr/bin/env bash
# Vérifie que chaque URL de inventory/urls.txt existe dans dist/ (ou le dossier passé en argument).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-dist}"
BASE="https://gap-pays-gavot.asso-web.com"
[ -d "$OUT" ] || { echo "Dossier $OUT introuvable : lancez d'abord le build."; exit 2; }

missing=0
while IFS= read -r url; do
  path="${url#$BASE}"
  path="${path%%\?*}"
  path="${path/#\//}"
  [ -z "$path" ] && path="index.html"
  path="${path/%rss.php/rss.xml}"
  path="${path/%.php/.html}"
  if [ ! -f "$OUT/$path" ]; then
    echo "MANQUANT : $url -> $OUT/$path"
    missing=$((missing + 1))
  fi
done < inventory/urls.txt

echo "URLs manquantes : $missing"
[ "$missing" -eq 0 ]
