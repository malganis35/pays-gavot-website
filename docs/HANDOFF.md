# Passation de session : migration du site Pays Gavot

Document de reprise pour une nouvelle session Claude Code. À lire avec `CLAUDE.md` (règles et décisions).
État au 20/12/2026.

## Objectif
Reproduire https://gap-pays-gavot.asso-web.com/ (CMS asso-web, PHP) en **site statique Astro déployable sur GitHub Pages**,
avec les mêmes URLs et un rendu fidèle. Mandat de l'association confirmé par l'utilisateur.

## Décisions prises (ne pas rediscuter)
| Sujet | Décision |
|---|---|
| Stack | Astro (sortie statique, `build.format: 'file'`), Pagefind pour la recherche |
| Design | Copie fidèle du CSS/HTML d'origine nettoyé |
| Dynamique | Services tiers gratuits : contact = Formspree ou Web3Forms (choix à faire), recherche = Pagefind |
| Forum, connexion, « Espace membre », « Dernières modifications » | Supprimés (le forum répond 404 à la source) |
| Médias (181 Mo+) | **Jamais dans git.** Hébergés sur **Cloudflare R2** (mise en place plus tard). `public/uploaded/` est ignoré par git |
| Git | Commits conventionnels, **unitaires et logiques** (pas de mass commits), aucun élément lourd, pas de `git push` sans demande |
| Google Drive | Écarté comme hébergeur de médias (liens instables). Acceptable comme **sauvegarde froide** seulement |

## Ce qui est fait
- **Harnais** : `CLAUDE.md`, `.claude/settings.json` (permissions, `crawl/` protégé en écriture), `.claude/launch.json` (preview Astro port 4321), scripts, workflow GitHub Pages.
- **Miroir** de l'ancien site dans `crawl/` (205 Mo, ignoré par git) : 128 URLs de l'inventaire + 14 pages de liste paginées + 3 pages liées absentes du sitemap, tous les assets. Reprenable (`wget -nc`).
- **Extraction** (`scripts/extract-site.mjs`) : 147 pages → `src/content/pages/*.json`, plus `src/data/site.json` (onglets, menu latéral, colonne de droite).
- **Site Astro** : layout fidèle (`src/layouts/BaseLayout.astro`), route unique `src/pages/[...slug].astro`, flux `rss.xml`, galeries Fancybox (Highslide remplacé), helpers de base path (`src/lib/base.ts`).
- **Liens morts d'origine** corrigés via `scripts/link-fixes.json`. Vérification : `check-links.mjs` = **0 lien cassé sur 15 438**, `compare-urls.sh` = **0 URL manquante**.
- **Recherche Pagefind** : build `astro build && pagefind`, page `/rechercher.html`, champ dans la colonne de droite, titres propres à chaque page. Testé : « pastorale » donne 21 résultats.

## Non committé au moment de la passation
La recherche Pagefind est écrite mais **pas committée** :
`package.json` (script build), `.github/workflows/deploy.yml` (étape pagefind retirée), `scripts/extract-site.mjs` (champ `heading`),
`src/layouts/BaseLayout.astro`, `src/pages/[...slug].astro`, `src/pages/rechercher.astro` (nouveau) et les ~145 `src/content/pages/*.json` (champ `heading` ajouté).
→ Vérifier `git status`, puis committer en commits séparés (build/ci, scripts, layout, page de recherche, contenu).

## Reconstruire de zéro
```bash
./scripts/inventory.sh      # URLs depuis sitemap.xml (forum exclu)
./scripts/mirror.sh         # miroir dans crawl/ (long : crawl-delay 10 s pour les pages)
./scripts/sync-public.sh    # crawl/ -> public/ (assets, jamais site.js)
node scripts/extract-site.mjs
npm run build               # astro build + index Pagefind
./scripts/compare-urls.sh dist
node scripts/check-links.mjs dist
npm run preview             # http://localhost:4321
```
Prérequis machine : `wget` (installé via Homebrew), Node, Python 3.

