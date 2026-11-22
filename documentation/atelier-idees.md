# Atelier d’idées de Caromancie

Adresse : **https://caromancie.be/atelier/** (aussi servie sur `caromancie.pages.dev/atelier/`).

L’atelier garde les idées de développement du site, réservé à Carole et Arnaud. On peut marquer un titre `[Bug]` pour le retrouver dans l’onglet Bugs. « Je m’y mets » ouvre Claude Code ou Codex ; le prompt choisit le dépôt selon le prénom du compte connecté : Carole sur Linux Mint, Arnaud sur son Mac. Pour Codex, il est copié et doit être collé dans la conversation.

## Se connecter

1. Ouvrir l’adresse ci-dessus : Cloudflare demande une adresse e-mail.
2. Saisir son adresse autorisée, puis le code reçu par e-mail (vérifier les indésirables).
3. La connexion reste valable 7 jours sur cet appareil.

Une adresse non autorisée ne reçoit pas de code utilisable et n’accède ni à la page ni aux idées.

## Fonctionnement

- Page statique `public/atelier/` ; API Pages Functions `functions/api/idees/` (lecture, ajout, modification, suppression) ; règles dans `serveur/`.
- Données dans la base D1 dédiée `caromancie` (tables `idees` et `idees_journal`, voir `migrations/0001_atelier.sql`), liée en production sous le nom `BASE`. Chaque changement est inscrit dans l’historique dans la même écriture.
- Double protection : Cloudflare Access bloque la page et l’API avant le site ; l’API vérifie en plus, à chaque requête, la signature du jeton Access, son émetteur, son audience, sa date et l’adresse (liste `ATELIER_COURRIELS`). Les écritures venant d’une autre origine sont refusées.

## Réglages Cloudflare (en place depuis le 20 novembre 2026)

**Cloudflare Access** (Zero Trust → Access → Applications) : application « Caromancie - Atelier d’idées », équipe `murmurchuchote.cloudflareaccess.com`, connexion par code à usage unique, session de 168 h. Politique « Atelier Caromancie - Carole et Arnaud » : les deux adresses autorisées, rien d’autre. Destinations :

- `caromancie.be`, `caromancie.pages.dev` et `*.caromancie.pages.dev` (prévisualisations),
- chacun avec `/atelier`, `/atelier/*`, `/api/idees`, `/api/idees/*`.

Pour ajouter ou retirer une personne, modifier **à la fois** la politique Access et la variable `ATELIER_COURRIELS`.

**Variables Pages (production uniquement)** :

| Variable | Rôle |
| --- | --- |
| `ACCESS_EQUIPE` | `murmurchuchote.cloudflareaccess.com` |
| `ACCESS_AUD` | `8bec4ef52da23535379abc84b6b8c4dc961efda0355a3a2f0f450ae42e88e455` (audience de l’application ; à mettre à jour si elle est recréée) |
| `ATELIER_COURRIELS` | adresses autorisées, séparées par des virgules |
| `ATELIER_NOMS` | prénoms affichés dans l’historique : `adresse=Prénom,adresse=Prénom` |

Ces valeurs ne sont pas secrètes ; les adresses sont gardées dans Cloudflare plutôt que dans le dépôt.

**Prévisualisations** : ni base ni variables Access. L’API y répond « accès réservé » ; elles ne touchent jamais la base de production. Pour tester une branche avec des données, créer une base D1 de test distincte et la lier à l’environnement Preview.

**Publication** : le projet Pages est relié à GitHub ; un push sur `main` publie le site et les Functions. Les migrations D1 ne sont pas appliquées automatiquement : `npx wrangler d1 execute caromancie --remote --file migrations/000X_….sql`.

## Essai local

```sh
npm run build
npx wrangler pages dev dist --d1 BASE --persist-to .wrangler/atelier \
  --binding DEV_LOCAL=oui --binding COURRIEL_DEV=moi@dev.local --binding ATELIER_COURRIELS=moi@dev.local
```

Appliquer d’abord la migration sur cette base locale. Ne jamais configurer `DEV_LOCAL` ni `COURRIEL_DEV` en production : ces variables simulent l’identité et ne fonctionnent que sur `localhost`.
