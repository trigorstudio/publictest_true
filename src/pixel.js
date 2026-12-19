// Peinture procédurale des tuiles pixel art. Aucune image : tout est dessiné au pixel.
// Une tuile fait TILE x TILE pixels logiques ; le canvas est agrandi par le navigateur
// avec image-rendering: pixelated, ce qui garde les bords nets.

export const TILE = 16;

const PALETTE = {
  oceanFonce: '#24597f',
  ocean: '#2f6f9e',
  oceanClair: '#3b81b0',
  ecume: '#cfeaf5',
  sable: '#e3d3a0',
  sableOmbre: '#cbb87f',
  herbe: '#5fa046',
  herbeSombre: '#487d34',
  herbeClair: '#77b95a',
  tronc: '#7a5230',
  feuille: '#2f7d3a',
  feuilleClair: '#46a04c',
  rocher: '#7d8794',
  rocherOmbre: '#5c6672',
  rocherClair: '#a3adb8',
  toit: '#c1502e',
  toitOmbre: '#8f3520',
  mur: '#e8dcc2',
  recif: '#3fa8a0',
  recifOmbre: '#2c7a74',
  recifClair: '#6fd5cc',
};

// Hash déterministe : la même case donne toujours les mêmes détails.
export function hash(x, y, sel = 0) {
  let h = (x * 374761393 + y * 668265263 + sel * 2147483647) >>> 0;
  h = (h ^ (h >>> 13)) * 1274126177 >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function peintre(ctx, ox, oy) {
  return (x, y, couleur) => {
    ctx.fillStyle = couleur;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  };
}

function rect(p, x, y, w, h, couleur) {
  for (let j = 0; j < h; j += 1) {
    for (let i = 0; i < w; i += 1) p(x + i, y + j, couleur);
  }
}

// --- océan ------------------------------------------------------------------
export function dessineOcean(ctx, ox, oy, h, frame) {
  const p = peintre(ctx, ox, oy);
  rect(p, 0, 0, TILE, TILE, PALETTE.ocean);

  // dalles plus sombres pour casser l'aplat
  const teinte = h > 0.55 ? PALETTE.oceanFonce : PALETTE.oceanClair;
  for (let k = 0; k < 3; k += 1) {
    const x = Math.floor(hash(ox, oy, k) * 13);
    const y = Math.floor(hash(ox, oy, k + 10) * 13);
    rect(p, x, y, 3, 1, teinte);
  }

  // scintillement animé : deux pixels qui se déplacent lentement
  const phase = (frame + Math.floor(h * 4)) % 4;
  const sy = 3 + ((phase * 3) % 11);
  const sx = 2 + Math.floor(hash(ox, oy, 7) * 11);
  p(sx, sy, PALETTE.ecume);
  if (phase % 2 === 0) p(sx + 2, sy, '#9fd0e4');
}

// écume sur les bords : dirs = {n,s,e,o} vaut true si la case voisine est terrestre
export function dessineEcume(ctx, ox, oy, dirs, frame) {
  const p = peintre(ctx, ox, oy);
  const clignote = frame % 3 !== 0;
  if (dirs.n) for (let x = 0; x < TILE; x += 2) if (clignote || x % 4) p(x, 0, PALETTE.ecume);
  if (dirs.s) for (let x = 1; x < TILE; x += 2) if (clignote || x % 4) p(x, TILE - 1, PALETTE.ecume);
  if (dirs.o) for (let y = 0; y < TILE; y += 2) if (clignote || y % 4) p(0, y, PALETTE.ecume);
  if (dirs.e) for (let y = 1; y < TILE; y += 2) if (clignote || y % 4) p(TILE - 1, y, PALETTE.ecume);
}

// --- sable ------------------------------------------------------------------
export function dessineSable(ctx, ox, oy, h) {
  const p = peintre(ctx, ox, oy);
  rect(p, 0, 0, TILE, TILE, PALETTE.sable);
  for (let k = 0; k < 5; k += 1) {
    const x = Math.floor(hash(ox, oy, k + 20) * TILE);
    const y = Math.floor(hash(ox, oy, k + 30) * TILE);
    p(x, y, PALETTE.sableOmbre);
  }
}

// --- île (herbe) ------------------------------------------------------------
export function dessineIle(ctx, ox, oy, h, variante, frame) {
  const p = peintre(ctx, ox, oy);
  rect(p, 0, 0, TILE, TILE, PALETTE.herbe);
  for (let k = 0; k < 7; k += 1) {
    const x = Math.floor(hash(ox, oy, k + 40) * TILE);
    const y = Math.floor(hash(ox, oy, k + 50) * TILE);
    p(x, y, hash(ox, oy, k) > 0.5 ? PALETTE.herbeSombre : PALETTE.herbeClair);
  }
  if (variante === 'palmier') dessinePalmier(ctx, ox + 4, oy + 3, frame, h);
  else if (variante === 'rocher') dessineRocher(ctx, ox + 5, oy + 6);
  else if (variante === 'hutte') dessineHutte(ctx, ox + 3, oy + 4, h);
}

function dessinePalmier(ctx, ox, oy, frame, h) {
  const p = peintre(ctx, ox, oy);
  const balance = (frame + Math.floor(h * 3)) % 2 === 0 ? 0 : 1;
  for (let i = 0; i < 5; i += 1) p(1 + (i > 2 ? balance : 0), 5 + i, PALETTE.tronc);
  // palmes
  const feuilles = [
    [-2, 0], [3, 0], [-1, -2], [2, -2], [0, -3],
  ];
  feuilles.forEach(([dx, dy]) => {
    p(1 + dx, 5 + dy, PALETTE.feuille);
    p(2 + dx, 5 + dy, PALETTE.feuilleClair);
  });
  p(1, 4, PALETTE.feuilleClair);
}

function dessineRocher(ctx, ox, oy) {
  const p = peintre(ctx, ox, oy);
  rect(p, 0, 1, 4, 2, PALETTE.rocher);
  rect(p, 1, 0, 2, 1, PALETTE.rocherClair);
  rect(p, 0, 3, 4, 1, PALETTE.rocherOmbre);
  p(3, 1, PALETTE.rocherOmbre);
}

function dessineHutte(ctx, ox, oy, h) {
  const p = peintre(ctx, ox, oy);
  rect(p, 1, 2, 5, 3, PALETTE.mur);
  rect(p, 0, 1, 7, 1, PALETTE.toitOmbre);
  rect(p, 1, 0, 5, 1, PALETTE.toit);
  p(3, 3, '#3b2a1c');
  if (h > 0.6) p(5, 1, PALETTE.toitOmbre);
}

// --- récif ------------------------------------------------------------------
export function dessineRecif(ctx, ox, oy, h, frame) {
  const p = peintre(ctx, ox, oy);
  rect(p, 0, 0, TILE, TILE, PALETTE.ocean);
  const forme = [
    [3, 6], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6],
    [4, 5], [5, 5], [6, 5], [7, 5], [9, 7], [2, 7],
  ];
  forme.forEach(([x, y], i) => p(x, y, i % 3 === 0 ? PALETTE.recifClair : PALETTE.recif));
  rect(p, 4, 8, 4, 1, PALETTE.recifOmbre);
  if ((frame + Math.floor(h * 5)) % 3 === 0) p(6, 4, PALETTE.ecume);
}

