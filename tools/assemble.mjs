// Assemble le monde : terrain de base + contributions libres (HTML/CSS).
// Une contribution = <slug>.css et/ou <slug>.html, plus <slug>.json (optionnel :
// {x, y, scope:"cell"|"world", name, terrain}). Produit world.json (terrain) et
// contributions/index.json (ce que la page injecte).
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const racine = new URL('..', import.meta.url).pathname;
const base = JSON.parse(readFileSync(join(racine, 'world.base.json'), 'utf8'));
const dossier = join(racine, 'contributions');

const cells = new Map();
for (const c of base.cells || []) cells.set(`${c.x},${c.y}`, { ...c });

const slugs = new Set();
for (const f of readdirSync(dossier)) {
  const m = /^(.+)\.(css|html|json)$/.exec(f);
  if (m && m[1] !== 'index') slugs.add(m[1]);
}

const contributions = [];
const ignorees = [];
for (const slug of [...slugs].sort()) {
  const lire = (ext) => {
    const p = join(dossier, `${slug}.${ext}`);
    return existsSync(p) ? readFileSync(p, 'utf8') : null;
  };
  const css = lire('css');
  const html = lire('html');
  if (!css && !html) continue;                    // JSON seul : simple métadonnée de case

  let meta = {};
  const brut = lire('json');
  if (brut) {
    try { meta = JSON.parse(brut); } catch (error) { ignorees.push(`${slug}.json illisible`); }
  }
  const position = meta.cell
    || (Number.isInteger(meta.x) && Number.isInteger(meta.y) ? { x: meta.x, y: meta.y } : null);

  // Une contribution qui se dimensionne en vw/vh ou se fixe à l'écran ne peut pas vivre
  // dans une case de 22 px : on la traite d'office comme une contribution « monde ».
  const pleinEcran = /100vw|100vh|position\s*:\s*fixed/i.test(css || '');
  const scope = (meta.scope === 'world' || pleinEcran) ? 'world' : 'cell';

  contributions.push({
    slug,
    name: meta.name || slug,
    cell: position,
    // « world » : l'élément peut se promener sur toute la carte, pas rester sur sa case
    scope,
    html: html || '',
    css: css || '',
  });

  if (position) {
    const cle = `${position.x},${position.y}`;
    const existante = cells.get(cle);
    cells.set(cle, existante
      ? { ...existante, occupied: true, by: slug }
      : { x: position.x, y: position.y, t: meta.terrain || 'ile', occupied: true, by: slug });
  }
}

const monde = {
  ...base,
  assembledAt: new Date().toISOString(),
  contributions: { total: contributions.length, ignorees },
  cells: [...cells.values()].sort((a, b) => (a.y - b.y) || (a.x - b.x)),
};

writeFileSync(join(racine, 'world.json'), `${JSON.stringify(monde, null, 1)}\n`);
writeFileSync(join(dossier, 'index.json'), `${JSON.stringify(contributions, null, 1)}\n`);
console.log(`assemblé : ${contributions.length} contribution(s), ${monde.cells.length} cases`
  + (ignorees.length ? `, ${ignorees.length} ignorée(s)` : ''));
ignorees.forEach((i) => console.log('  ignorée :', i));