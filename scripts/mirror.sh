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
BASE="https://gap-pays-gavot.asso-web.com"
UA="pays-gavot-migration"

[ -f inventory/urls.txt ] || ./scripts/inventory.sh
mkdir -p crawl logs

echo "== Étape 1 : pages (délai ${PAGE_WAIT}s) =="
(cd crawl && wget -x -nH -nc --restrict-file-names=unix \
  --wait="$PAGE_WAIT" --random-wait --user-agent="$UA" \
  --domains=gap-pays-gavot.asso-web.com \
  -o ../logs/mirror-pages.log -i ../inventory/urls.txt) || echo "wget pages : code $? (erreurs 404 possibles, voir logs/mirror-pages.log)"

# Pages de liste paginées/filtrées (?page=N, ?annee=AAAA) : absentes du sitemap, ni interdites par robots.txt.
# Deux tours : une page de liste peut en révéler d'autres.
echo "== Pages de liste (délai ${PAGE_WAIT}s) =="
for round in 1 2; do
  grep -ohE 'href="/?(galerie|evenement-passe|evenement)\.php\?(page|annee)=[0-9]+"' crawl/*.php* crawl/*.html 2>/dev/null \
    | sed -E 's#href="/?##; s#"$##' | sort -u | sed "s#^#$BASE/#" > "logs/list-pages$round.txt"
  [ -s "logs/list-pages$round.txt" ] || break
  (cd crawl && wget -x -nH -nc --restrict-file-names=unix --wait="$PAGE_WAIT" --random-wait \
    --user-agent="$UA" --domains=gap-pays-gavot.asso-web.com \
    -o "../logs/mirror-lists$round.log" -i "../logs/list-pages$round.txt") || echo "wget listes : code $?"
done

# Pages liées mais absentes du sitemap (ex. galerie-38-…, actualite-41-…) : on les récupère si elles existent.
echo "== Pages liées non listées (délai ${PAGE_WAIT}s) =="
for round in 1 2; do
  grep -ohE 'href="(https?://gap-pays-gavot\.asso-web\.com)?/?((galerie|actualite|evenement)-[0-9]+-[^"?]*|[0-9]+\+[^"?]*)\.html"' crawl/*.php* crawl/*.html 2>/dev/null \
    | sed -E 's#href="(https?://gap-pays-gavot\.asso-web\.com)?/?##; s#"$##' | sort -u \
    | while IFS= read -r f; do [ -f "crawl/$f" ] || echo "$BASE/$f"; done > "logs/linked-pages$round.txt"
  [ -s "logs/linked-pages$round.txt" ] || break
  # --max-redirect=0 : un lien mort redirige vers l'accueil (302), ne pas en sauvegarder une copie
  (cd crawl && wget -x -nH -nc --restrict-file-names=unix --wait="$PAGE_WAIT" --random-wait --max-redirect=0 \
    --user-agent="$UA" --domains=gap-pays-gavot.asso-web.com \
    -o "../logs/mirror-linked$round.log" -i "../logs/linked-pages$round.txt") || echo "wget pages liées : code $? (404/redirections = liens morts d'origine)"
done

# Polices : servies par le CDN static.asso-web.com/201/fonts/ (404 sur le domaine du site)
echo "== Polices (CDN static) =="
grep -ohE 'fonts/[A-Za-z0-9_.-]+\.(ttf|otf|woff2?)' crawl/css/fonts.css | sort -u > logs/fonts.txt
mkdir -p crawl/fonts
while IFS= read -r f; do
  [ -f "crawl/$f" ] || curl -fsSL -A "$UA" -o "crawl/$f" "https://static.asso-web.com/201/$f" \
    || { rm -f "crawl/$f"; echo "police introuvable : $f"; }
  sleep "$ASSET_WAIT"
done < logs/fonts.txt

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
