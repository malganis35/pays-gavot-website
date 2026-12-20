# Migration du site Pays Gavot vers un site statique (GitHub Pages)

Site source : https://gap-pays-gavot.asso-web.com/ (CMS asso-web.com, PHP).
Site de l'association « Groupe Folklorique Le Pays Gavot » (Gap). Mandat de migration confirmé par l'utilisateur.

## Décisions actées
- **Stack** : Astro, build statique, déploiement GitHub Pages via GitHub Actions.
- **Design** : copie fidèle (réutiliser le CSS/HTML d'origine nettoyé), refonte éventuelle plus tard.
- **Fonctions dynamiques** : services tiers gratuits.
  - Contact : Formspree ou Web3Forms (choix du service à confirmer avec l'utilisateur).
  - Recherche : Pagefind.
  - Forum / connexion / inscription : supprimés, lien Facebook https://www.facebook.com/paysgavotgap.
  - Calendrier `?m=&a=` : pages statiques ou JS à partir d'un JSON d'événements.

## Arborescence
- `crawl/` : miroir brut du site d'origine. **Lecture seule, jamais édité à la main**, ignoré par git, régénérable avec `scripts/mirror.sh`.
- `inventory/` : listes d'URLs (`urls.txt`, `urls-by-type.txt`) produites par `scripts/inventory.sh`. Versionné.
- `scripts/` : outils shell (inventaire, miroir, comparaison d'URLs).
- `src/`, `public/` : projet Astro (à créer à l'étape suivante).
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
./scripts/compare-urls.sh   # compare inventory/urls.txt avec dist/
```
