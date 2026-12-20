import { defineConfig } from 'astro/config';

// SITE_URL et BASE_PATH sont fournis par le workflow GitHub Pages.
// Exemple projet : SITE_URL=https://<user>.github.io BASE_PATH=/pays-gavot-website
// Domaine perso ou <user>.github.io : BASE_PATH vide.
export default defineConfig({
  site: process.env.SITE_URL ?? 'http://localhost:4321',
  base: process.env.BASE_PATH ?? '/',
  outDir: 'dist',
  // Un fichier par page (contact.html, 68+presentation-du-groupe.html) pour garder les URLs d'origine.
  build: { format: 'file' },
  trailingSlash: 'never',
});
