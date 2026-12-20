#!/usr/bin/env bash
# Construit l'inventaire des URLs depuis sitemap.xml (+ pages fixes connues).
set -euo pipefail
cd "$(dirname "$0")/.."
BASE="https://gap-pays-gavot.asso-web.com"
mkdir -p inventory

curl -fsSL -A "pays-gavot-migration" "$BASE/sitemap.xml" -o inventory/sitemap.xml

{
  grep -oE '<loc>[^<]*' inventory/sitemap.xml | sed 's/<loc>//'
  for p in "" contact.php galerie.php evenement.php rss.php; do echo "$BASE/$p"; done
} | sed -E 's#^(https?://[^/]+)\s*$#\1/#' | tr -d ' ' | grep -v '/forum/' | sort -u > inventory/urls.txt  # le forum répond 404 : non migré

sed -E "s#^$BASE/?##" inventory/urls.txt \
  | sed -E 's/^[0-9]+\+.*/article/; s/^evenement-.*/evenement/; s/^galerie-.*/galerie/; s/^actualite-.*/actualite/; s/^forum\/.*/forum/; s/^$/accueil/; s/.*\.php$/page-php/' \
  | sort | uniq -c | sort -rn > inventory/urls-by-type.txt

echo "URLs : $(wc -l < inventory/urls.txt)"
cat inventory/urls-by-type.txt
