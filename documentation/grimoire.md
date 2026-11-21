# Ajouter une fiche au Grimoire

Chaque fiche se trouve dans `src/grimoire/` dans son propre fichier `.astro`. Copier une fiche existante, lui donner un nom distinct, puis modifier les informations au début du fichier : `slug` (adresse unique en minuscules et tirets), `title`, `description`, `category`, `image`, `imageAlt` et `order` (ordre d'affichage). Les catégories possibles sont indiquées dans `src/grimoire/articles.ts`. Rédiger le contenu sous le bloc `---`, avec les balises HTML habituelles (`<h2>`, `<p>`, `<ul>`, etc.).

Ajouter les images dans `public/grimoire/` et renseigner un chemin comme `/grimoire/mon-image.jpg`. Pour des photos intégrées au texte, utiliser `<img src="/grimoire/mon-image.jpg" alt="Description de la photo" />`. Ne mettre en ligne que des images autorisées et éviter les données privées.

La bibliothèque, les fiches et le sitemap sont générés automatiquement : aucun ajout manuel à la page Grimoire n'est nécessaire. Vérifier avec `npm run check` puis `npm run build`. Le site étant statique, chaque publication déclenche une nouvelle compilation Cloudflare.

La fiche des deux fleurs utilise actuellement une illustration : remplacer son image et ajouter les photos originales au contenu quand elles seront fournies, sans présenter l'illustration comme une photographie de l'expérience.
