#!/usr/bin/env node
// Vérifie que chaque lien/ressource interne des pages de dist/ pointe vers un fichier existant.
// Usage : node scripts/check-links.mjs [dist]   (médias absents de dist/ : cherchés dans public/)
// Avec MEDIA_BASE_URL (médias sur R2), les liens vers les médias sont absolus : on vérifie qu'aucun /uploaded/ relatif ne reste,
// et, si public/uploaded/ existe (poste local), que chaque média cité existe bien. En CI (pas de public/uploaded/), cette 2e vérification est ignorée.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import * as cheerio from 'cheerio';

const dist = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'dist';
const roots = [dist, 'public'];
const media = (process.env.MEDIA_BASE_URL ?? '').replace(/\/$/, '');
const basePath = (process.env.BASE_PATH ?? '').replace(/\/$/, ''); // ex. /pays-gavot-website (GitHub Pages en sous-dossier)
const haveLocalMedia = existsSync(join('public', 'uploaded'));

const walk = (d) => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

const broken = new Map(); // cible -> pages qui la citent
let checked = 0;

for (const file of walk(dist).filter((f) => f.endsWith('.html'))) {
  const page = '/' + file.slice(dist.length + 1);
  const $ = cheerio.load(readFileSync(file, 'utf8'));
  $('[href],[src]').each((_, el) => {
    let ref = $(el).attr('href') ?? $(el).attr('src');
    let fromMedia = false;
    if (media && ref?.startsWith(media + '/')) {
      fromMedia = true;
      if (!haveLocalMedia) return; // CI : on ne peut pas vérifier l'existence sur R2
      ref = ref.slice(media.length); // média local : vérifié comme un lien interne
    }
    if (!ref || /^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref)) return; // externe, mailto, ancre
    ref = decodeURIComponent(ref.split('#')[0]);
    if (!ref) return;
    if (basePath && (ref === basePath || ref.startsWith(basePath + '/'))) ref = ref.slice(basePath.length) || '/';
    const hasQuery = ref.includes('?');
    const clean = ref.split('?')[0];
    const target = clean.startsWith('/') ? clean : join(dirname(page), clean);
    checked++;
    const t = target.replace(/\/$/, '/index.html') || '/index.html';
    const stray = media && !fromMedia && clean.startsWith('/uploaded/'); // aurait dû pointer vers MEDIA_BASE_URL
    const ok = !stray && roots.some((r) => existsSync(join(r, t)) || existsSync(join(r, t + '.html')));
    if (!ok || hasQuery) {
      const key = hasQuery ? `${ref} (paramètres d'URL)` : ref;
      (broken.get(key) ?? broken.set(key, new Set()).get(key)).add(page);
    }
  });
}

const rows = [...broken].sort((a, b) => b[1].size - a[1].size);
for (const [target, pages] of rows) {
  console.log(`${target}  <- ${pages.size} page(s), ex. ${[...pages][0]}`);
}
console.log(`\n${checked} références internes vérifiées, ${rows.length} cible(s) cassée(s)`);
process.exit(rows.length ? 1 : 0);
