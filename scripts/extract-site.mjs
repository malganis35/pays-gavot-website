#!/usr/bin/env node
// Extrait de crawl/ les données du site pour Astro (le miroir n'est jamais modifié).
//   src/data/site.json            : onglets, menu latéral, événements, actualités, galerie (colonne de droite)
//   src/content/pages/<nom>.json  : titre, méta et contenu HTML de chaque page
// Usage : node scripts/extract-site.mjs [fichier ...]   (défaut : toutes les pages de crawl/)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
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
    .replace(/^\/(contact|evenement|evenement-passe|galerie|rechercher)\.php/, '/$1.html')
    .replace(/^\/index\.php$/, '/')
    // Pages de liste paginées/filtrées : une page statique par valeur (galerie.php?page=2 -> galerie-page-2.html)
    .replace(/^\/(galerie|evenement-passe|evenement)\.html\?page=1$/, '/$1.html') // 1re page = page de base
    .replace(/^\/(galerie|evenement-passe|evenement)\.html\?(page|annee)=(\d+)$/, '/$1-$2-$3.html');
}

// Réécrit src/href d'un fragment HTML.
function fixHtml($, root) {
  root.find('[src]').each((_, el) => $(el).attr('src', fixUrl($(el).attr('src'))));
  root.find('[href]').each((_, el) => $(el).attr('href', fixUrl($(el).attr('href'))));
}

// Nettoie le contenu : plus de scripts, pubs ni gestionnaires inline ; Highslide -> Fancybox.
function cleanContent($, root) {
  root.find('script, ins.adsbygoogle, altcha-widget').remove();
  root.find('a.highslide').each((_, a) => {
    $(a).removeAttr('onclick').removeClass('highslide').addClass('fancybox').attr('rel', 'gallery');
  });
  root.find('img.highslide').removeClass('highslide');
  root.find('[onclick]').removeAttr('onclick');
}

// Liens morts du site d'origine : réécrits, images retirées ou liens retirés (texte conservé). Voir link-fixes.json.
const FIXES = JSON.parse(readFileSync(new URL('./link-fixes.json', import.meta.url), 'utf8'));
function applyLinkFixes($, root) {
  root.find('[href],[src]').each((_, el) => {
    for (const attr of ['href', 'src']) {
      const v = $(el).attr(attr);
      if (v && FIXES.rewrite[v]) $(el).attr(attr, FIXES.rewrite[v]);
    }
  });
  root.find('img').filter((_, el) => FIXES.removeImages.includes($(el).attr('src'))).remove();
  root.find('a').filter((_, el) => FIXES.unlink.includes($(el).attr('href'))).each((_, el) => {
    $(el).replaceWith($(el).contents());
  });
}

// Nom de sortie : "68+presentation-du-groupe.html" -> "68+presentation-du-groupe", "contact.php" -> "contact",
// "galerie.php?page=2" -> "galerie-page-2"
const outName = (file) => file.replace(/\.(html|php)\?(page|annee)=(\d+)$/, '-$2-$3').replace(/\.(html|php)$/, '');

const args = process.argv.slice(2);
const files = args.length
  ? args
  : readdirSync(CRAWL).filter((f) => /\.(html|php)(\?(page|annee)=\d+)?$/.test(f) && f !== 'rss.php');

mkdirSync('src/data', { recursive: true });
mkdirSync('src/content/pages', { recursive: true });
if (!args.length) {
  for (const f of readdirSync('src/content/pages')) rmSync(`src/content/pages/${f}`);
}

let site = null;
const stats = {};

// Un lien mort du site d'origine redirige (302) vers l'accueil : wget en a gardé une copie de l'accueil.
// On ignore toute page dont le contenu est identique à celui de l'accueil.
const homeHtml = (() => {
  const $h = cheerio.load(readFileSync(`${CRAWL}/index.html`, 'utf8'), { decodeEntities: false });
  return $h('#content').html()?.trim();
})();

for (const file of files) {
  const $ = cheerio.load(readFileSync(`${CRAWL}/${file}`, 'utf8'), { decodeEntities: false });
  const content = $('#content');
  if (!content.length) { console.warn(`ignoré (pas de #content) : ${file}`); continue; }

  if (file !== 'index.html' && content.html()?.trim() === homeHtml) {
    console.warn(`ignoré (copie de l'accueil : redirection d'un lien mort) : ${file}`);
    continue;
  }
  cleanContent($, content);
  fixHtml($, content);
  applyLinkFixes($, content);

  const meta = (n) => $(`meta[name="${n}"]`).attr('content') ?? '';
  const name = outName(file);
  const page = {
    source: file,
    path: name,
    title: $('title').text().trim(),
    // Titre propre à la page (le <title> d'origine est identique partout) : utilisé par la recherche
    heading: (content.find('h1').first().text() || content.find('.meta h2').first().text() || content.find('h2').first().text()).replace(/\s+/g, ' ').trim(),
    description: meta('description'),
    keywords: meta('keywords'),
    active: fixUrl($('#onglet li.active a').attr('href') ?? '') || null,
    html: content.html().trim(),
  };
  writeFileSync(`src/content/pages/${name}.json`, JSON.stringify(page, null, 2) + '\n');
  const type = /^\d+\+/.test(file) ? 'article' : file.split(/[-.?]/)[0];
  stats[type] = (stats[type] ?? 0) + 1;

  // Données communes (identiques sur toutes les pages) : lues une seule fois, depuis l'accueil.
  if (!site && file === 'index.html') {
    const [side1, side2] = $('.sidebar').toArray().map((e) => $(e));
    const boxByTitle = (side, t) =>
      side.find('.box').filter((_, b) => $(b).find('h3').first().text().trim() === t).first();
    const links = (box) =>
      box.find('li a').map((_, a) => ({ href: fixUrl($(a).attr('href')), label: $(a).text().trim() })).get();

    site = {
      logo: fixUrl($('#header .text-box .image img').attr('src')),
      siteTitle: $('#header h1').text().trim(),
      nav: $('#onglet > li > a').map((_, a) => ({ href: fixUrl($(a).attr('href')), label: $(a).text().trim() })).get(),
      events: links(boxByTitle(side1, 'Evénements')),
      news: links(boxByTitle(side1, 'Actualités')),
      gallery: boxByTitle(side1, 'Galerie photo').find('div.photo').map((_, d) => {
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
  }
}

console.log('pages extraites :', stats, '| total', Object.values(stats).reduce((a, b) => a + b, 0));
if (site) console.log(`site.json : ${site.menu.length} groupes de menu, ${site.nav.length} onglets`);
