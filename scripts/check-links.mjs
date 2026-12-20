#!/usr/bin/env node
// Vérifie que chaque lien/ressource interne des pages de dist/ pointe vers un fichier existant.
// Usage : node scripts/check-links.mjs [dist] [--media-dir public]   (médias absents de dist/ : cherchés dans public/)
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import * as cheerio from 'cheerio';

const dist = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'dist';
const roots = [dist, 'public'];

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
    if (!ref || /^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref)) return; // externe, mailto, ancre
    ref = decodeURIComponent(ref.split('#')[0]);
    if (!ref) return;
    const hasQuery = ref.includes('?');
    const clean = ref.split('?')[0];
    const target = clean.startsWith('/') ? clean : join(dirname(page), clean);
    checked++;
    const t = target.replace(/\/$/, '/index.html') || '/index.html';
    const ok = roots.some((r) => existsSync(join(r, t)) || existsSync(join(r, t + '.html')));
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
