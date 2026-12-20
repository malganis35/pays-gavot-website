// Préfixe les URLs racine-relatives avec la base du site (utile pour GitHub Pages en sous-dossier).
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** "/css/x.css" -> "<base>/css/x.css". Laisse intactes les URLs absolues, ancres et mailto. */
export function url(path: string | null | undefined): string {
  if (!path) return '';
  return path.startsWith('/') && !path.startsWith('//') ? base + path : path;
}

/** Réécrit les src/href racine-relatifs d'un fragment HTML. */
export function withBase(html: string): string {
  if (!base) return html;
  return html.replace(/(\s(?:src|href)=")\/(?!\/)/gi, `$1${base}/`);
}
