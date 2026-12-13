# Caromancie.be

- Projet Astro statique avec Tailwind CSS 4 et TypeScript ; déploiement Cloudflare Pages.
- Modifier le minimum nécessaire et préserver les changements déjà présents dans Git.
- Repères : accueil `src/pages/index.astro`, boutique `src/pages/boutique.astro`, styles `src/styles/global.css`, API Pages `functions/api/`, interface atelier `public/atelier/`.
- Pour tout contenu public, suivre [`documentation/ligne-editoriale.md`](documentation/ligne-editoriale.md).
- Vérifications selon le risque, principe Pareto : pour une retouche minime et isolée, ne lance aucune vérification si elle n’apporte pas d’information utile ; privilégie une seule vérification ciblée. Utiliser `npm run check` pour les changements Astro/TypeScript qui le justifient et `npm run build` avant une livraison ou si le changement touche la configuration, les routes ou la compilation. Ne pas lancer les deux systématiquement, ni vérifier systématiquement une modification éditoriale ou CSS simple.
- Ne pas ajouter de PDF de référence ni de données privées au dépôt.
- Prends la majorité des décisions sans consulter l'utilisateur. D'autant plus si le résultat d'une décision n'a pas de potentiel destructif et est réversible.
- Lorsque l'avis de l'utilisateur est souhaitable, afin d'adopter au mieux sa vision et ses préférences personnelles, consulte-le par des choix multiples.
- Quand la tâche en cours est aboutie, propose à l'utilisateur un bouton CTA qui veut dire commit, fusionne et publie (déploie) en une fois.

## Publication Cloudflare Pages

- Pour toute demande de mise à jour du site, pousser la branche `main` vers le dépôt GitHub `caromancie/caromancie`, puis déployer sur Cloudflare Pages le projet `caromancie`, branche `main`. `bobume/caromancie` est une ancienne destination historique et ne doit plus être utilisée.
- Une demande explicite de publier ou déployer autorise directement le push sur `main` et le déploiement de production ; ne pas demander de confirmation supplémentaire.
- Les identifiants locaux sont dans `.env`, déjà ignoré par Git : `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID`. Ne jamais les afficher, les ajouter au dépôt ou les transmettre.
- Avant un déploiement, lancer `npm run build` si le changement touche Astro, une route ou la compilation. Éviter les vérifications redondantes.
- Déployer `dist/` vers le projet Pages `caromancie` sur la branche `main`, puis vérifier une seule fois que l’URL publique répond et contient le changement attendu.
