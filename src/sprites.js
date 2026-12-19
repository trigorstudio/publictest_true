// Petits décors dessinés au pixel, pour que ce que les gens demandent apparaisse
// vraiment : une maison, un papillon, un phare, une barque… Chaque décor est une grille
// de caractères ; '.' est transparent, les autres lettres renvoient à la palette.
// Cadre de référence : 16 × 16 (une tuile).

const PALETTE = {
  k: '#2a1f18',   // contour sombre
  b: '#8b5a2b',   // bois
  B: '#5f3d1e',   // bois foncé
  w: '#f4efe3',   // mur clair
  W: '#d8cdb8',   // mur ombré
  r: '#c1502e',   // tuile rouge
  R: '#8f3520',   // tuile rouge foncé
  y: '#f2c14e',   // jaune / lumière
  o: '#e88b2f',   // orange
  g: '#5fa046',   // feuillage
  G: '#3d7a2e',   // feuillage foncé
  c: '#9ec7d8',   // verre / eau claire
  p: '#e58fd0',   // rose papillon
  P: '#b45fa0',   // rose foncé
  s: '#7d8794',   // pierre
  S: '#5c6672',   // pierre foncée
  f: '#f6f0c6',   // écume / blanc chaud
};

// Chaque décor : { lignes, ox, oy } où ox/oy centrent le dessin dans la tuile.
export const DECORS = {
  maison: {
    ox: 3, oy: 3,
    lignes: [
      '..rrrr..',
      '.rrrrrr.',
      'rrrrrrrr',
      '.wwwwww.',
      '.wWWWWw.',
      '.wwkkww.',
      '.wwkkww.',
      '.wwwwww.',
    ],
  },
  phare: {
    ox: 5, oy: 1,
    lignes: [
      '...yy...',
      '..wwww..',
      '..wkkw..',
      '..wwww..',
      '..wWWw..',
      '..wwww..',
      '.ssssss.',
      'ssssssss',
    ],
  },
  barque: {
    ox: 2, oy: 8,
    lignes: [
      '....b...',
      '...bb...',
      '..bbb...',
      '.bbbbbb.',
      'bbbbbbbb',
      '.BBBBBB.',
    ],
  },
  coffre: {
    ox: 4, oy: 7,
    lignes: [
      '..bbbb..',
      '.bBBBBb.',
      '.bbbbbb.',
      '.bByyBb.',
      '.bbbbbb.',
      '.BBBBBB.',
    ],
  },
  arbre: {
    ox: 4, oy: 2,
    lignes: [
      '..gggg..',
      '.gggggg.',
      'gggGGggg',
      'ggGGGGgg',
      '.gGGGGg.',
      '..gGGg..',
      '...bb...',
      '...bb...',
      '...bB...',
    ],
  },
  papillon: {
    ox: 4, oy: 4,
    lignes: [
      'p......p',
      'pp.kk.pp',
      '.ppkkpp.',
      'pp.kk.pp',
      'p......p',
    ],
  },
  fleur: {
    ox: 6, oy: 6,
    lignes: [
      '.p.p.',
      'pypyp',
      '.pyp.',
      '..g..',
      '.gg..',
    ],
  },
  feu: {
    ox: 5, oy: 6,
    lignes: [
      '..o..',
      '.oyo.',
      'oyyyO',
      '.oyo.',
      'b...b',
    ],
  },
  drapeau: {
    ox: 3, oy: 2,
    lignes: [
      'b.rrrr',
      'b.rrrr',
      'b.rrr.',
      'b.....',
      'b.....',
      'b.....',
    ],
  },
  tour: {
    ox: 4, oy: 2,
    lignes: [
      '..ssss..',
      '.sSSSSs.',
      '..ssss..',
      '..sccs..',
      '..ssss..',
      '..sSSs..',
      '..ssss..',
      '.ssssss.',
      'ssssssss',
    ],
  },
  rocher: {
    ox: 4, oy: 8,
    lignes: [
      '..ssss..',
      '.ssSSss.',
      '.sSSSSs.',
      'ssssssss',
    ],
  },
  palmier: {
    ox: 4, oy: 2,
    lignes: [
      'g..g..g',
      'gg.g.gg',
      '.ggggg.',
      '...b...',
      '...b...',
      '...b...',
      '...b...',
      '...B...',
    ],
  },
};

// Noms acceptés par le validateur, alignés sur ce que le rendu sait dessiner.
export const NOMS_DECORS = Object.keys(DECORS);

function teinte(base, facteur) {
  const n = parseInt(base.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * facteur));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * facteur));
  const b = Math.min(255, Math.round((n & 255) * facteur));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

// Dessine un décor dans une tuile. options = { balance, eclat, echelle }
export function dessineDecor(ctx, ox, oy, nom, options = {}) {
  const decor = DECORS[nom];
  if (!decor) return false;
  const { balance = 0, eclat = false, facteur = 1 } = options;
  const lignes = decor.lignes;
  for (let j = 0; j < lignes.length; j += 1) {
    const ligne = lignes[j];
    for (let i = 0; i < ligne.length; i += 1) {
      const lettre = ligne[i];
      if (lettre === '.') continue;
      let couleur = PALETTE[lettre];
      if (!couleur) continue;
      if (facteur !== 1) couleur = teinte(couleur, facteur);
      if (eclat && (lettre === 'y' || lettre === 'o')) couleur = '#fffbd6';
      // une légère oscillation décale le dessin d'un pixel sur la fin du motif
      const decalage = (j > lignes.length / 2) ? balance : 0;
      ctx.fillStyle = couleur;
      ctx.fillRect(ox + decor.ox + i + decalage, oy + decor.oy + j, 1, 1);
    }
  }
  return true;
}