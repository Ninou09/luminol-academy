# Luminol Academy · Blida

[Album de Blida et guide de publication](docs/BLIDA.md) · [Parcours de lecture](https://luminol-academy-web.vercel.app/fr/psy-library/visual-resources)

[English](README.md) · **Français** · [العربية](README.ar.md)

[Visiter le site](https://luminol-academy-web.vercel.app/fr) · [Découvrir le projet en images](docs/showcase/README.md) · [Documentation technique](docs/README.md)

Sur mobile, ouvrez **Filtres** pour choisir une école. Le nombre entre parenthèses indique les résultats disponibles pour la recherche appliquée. [Voir le catalogue sur téléphone](docs/showcase/compact.jpg)

![Séminaire à Blida et accès aux consultations et aux programmes](docs/redesign/compact.jpg)

L’académie réunit trois écoles de psychologie, de langues et de formation professionnelle. Les visiteurs peuvent comparer les formations, contacter l’équipe ou demander une consultation. L’équipe confirme chaque rendez-vous après réception de la demande.

| Objectif                      | Point de départ                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Trouver une formation         | [Catalogue](https://luminol-academy-web.vercel.app/fr/programmes) et [comparateur](https://luminol-academy-web.vercel.app/fr/programmes/compare) |
| Demander une consultation     | [Consultations](https://luminol-academy-web.vercel.app/fr/consultations)                                                                         |
| Imprimer une fiche            | [Ressources visuelles](https://luminol-academy-web.vercel.app/fr/psy-library/visual-resources)                                                   |
| Publier du contenu            | [Guide Sanity](docs/cms.md)                                                                                                                      |
| Développer une fonctionnalité | [Guide de développement](docs/DEVELOPMENT.md) et [carte du code](docs/CODE_MAP.md)                                                               |

## Lancer le site public

Avec Node.js 24 et pnpm 10.34.5, depuis la racine du dépôt, exécutez les commandes suivantes.

```bash
pnpm install --frozen-lockfile
pnpm db:generate
pnpm --filter @luminol/web dev
```

Ouvrez [la version française locale](http://localhost:3000/fr). Sans accès aux services externes, certaines pages utilisent des contenus de secours. Pour travailler sur les formulaires et les données, suivez le [guide de configuration](docs/CONFIGURATION.md). Vérifiez aussi l’anglais et l’arabe, notamment la lecture de droite à gauche.

Ce dépôt public ne fournit aucune licence libre. Ne publiez ni identifiants ni dossiers de clients dans les tickets.
