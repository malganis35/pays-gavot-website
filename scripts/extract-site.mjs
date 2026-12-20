#!/usr/bin/env node
// Extrait de crawl/ les données du site pour Astro (le miroir n'est jamais modifié).
//   src/data/site.json            : menu latéral, événements, actualités, galerie (colonne de droite)
//   src/content/pages/<nom>.json  : titre, méta et contenu d'une page
// Usage : node scripts/extract-site.mjs [fichier.html ...]   (défaut : index.html)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename } from 'node:path';
import * as cheerio from 'cheerio';

const CRAWL = 'crawl';
const ORIGIN = /https?:\/\/gap-pays-gavot\.asso-web\.com/g;

// Normalise une URL du site d'origine vers un chemin statique racine-relatif.
function fixUrl(u) {
  if (!u) return u;
  let v = u.replace(ORIGIN, '').replace(/^\/(\.\.\/)+/, '/');
  if (v && !/^([a-z]+:|\/\/|#|\/|\?)/i.test(v)) v = '/' + v; // relatif -> racine
  return v
    .replace(/^\/rss\.php$/, '/rss.xml')
    .replace(/^\/(contact|evenement|galerie|rechercher)\.php/, '/$1.html')
    .replace(/^\/index\.php$/, '/');
}

// Réécrit src/href d'un fragment HTML.
function fixHtml($, root) {
  root.find('[src]').each((_, el) => $(el).attr('src', fixUrl($(el).attr('src'))));
  root.find('[href]').each((_, el) => $(el).attr('href', fixUrl($(el).attr('href'))));
}

const files = process.argv.slice(2).length ? process.argv.slice(2) : ['index.html'];
mkdirSync('src/data', { recursive: true });
mkdirSync('src/content/pages', { recursive: true });

let site = null;

for (const file of files) {
  const $ = cheerio.load(readFileSync(`${CRAWL}/${file}`, 'utf8'), { decodeEntities: false });

  const posts = $('#content .post').map((_, p) => {
    const $p = $(p);
    const entry = $p.find('.entry-content').first();
    fixHtml($, entry);
    const a = $p.find('.meta h2 a').first();
    return {
      title: $p.find('.meta h2').first().text().trim(),
      titleHref: a.length ? fixUrl(a.attr('href')) : null,
      html: entry.html()?.trim() ?? '',
      date: $p.find('.date').first().text().replace(/\s+/g, ' ').trim() || null,
    };
  }).get();

  const meta = (n) => $(`meta[name="${n}"]`).attr('content') ?? '';
  const page = {
    source: file,
    title: $('title').text().trim(),
    description: meta('description'),
    keywords: meta('keywords'),
    active: $('#onglet li.active a').attr('href') ?? null,
    posts,
  };
  writeFileSync(`src/content/pages/${basename(file, '.html')}.json`, JSON.stringify(page, null, 2) + '\n');
  console.log(`page ${file}: ${posts.length} bloc(s) de contenu`);

  // Données communes (identiques sur toutes les pages) : lues une seule fois, depuis la première page.
  if (!site) {
    const [side1, side2] = $('.sidebar').toArray().map((e) => $(e));
    const boxByTitle = (side, t) =>
      side.find('.box').filter((_, b) => $(b).find('h3').first().text().trim() === t).first();
    const links = (box) =>
      box.find('li a').map((_, a) => ({ href: fixUrl($(a).attr('href')), label: $(a).text().trim() })).get();

    const gal = boxByTitle(side1, 'Galerie photo');
    site = {
      logo: fixUrl($('#header .text-box .image img').attr('src')),
      siteTitle: $('#header h1').text().trim(),
      nav: $('#onglet > li > a').map((_, a) => ({ href: fixUrl($(a).attr('href')), label: $(a).text().trim() })).get(),
      events: links(boxByTitle(side1, 'Evénements')),
      news: links(boxByTitle(side1, 'Actualités')),
      gallery: gal.find('div.photo').map((_, d) => {
        const $d = $(d);
        return {
          href: fixUrl($d.find('a').first().attr('href')),
          img: fixUrl($d.find('img').attr('src')),
          label: $d.next('p').text().trim(),
        };
      }).get(),
      // Menu latéral : groupes repliables (titre h1_head + liste)
      menu: side2.find('.box .title.h1_head').map((_, t) => {
        const $t = $(t);
        return {
          title: $t.find('h3').text().trim(),
          open: !$t.hasClass('slidable'),
          items: $t.next('.entry-content').find('li a')
            .map((_, a) => ({ href: fixUrl($(a).attr('href')), label: $(a).text().trim() })).get(),
        };
      }).get(),
      footer: { facebook: 'https://www.facebook.com/paysgavotgap' },
    };
    writeFileSync('src/data/site.json', JSON.stringify(site, null, 2) + '\n');
    console.log(`site.json: ${site.menu.length} groupes de menu, ${site.nav.length} onglets`);
  }
}
