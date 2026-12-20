#!/usr/bin/env bash
# Copie les assets statiques utiles de crawl/ vers public/ (sans HTML, CKEditor, Highslide ni fichiers parasites).
# crawl/ reste en lecture seule ; public/ est ensuite servi tel quel par Astro.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d crawl/css ] || { echo "crawl/ vide : lancez ./scripts/mirror.sh"; exit 1; }

mkdir -p public
rsync -a --delete \
  --exclude='*.html' --exclude='*.php' --exclude='robots.txt' \
  --exclude='ckeditor/' --exclude='highslide/' --exclude='hackpng.js' \
  --exclude='*\?*' --exclude='site.js' \
  crawl/css crawl/img crawl/js crawl/fonts crawl/uploaded public/

# (public/js/site.js est écrit à la main : exclu de la synchronisation, donc jamais supprimé par --delete)
# color.php est un CSS généré côté serveur : on le fige sous un nom statique
cp crawl/css/color.php.css public/css/color.css
rm -f public/css/color.php.css

echo "public/ : $(du -sh public | cut -f1)"
