// Assemble l'instantané hors ligne des contributions dans contributions/index.json.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assemble } from './assembler.mjs';

const racine = new URL('..', import.meta.url).pathname;
const dossier = join(racine, 'contributions');

const fichiers = new Map(readdirSync(dossier, { withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => [f.name, readFileSync(join(dossier, f.name), 'utf8')]));
const { contributions, ignorees } = assemble(fichiers);

writeFileSync(join(dossier, 'index.json'), `${JSON.stringify(contributions, null, 1)}\n`);
console.log(`assemblé : ${contributions.length} contribution(s)`
  + (ignorees.length ? `, ${ignorees.length} ignorée(s)` : ''));
ignorees.forEach((i) => console.log('  ignorée :', i));