// Préfixe les URLs racine-relatives avec la base du site (utile pour GitHub Pages en sous-dossier)
// et redirige les médias (/uploaded/…) vers l'hébergement externe (Cloudflare R2) quand MEDIA_BASE_URL est défini.
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
// URL publique des médias, sans slash final. Vide : les médias restent servis par le site (public/uploaded/).
const media = (process.env.MEDIA_BASE_URL ?? import.meta.env.MEDIA_BASE_URL ?? '').replace(/\/$/, '');

/** "/css/x.css" -> "<base>/css/x.css". Laisse intactes les URLs absolues, ancres et mailto. */
export function url(path: string | null | undefined): string {
  if (!path) return '';
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  if (media && path.startsWith('/uploaded/')) return media + path;
  return base + path;
}

/** Réécrit les src/href racine-relatifs d'un fragment HTML. */
export function withBase(html: string): string {
  if (!base && !media) return html;
  return html.replace(/(\s(?:src|href)=")\/(?!\/)([^"]*)/gi, (_m, attr: string, rest: string) =>
    media && rest.startsWith('uploaded/') ? `${attr}${media}/${rest}` : `${attr}${base}/${rest}`,
  );
}
