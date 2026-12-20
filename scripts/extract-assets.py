#!/usr/bin/env python3
"""Liste les assets (images, CSS, JS, polices, audio, PDF) référencés par le miroir
et pas encore téléchargés. Écrit une URL par ligne sur la sortie standard.

Usage : python3 -I scripts/extract-assets.py [dossier_crawl]
"""
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urljoin, urlparse

BASE = "https://gap-pays-gavot.asso-web.com/"
HOSTS = {"gap-pays-gavot.asso-web.com", "static.asso-web.com"}
EXT = {"css", "js", "jpg", "jpeg", "png", "gif", "svg", "ico", "ttf", "otf",
       "woff", "woff2", "eot", "mp3", "pdf", "cur", "doc", "docx", "xls", "xlsx",
       "ppt", "pptx", "odt", "ods", "zip", "txt"}
SKIP = ("/js/ckeditor/",)  # éditeur d'administration, inutile en statique
# Valeurs entre guillemets doubles OU simples (une apostrophe est valide dans une URL entre guillemets doubles)
REF = re.compile(r"""(?:src|href)\s*=\s*(?:"([^"]+)"|'([^']+)')|url\(\s*["']?([^"')]+)["']?\s*\)""", re.I)

root = Path(sys.argv[1] if len(sys.argv) > 1 else "crawl")
found = set()

for f in root.rglob("*"):
    if not f.is_file() or f.suffix.lower() not in {".html", ".php", ".css"}:
        continue
    page_url = BASE + f.relative_to(root).as_posix()
    text = f.read_text(errors="ignore")
    for m in REF.finditer(text):
        ref = (m.group(1) or m.group(2) or m.group(3)).strip()
        if ref.startswith(("data:", "javascript:", "mailto:", "#")) or '"' in ref:  # '"' : code JS inline
            continue
        u = urlparse(urljoin(page_url, ref))
        if u.netloc not in HOSTS:
            continue
        ext = u.path.rsplit(".", 1)[-1].lower() if "." in u.path.rsplit("/", 1)[-1] else ""
        if ext not in EXT or any(s in u.path for s in SKIP):
            continue
        target = root / unquote(u.path).lstrip("/")  # wget enregistre les noms décodés
        if target.exists():
            continue
        found.add(f"{BASE}{u.path.lstrip('/')}" if u.netloc == "gap-pays-gavot.asso-web.com"
                  else f"https://{u.netloc}{u.path}")

for url in sorted(found):
    print(url)
