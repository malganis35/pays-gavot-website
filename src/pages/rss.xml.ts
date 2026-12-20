// Flux RSS des actualités (équivalent statique de l'ancien rss.php).
import type { APIContext } from 'astro';
import actualite from '../content/pages/actualite-85-infos.json';
import site from '../data/site.json';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function GET(context: APIContext) {
  const root = (context.site?.href ?? 'http://localhost:4321/').replace(/\/$/, '');
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const home = `${root}${base}`;
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0">
  <channel>
    <title>${esc(site.siteTitle)}</title>
    <link>${home}/</link>
    <description>${esc(site.siteTitle)}</description>
    <language>fr</language>
    <item>
      <title>${esc('Infos')}</title>
      <link>${home}/${actualite.path}.html</link>
      <description><![CDATA[${actualite.html.replace(/]]>/g, ']]&gt;')}]]></description>
    </item>
  </channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