// --- rendu en deux couches (fond statique + animation) ---------------------
// Le fond est dessiné une seule fois dans un canvas hors écran, puis recopié à chaque
// image ; seuls les pixels vivants (eau, écume, palmes) sont redessinés par-dessus.
// Sans ça, la boucle repeignait 960 tuiles × ~30 rectangles quatre fois par seconde.

function fondOcean(p, ox, oy, h) {
  rect(p, 0, 0, TILE, TILE, PALETTE.ocean);
  const teinte = h > 0.55 ? PALETTE.oceanFonce : PALETTE.oceanClair;
  for (let k = 0; k < 3; k += 1) {
    const x = Math.floor(hash(ox, oy, k) * 13);
    const y = Math.floor(hash(ox, oy, k + 10) * 13);
    rect(p, x, y, 3, 1, teinte);
  }
}

export function dessineFond(ctx, ox, oy, cel, h) {
  const p = peintre(ctx, ox, oy);
  if (!cel || cel.t === 'ocean') { fondOcean(p, ox, oy, h); return; }
  if (cel.t === 'sable') { dessineSable(ctx, ox, oy, h); return; }
  if (cel.t === 'recif') {
    rect(p, 0, 0, TILE, TILE, PALETTE.ocean);
    const forme = [
      [3, 6], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6],
      [4, 5], [5, 5], [6, 5], [7, 5], [9, 7], [2, 7],
    ];
    forme.forEach(([x, y], i) => p(x, y, i % 3 === 0 ? PALETTE.recifClair : PALETTE.recif));
    rect(p, 4, 8, 4, 1, PALETTE.recifOmbre);
    return;
  }
  if (cel.t === 'ile') {
    rect(p, 0, 0, TILE, TILE, PALETTE.herbe);
    for (let k = 0; k < 7; k += 1) {
      const x = Math.floor(hash(ox, oy, k + 40) * TILE);
      const y = Math.floor(hash(ox, oy, k + 50) * TILE);
      p(x, y, hash(ox, oy, k) > 0.5 ? PALETTE.herbeSombre : PALETTE.herbeClair);
    }
    if (cel.v === 'rocher') dessineRocher(ctx, ox + 5, oy + 6);
    else if (cel.v === 'hutte') dessineHutte(ctx, ox + 3, oy + 4, h);
    return;
  }
  fondOcean(p, ox, oy, h);
}

// dirs = {n,s,e,o} : la case voisine est-elle terrestre (pour l'écume)
export function dessineAnime(ctx, ox, oy, cel, h, frame, dirs) {
  const p = peintre(ctx, ox, oy);

  if (!cel || cel.t === 'ocean') {
    const phase = (frame + Math.floor(h * 4)) % 4;
    const sy = 3 + ((phase * 3) % 11);
    const sx = 2 + Math.floor(hash(ox, oy, 7) * 11);
    p(sx, sy, PALETTE.ecume);
    if (phase % 2 === 0) p(sx + 2, sy, '#9fd0e4');

    if (dirs && (dirs.n || dirs.s || dirs.e || dirs.o)) {
      const clignote = frame % 3 !== 0;
      if (dirs.n) for (let x = 0; x < TILE; x += 2) if (clignote || x % 4) p(x, 0, PALETTE.ecume);
      if (dirs.s) for (let x = 1; x < TILE; x += 2) if (clignote || x % 4) p(x, TILE - 1, PALETTE.ecume);
      if (dirs.o) for (let y = 0; y < TILE; y += 2) if (clignote || y % 4) p(0, y, PALETTE.ecume);
      if (dirs.e) for (let y = 1; y < TILE; y += 2) if (clignote || y % 4) p(TILE - 1, y, PALETTE.ecume);
    }
    return;
  }

  if (cel.t === 'recif' && (frame + Math.floor(h * 5)) % 3 === 0) p(6, 4, PALETTE.ecume);

  if (cel.t === 'ile' && cel.v === 'palmier') {
    // le fond statique est recopié avant, donc l'ancienne position des palmes disparaît
    dessinePalmier(ctx, ox + 4, oy + 3, (frame + Math.floor(h * 3)) % 2, h);
  }
}

export { PALETTE };