## Prochaines étapes (par ordre)
1. **Committer la recherche** (voir ci-dessus).
2. **Calendrier** de la colonne de droite (absent) : navigation par mois côté client à partir d'un JSON d'événements (dates dans `evenement-*.json`, format « Le 20/12/2026 de 14h30… »). L'ancien site utilisait `?m=&a=` (interdit par robots.txt, non migré).
3. **Formulaire de contact** : choisir Formspree ou Web3Forms, définir `PUBLIC_CONTACT_ENDPOINT` (le formulaire est déjà nettoyé : plus d'Altcha ni de PHP ; action vide tant que la variable manque). Ajouter un message de confirmation.
4. **Médias sur Cloudflare R2** : ajouter `MEDIA_BASE_URL` pour réécrire `/uploaded/…` au build ; garder `public/uploaded/` pour le dev local. **Piège CI** : `public/uploaded/` n'existe pas sur GitHub, donc `check-links.mjs` (qui cherche aussi dans `public/`) échouerait : l'adapter pour ignorer `/uploaded/` quand `MEDIA_BASE_URL` est défini.
5. **Sauvegarder `crawl/`** (et `public/uploaded/`) hors du poste, par exemple sur Google Drive : ils ne sont pas dans git et le site d'origine peut fermer.
6. **Déploiement GitHub Pages** : définir `SITE_URL` et `BASE_PATH` dans le workflow (vide pour un domaine perso ou `<user>.github.io`), activer Pages (source : GitHub Actions), tester le workflow. Prévoir un domaine et des redirections si l'ancien site ferme.
7. **Revue des photos de personnes** (enfants, danseurs) : signaler à l'utilisateur, ne rien retirer sans son accord (règle 8 de `CLAUDE.md`).
8. **Finitions** : police `CaviarDreams` introuvable (403 sur le CDN, trouver un équivalent libre), pied de page simplifié (compteur de visites et lien asso-web retirés), comparaison visuelle page par page avec l'original, rendu mobile, accessibilité, `<title>` identique sur toutes les pages à l'origine (envisager « Titre - Site »).
9. **Contenus à décider avec l'association** : le bulletin d'abonnement et les textes du CD du Semenaire (`.doc`) n'existent plus ; les phrases « cliquez ici » restent sans lien sur les pages `76+abonnement-au-semenaire` et `79+cd`. Les images `2012-reunion-semenaire` et `cd semenaire` ont été retirées.

## Pièges connus
- `crawl/` est protégé : les outils Edit/Write et `rm` y sont refusés. Pour le modifier, relancer `mirror.sh`.
- Fichiers parasites dans `crawl/` à supprimer à la main (sans effet sur le site) : `js/highslide/graphics/zoomin.cur.html`, `30+lou-semenaire.html` (copie de l'accueil issue d'une redirection ; l'extracteur l'ignore).
- `sync-public.sh` utilise `rsync --delete` : `public/js/site.js` (écrit à la main) est exclu, ne pas l'ajouter au miroir.
- wget enregistre les noms décodés (`Poésie`) ; les URLs du HTML sont encodées (`Po%C3%A9sie`) : toujours `unquote` avant de tester l'existence d'un fichier.
- Le `?` des pages de liste (`galerie.php?page=2`) devient `galerie-page-2.html` ; `?page=1` renvoie à la page de base.
- Le premier lancement de l'URL `30+lou-semenaire.html` redirige (302) vers l'accueil : le miroir utilise `--max-redirect=0` pour les pages liées.
- Les « Événements » de la colonne de droite sont un instantané (20/12/2026).
- Le serveur d'origine a parfois répondu 403 de façon transitoire à `curl` : réessayer avant de conclure à une absence.

## Prompt de démarrage conseillé pour la nouvelle session
> Lis `CLAUDE.md` puis `docs/HANDOFF.md`. Vérifie `git status` et committe en commits conventionnels unitaires ce qui concerne la recherche Pagefind. Ensuite, reprends à l'étape 2 (calendrier). Ne commite aucun fichier lourd et ne pousse rien sans me le demander.
