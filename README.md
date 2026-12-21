# Page noire

Une page noire collaborative : les contributions HTML/CSS s'empilent sur la toile commune.
Elles passent par les audits du protocole [TRUE](https://github.com/trigorstudio/true)
avant d'être acceptées. Les règles du projet sont dans [true.md](true.md).

## Contributions en direct

- Vercel sert l'interface et `/api/scene`. Cette route lit une seule archive de la
  branche `main` sur GitHub, sans jeton, et applique `contributions/masquees.json`
  avant de répondre. Elle ne lit jamais les branches de travail.
- La page vérifie la scène toutes les 10 secondes, sans rechargement. Le cache
  Vercel peut ajouter jusqu'à 10 secondes. Les remplacements visuels (`supersedes`)
  n'effacent rien de l'historique.
- Il faut déployer l'interface et l'API une première fois. Ensuite, les changements
  dans `contributions/` sont visibles indépendamment des déploiements Vercel.
  Les branches TRUE ne déclenchent pas de previews. Vercel peut annuler les builds
  dont seules les contributions ont changé, mais compte toujours ces annulations
  dans son quota de déploiements.

## Développement

```sh
npm ci
npm test
npm run build
npx vercel dev
```

Le build régénère l'instantané hors ligne `contributions/index.json`. La page en
direct utilise l'API et non cet instantané.
