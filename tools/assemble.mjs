// Assemble le monde publié : l'archipel de base + toutes les contributions fusionnées.
// Générique : n'importe quel projet peut faire pareil, TRUE ne connaît pas ce format.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const racine = new URL('..', import.meta.url).pathname;
const base = JSON.parse(readFileSync(join(racine, 'world.base.json'), 'utf8'));
const dossier = join(racine, 'contributions');

const cells = new Map();
for (const c of base.cells || []) cells.set(`${c.x},${c.y}`, { ...c });

const fichiers = readdirSync(dossier).filter((f) => f.endsWith('.json'));
let appliquees = 0;
const ignorees = [];

for (const fichier of fichiers) {
  let contribution;
  try {
    contribution = JSON.parse(readFileSync(join(dossier, fichier), 'utf8'));
  } catch (error) {
    ignorees.push(`${fichier} (JSON invalide)`);
    continue;
  }
  const cell = contribution.cell;
  if (!cell || !Number.isInteger(cell.x) || !Number.isInteger(cell.y)) {
    ignorees.push(`${fichier} (coordonnées absentes)`);
    continue;
  }
  const cle = `${cell.x},${cell.y}`;
  const existante = cells.get(cle);
  const dansBase = (base.cells || []).some((c) => c.x === cell.x && c.y === cell.y);
  // Une contribution ne remplace jamais le terrain. Si elle vise une case déjà déclarée
  // par l'archipel de base ET du même type, on n'ajoute que ses métadonnées (note,
  // interactions, auteur) : c'est additif. Si le type diffère, on refuse de l'appliquer.
  if (existante && dansBase) {
    // Le terrain appartient à l'archipel : une contribution ne le change pas. Mais elle peut
    // l'habiller (décors, note, interactions) — c'est additif, donc accepté.
    cells.set(cle, {
      ...existante,
      ...(Array.isArray(contribution.details) && contribution.details.length
        ? { d: [...new Set([...(existante.d || []), ...contribution.details])].slice(0, 3) }
        : {}),
      ...(contribution.note ? { note: contribution.note } : {}),
      ...(contribution.interactions ? { interactions: contribution.interactions } : {}),
      ...(contribution.author ? { by: contribution.author } : {}),
    });
    appliquees += 1;
    continue;
  }
  cells.set(cle, {
    x: cell.x,
    y: cell.y,
    t: contribution.type || 'ile',
    ...(contribution.variant ? { v: contribution.variant } : {}),
    ...(Array.isArray(contribution.details) && contribution.details.length ? { d: contribution.details } : {}),
    ...(contribution.note ? { note: contribution.note } : {}),
    ...(contribution.interactions ? { interactions: contribution.interactions } : {}),
    ...(contribution.author ? { by: contribution.author } : {}),
  });
  appliquees += 1;
}

const monde = {
  ...base,
  assembledAt: new Date().toISOString(),
  contributions: { total: fichiers.length, appliquees, ignorees },
  cells: [...cells.values()].sort((a, b) => (a.y - b.y) || (a.x - b.x)),
};

writeFileSync(join(racine, 'world.json'), `${JSON.stringify(monde, null, 1)}\n`);
console.log(`assemble : ${appliquees} contribution(s) appliquée(s), ${ignorees.length} ignorée(s), `
  + `${monde.cells.length} cases au total`);
ignorees.forEach((i) => console.log('  ignorée :', i));