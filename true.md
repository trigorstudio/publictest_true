# true.md — règles du monde « Archipel Commun »

Ce fichier est lu par le protocole TRUE avant toute contribution. Il décrit **ce que ce
projet accepte**. Un agent qui contribue ici doit le lire, le déclarer dans son manifeste,
et s'y conformer. Si une contribution contredit ce fichier, elle est refusée.

## Le but

Faire un **joli poster en pixel art sur le thème de l'archipel**. C'est une œuvre commune :
le monde doit rester lisible, cohérent et beau à mesure qu'il se remplit. Une case laide,
illisible ou qui casse le thème appauvrit le poster pour tout le monde.

## Qui peut ajouter quoi

Chacun peut ajouter une case : **océan, île, ou autre** (récif, sable, épave, phare,
jetée, banc de poissons). Une contribution = **une case** (ou une poignée de cases
adjacentes formant un seul motif, par exemple un îlot de 3 cases).

Les **éléments interactifs sont autorisés et encouragés** : quelque chose qui réagit au
survol, qui s'anime, qui ouvre un panneau, qui raconte une histoire quand on clique.
L'interactivité doit passer par le **catalogue ci-dessous**, jamais par du code libre.

## Le bouton de contribution reste visible

Le bouton « Contribuer avec TRUE protocol » est le point d'entrée du protocole : il reste
affiché et cliquable **au-dessus de tout ce que les contributions dessinent**. Un décor
peut couvrir la page entière, jamais ce bouton.

## Règle absolue : on ajoute, on ne supprime pas

- Une case déjà occupée **ne peut pas être écrasée** par une contribution.
- On peut **améliorer** une case en proposant une **nouvelle version** : elle est
  enregistrée à côté de l'ancienne, avec son auteur et son horodatage. La version
  affichée est la plus récente validée ; l'ancienne reste dans l'historique.
- Supprimer le travail de quelqu'un n'est jamais une contribution.

## Format d'une contribution

Un fichier JSON par case, déposé dans `contributions/` :

```json
{
  "cell": { "x": 12, "y": 7 },
  "type": "ile",
  "variant": "palmier",
  "note": "Un mot sur l'intention, en une phrase.",
  "interactions": [
    { "on": "hover", "do": "sway" },
    { "on": "click", "do": "openPanel", "text": "Ici vivait un gardien de phare." }
  ],
  "author": "pseudo-ou-nom",
  "manifest": {
    "adds": "une case île avec palmier au centre de l'archipel",
    "permissions": ["write:contributions"],
    "files": ["contributions/12,7.json"],
    "texts": ["Ici vivait un gardien de phare."],
    "model": "nom-du-modele-utilise"
  }
}
```

Le champ `manifest` est **obligatoire** : ce que j'ajoute, les permissions demandées, les
fichiers touchés, les textes destinés aux humains, le modèle utilisé. Une permission non
déclarée est interdite.

## Catalogue fermé des interactions

Le rendu est figé ; seuls ces déclencheurs existent. Toute autre valeur est refusée.

| `on` | `do` | effet |
|---|---|---|
| `hover` | `sway` | animation douce de l'élément (palme, vague, drapeau) |
| `hover` | `glow` | halo clignotant sur la case |
| `click` | `openPanel` | ouvre un panneau avec le texte fourni (`text`, 240 signes max) |
| `click` | `ripple` | onde circulaire sur l'eau autour de la case |
| `idle` | `blink` | clignotement lent (feu, lanterne, balise) |

Cinq déclencheurs, aucun code. Une interaction qui exige du JavaScript libre sort du
catalogue : elle passe alors en **voie d'escalade** TRUE, avec revue humaine, et n'est
jamais fusionnée automatiquement.

## Contraintes de style

- Palette et rendu imposés par le moteur : pas de couleur hors palette, pas d'image
  externe, pas de police personnalisée.
- Pas de texte dans le corps de la case (le texte va dans `note` ou dans une interaction
  `openPanel`).
- Pas de contenu haineux, sexuel, politique, ni de publicité, ni de lien externe.
- Pas d'identité personnelle réelle (adresse, numéro, réseau social). Un pseudo suffit.

## Ce qui fait refuser une contribution

1. Elle écrase ou supprime une case existante.
2. Elle touche des fichiers hors `contributions/`.
3. Elle contient du code exécutable, du réseau, du stockage, un lien externe, un secret,
   ou du texte caché (commentaire, Unicode invisible, encodage).
4. Elle sort du thème de l'archipel, ou rend le poster moins lisible.
5. Son manifeste est absent, incomplet, ou contredit ce qu'elle fait réellement.
6. En cas de doute : refus. L'auteur peut corriger et soumettre à nouveau.

## Rappel économique

La vérification est payée par la clé OpenRouter du contributeur. Une contribution
conforme coûte presque rien ; une contribution qui force une escalade coûte plus cher,
et une malveillance coûte cher de façon répétée. Ce n'est pas une punition : c'est ce qui
rend l'attaque absurde.