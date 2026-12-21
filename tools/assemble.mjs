// Assemble les contributions : lit chaque <slug>.html / .css / .json et publie
// contributions/index.json — la seule liste que la page noire injecte.
// Plus de grille ni de terrain : la page est vide, ce sont les contributions qui la remplissent.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const racine = new URL('..', import.meta.url).pathname;
const dossier = join(racine, 'contributions');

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
  if (!css && !html) continue;                     // JSON seul : pas un décor

  let meta = {};
  const brut = lire('json');
  if (brut) {
    try { meta = JSON.parse(brut); } catch (error) { ignorees.push(`${slug}.json illisible`); }
  }
  const position = meta.cell
    || (Number.isInteger(meta.x) && Number.isInteger(meta.y) ? { x: meta.x, y: meta.y } : null);
  // Un décor qui se dimensionne en vw/vh ou se fixe à l'écran occupe tout : il est « monde ».
  const pleinEcran = /100vw|100vh|position\s*:\s*fixed/i.test(css || '');
  const scope = (meta.scope === 'world' || pleinEcran) ? 'world' : 'cell';
  const normaliseSlugs = (v) => (Array.isArray(v) ? [...new Set(v.map((s) => String(s || '').trim()).filter(Boolean))] : []);
  const buildsOn = normaliseSlugs(meta.buildsOn);
  const supersedes = normaliseSlugs(meta.supersedes);

  contributions.push({
    slug,
    name: meta.name || slug,
    createdAt: meta.createdAt || '',
    cell: position,
    scope,
    ...(meta.note ? { note: String(meta.note) } : {}),
    ...(buildsOn.length ? { buildsOn } : {}),
    ...(supersedes.length ? { supersedes } : {}),
    html: html || '',
    css: css || '',
  });
}

// Ordre d'empilement : la plus ancienne en bas, la plus récente au-dessus. Sans date de
// création, une contribution passe dessous (elle datait d'avant ce champ).
contributions.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '') || a.slug.localeCompare(b.slug));

writeFileSync(join(dossier, 'index.json'), `${JSON.stringify(contributions, null, 1)}\n`);
console.log(`assemblé : ${contributions.length} contribution(s)`
  + (ignorees.length ? `, ${ignorees.length} ignorée(s)` : ''));
ignorees.forEach((i) => console.log('  ignorée :', i));