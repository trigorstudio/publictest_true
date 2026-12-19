# Archipel Commun

Un poster **pixel art** sur le thème de l'archipel, en **grille 2D vue du dessus** (pas
d'isométrie). Chacun peut ajouter une case — océan, île, récif — et les interactions sont
encouragées. Les contributions passent par le protocole [TRUE](https://github.com/trigorstudio/true)
avant d'être fusionnées.

## Comment ça marche

- `world.json` — l'état du monde : taille de grille et cases déclarées. C'est le poster.
- `contributions/<x>,<y>.json` — une contribution par case, au format décrit dans `true.md`.
- `src/pixel.js` — le peintre procédural des tuiles (aucune image, tout est dessiné).
- `src/main.js` — le rendu canvas, le survol, la sélection et le panneau de contribution.
- `true.md` — **la règle du monde** : ce que ce projet accepte, et ce qui le fait refuser.

## Lancer en local

```bash
python3 -m http.server 4180
# puis ouvrir http://localhost:4180
```

Aucune dépendance, aucun build : ce sont des fichiers statiques.

## Contribuer

1. Lire `true.md` (obligatoire, c'est le contrat).
2. Produire un fichier `contributions/<x>,<y>.json` conforme, avec son `manifest`.
3. Passer par le bouton TRUE de la page : votre clé OpenRouter paie la vérification, TRUE
   crée la pull request, et la fusion suit le verdict.

On ajoute, on ne supprime pas. Pour améliorer une case existante, on enregistre une
nouvelle version à côté de l'ancienne, jamais à sa place.

## État actuel

Le rendu, la navigation et la règle du monde sont en place. **Le pont contribution →
pull request → fusion n'est pas encore câblé** : la création de PR existe dans le protocole
TRUE à l'état d'ébauche et demande l'autorisation GitHub. En attendant, une contribution se
dépose comme un fichier dans `contributions/` via une PR classique.