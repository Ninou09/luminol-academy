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

## Évolution du site public · décembre 2026

Quinze décors de fond, un fil d’Ariane traduit et le surlignage du lien actif facilitent la navigation. Des animations photographiques restaurées respectent la préférence de réduction des mouvements. L’assistant Luminol bénéficie également d’une interface adaptée aux écrans mobiles, dans les couleurs bleu nuit et or de l’académie.

[![Conversation avec l’assistant Luminol](docs/showcase/assistant-desktop.jpg)](docs/showcase/README.md)

Le consentement précède le premier message. L’assistant propose des informations sur l’académie et une aide pédagogique générale, sans diagnostic ni traitement. La disponibilité du fournisseur IA et le traitement des demandes restent des vérifications opérationnelles distinctes.

[Galerie actualisée](docs/showcase/README.md) · [État du projet et points à valider](docs/PROJECT_STATUS.md)

## Lancer le site public

Avec Node.js 24 et pnpm 10.34.5, depuis la racine du dépôt, exécutez les commandes suivantes.

```bash
pnpm install --frozen-lockfile
pnpm db:generate
pnpm --filter @luminol/web dev
```

Ouvrez [la version française locale](http://localhost:3000/fr). Sans accès aux services externes, certaines pages utilisent des contenus de secours. Pour travailler sur les formulaires et les données, suivez le [guide de configuration](docs/CONFIGURATION.md). Vérifiez aussi l’anglais et l’arabe, notamment la lecture de droite à gauche.

Ce dépôt public ne fournit aucune licence libre. Ne publiez ni identifiants ni dossiers de clients dans les tickets.
