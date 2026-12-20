# Migration du site Pays Gavot vers un site statique (GitHub Pages)

Site source : https://gap-pays-gavot.asso-web.com/ (CMS asso-web.com, PHP).
Site de l'association « Groupe Folklorique Le Pays Gavot » (Gap). Mandat de migration confirmé par l'utilisateur.

## Décisions actées
- **Stack** : Astro, build statique, déploiement GitHub Pages via GitHub Actions.
- **Design** : copie fidèle (réutiliser le CSS/HTML d'origine nettoyé), refonte éventuelle plus tard.
- **Fonctions dynamiques** : services tiers gratuits.
  - Contact : Formspree (choisi). URL du formulaire dans `PUBLIC_CONTACT_ENDPOINT` (variable de dépôt GitHub en CI).
  - Recherche : Pagefind.
  - Forum / connexion / inscription : supprimés, lien Facebook https://www.facebook.com/paysgavotgap.
  - Calendrier `?m=&a=` : pages statiques ou JS à partir d'un JSON d'événements.

## Arborescence
- `crawl/` : miroir brut du site d'origine. **Lecture seule, jamais édité à la main**, ignoré par git, régénérable avec `scripts/mirror.sh`.
- `inventory/` : listes d'URLs (`urls.txt`, `urls-by-type.txt`) produites par `scripts/inventory.sh`. Versionné.
- `scripts/` : outils shell (inventaire, miroir, comparaison d'URLs).
- `src/`, `public/` : projet Astro. `src/content/pages/` et `src/data/` sont générés par `extract-site.mjs` ; `public/uploaded/` est ignoré par git.
- `docs/HANDOFF.md` : passation de session.
- `.github/workflows/deploy.yml` : déploiement Pages.

## Règles
1. **Conserver les URLs d'origine** à l'identique (ex. `/68+presentation-du-groupe.html`, `contact.html` pour `contact.php`). Elles servent au SEO et aux liens externes.
2. Ne jamais modifier `crawl/`. Toute transformation passe par `src/` ou un script.
3. Respecter le `robots.txt` du site source : crawl-delay 10 s, pas d'URL avec `?m=` ni `?a=`. Ne crawler que ce domaine.
4. Supprimer les scripts tiers : AdSense, Google Tag Manager, Altcha, `visites.asso-web.com`, CKEditor, formulaire de connexion. Pas de traceurs (RGPD).
5. `/css/color.php` est généré en PHP : le figer en CSS statique.
6. Ne jamais publier d'identifiants ni de clés. Les clés de formulaire public (Formspree/Web3Forms) vont dans la config, pas de secret côté client.
7. Vérifier avant livraison : `scripts/compare-urls.sh` doit afficher 0 URL manquante.
8. Photos de personnes (enfants, danseurs) : signaler à l'utilisateur, ne rien retirer sans son accord.
9. Poids du dépôt : viser < 1 Go. Mesurer `crawl/` avant de copier les médias dans `public/`.

## Commandes
```bash
./scripts/inventory.sh      # liste les URLs depuis sitemap.xml
./scripts/mirror.sh         # miroir dans crawl/ (lent : crawl-delay 10 s)
./scripts/sync-public.sh    # crawl/ -> public/ (assets ; public/uploaded/ reste hors git)
node scripts/extract-site.mjs   # crawl/ -> src/content/pages/*.json + src/data/site.json
npm run build               # astro build + index Pagefind -> dist/
./scripts/compare-urls.sh dist  # 0 URL d'origine manquante
node scripts/check-links.mjs dist  # 0 lien interne cassé
```

## Reprise de session
État d'avancement, pièges connus et prochaines étapes : **`docs/HANDOFF.md`** (à lire en premier).
Conventions de commit : Conventional Commits, commits unitaires et logiques, aucun fichier lourd (médias sur Cloudflare R2), pas de `git push` sans demande.
