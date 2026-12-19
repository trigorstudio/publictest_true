// Rendu de l'archipel : une grille 2D vue du dessus, en pixel art procédural.
// Aucune dépendance. Le canvas est en résolution logique (1 px = 1 pixel de tuile),
// le navigateur l'agrandit en nearest-neighbour via image-rendering: pixelated.

import {
  TILE, hash, dessineFond, dessineAnime,
} from './pixel.js';

const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');
const statsEl = document.getElementById('stats');
const hintEl = document.getElementById('hint');
const panelEmpty = document.getElementById('panel-empty');
const panelContent = document.getElementById('panel-content');
const cellTitle = document.getElementById('cell-title');
const cellFacts = document.getElementById('cell-facts');
const cellNote = document.getElementById('cell-note');

let monde = null;
let cases = new Map();
let frame = 0;
let survol = null;
let selection = null;

// fond statique peint une seule fois, recopié à chaque image
let fond = null;
let fondCtx = null;
// cases qui bougent : évite de parcourir les 960 tuiles à chaque image
let animees = [];
let cotes = new Map();

const LIBELLES = {
  ocean: 'océan libre',
  sable: 'sable',
  ile: 'île',
  recif: 'récif',
};

const NOTES = {
  ocean: 'Case d’océan libre : on peut y poser une île, un récif, une épave, un phare — '
    + 'tant que ça raconte quelque chose de l’archipel.',
  sable: 'Bord de mer : on peut prolonger l’île, ajouter une jetée, une barque, des empreintes.',
  ile: 'Terre ferme : on peut y ajouter un arbre, une hutte, un feu de camp, un animal.',
  recif: 'Récif : on peut l’étendre, y mettre des poissons, une ancre, une statue engloutie.',
};

function estTerrestre(c) {
  return c && c.t !== 'ocean';
}

function charge() {
  return fetch('world.json', { cache: 'no-store' })
    .then((r) => r.json())
    .then((data) => {
      monde = data;
      cases = new Map();
      (data.cells || []).forEach((c) => cases.set(`${c.x},${c.y}`, { ...c, t: c.t || 'ocean' }));
      canvas.width = data.grid.w * TILE;
      canvas.height = data.grid.h * TILE;
      construitFond();
      afficheStats();
      rendre();
    });
}

// Peint une seule fois tout ce qui ne bouge pas, plus la liste des cases animées.
function construitFond() {
  const { w, h } = monde.grid;
  fond = document.createElement('canvas');
  fond.width = canvas.width;
  fond.height = canvas.height;
  fondCtx = fond.getContext('2d');
  animees = [];
  cotes = new Map();

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const c = cases.get(`${x},${y}`) || null;
      dessineFond(fondCtx, x * TILE, y * TILE, c, hash(x, y, 1));

      if (!c || c.t === 'ocean') {
        const dirs = {
          n: estTerrestre(cases.get(`${x},${y - 1}`)),
          s: estTerrestre(cases.get(`${x},${y + 1}`)),
          e: estTerrestre(cases.get(`${x + 1},${y}`)),
          o: estTerrestre(cases.get(`${x - 1},${y}`)),
        };
        cotes.set(`${x},${y}`, dirs);
        animees.push({ x, y, cel: c, dirs });
      } else if ((c.t === 'ile' && c.v === 'palmier') || c.t === 'recif') {
        animees.push({ x, y, cel: c, dirs: null });
      }
    }
  }
}

function afficheStats() {
  const total = monde.grid.w * monde.grid.h;
  const pris = cases.size;
  const parType = {};
  cases.forEach((c) => { parType[c.t] = (parType[c.t] || 0) + 1; });
  statsEl.innerHTML = [
    `<span><strong>${total}</strong> cases</span>`,
    `<span><strong>${pris}</strong> habitées (${Math.round((pris / total) * 100)} %)</span>`,
    `<span><strong>${total - pris}</strong> libres à compléter</span>`,
    `<span>grille ${monde.grid.w}×${monde.grid.h}</span>`,
    Object.entries(parType).map(([t, n]) => `<span>${LIBELLES[t] || t} : <strong>${n}</strong></span>`).join(''),
  ].join('');
}

function rendre() {
  if (!fond) return;
  // 1) on recopie le fond statique d'un seul coup
  ctx.drawImage(fond, 0, 0);

  // 2) puis seulement les pixels vivants
  for (let i = 0; i < animees.length; i += 1) {
    const a = animees[i];
    dessineAnime(ctx, a.x * TILE, a.y * TILE, a.cel, hash(a.x, a.y, 1), frame, a.dirs);
  }

  // 3) liserés de survol et de sélection
  const trace = (cell, couleur, epaisseur) => {
    if (!cell) return;
    ctx.fillStyle = couleur;
    const x = cell.x * TILE;
    const y = cell.y * TILE;
    ctx.fillRect(x, y, TILE, epaisseur);
    ctx.fillRect(x, y + TILE - epaisseur, TILE, epaisseur);
    ctx.fillRect(x, y, epaisseur, TILE);
    ctx.fillRect(x + TILE - epaisseur, y, epaisseur, TILE);
  };
  trace(selection, '#f2c14e', 2);
  if (survol && (!selection || survol.x !== selection.x || survol.y !== selection.y)) {
    trace(survol, '#ffffff88', 1);
  }
}

function caseDepuisEvent(evt) {
  const r = canvas.getBoundingClientRect();
  const echelle = canvas.width / r.width;
  const px = (evt.clientX - r.left) * echelle;
  const py = (evt.clientY - r.top) * echelle;
  const x = Math.floor(px / TILE);
  const y = Math.floor(py / TILE);
  if (x < 0 || y < 0 || x >= monde.grid.w || y >= monde.grid.h) return null;
  return { x, y };
}

function selectionne(cell) {
  selection = cell;
  const c = cases.get(`${cell.x},${cell.y}`) || { x: cell.x, y: cell.y, t: 'ocean' };
  const libre = !cases.has(`${cell.x},${cell.y}`);
  panelEmpty.hidden = true;
  panelContent.hidden = false;
  cellTitle.textContent = `Case (${c.x}, ${c.y})`;

  const lignes = [
    ['type', LIBELLES[c.t] || c.t],
    ['état', libre ? 'libre — personne ne l’a encore prise' : 'déclarée'],
  ];
  if (c.v) lignes.push(['détail', c.v]);
  if (c.by) lignes.push(['auteur', c.by]);
  if (c.at) lignes.push(['ajoutée le', String(c.at).slice(0, 10)]);
  cellFacts.innerHTML = lignes
    .map(([k, v]) => `<dt>${k}</dt><dd>${String(v)}</dd>`)
    .join('');

  cellNote.textContent = c.note || NOTES[c.t] || NOTES.ocean;

  // On transmet au protocole les données de la case : TRUE ne connaît pas ce monde,
  // c'est le projet qui décide quoi envoyer.
  const bouton = document.querySelector('true-connect');
  if (bouton) {
    bouton.setAttribute('context', JSON.stringify({
      cell: { x: c.x, y: c.y },
      name: `Case ${c.x},${c.y}`,
      // On ne décrit l'occupant que s'il existe : décrire « océan libre » comme un état
      // de la case brouille le modèle chargé de proposer la contribution.
      ...(cases.has(`${c.x},${c.y}`) ? { description: LIBELLES[c.t] || c.t } : { state: 'libre' }),
      path: 'contributions/{x},{y}.json',
    }));
  }
  hintEl.textContent = `case (${c.x}, ${c.y}) — ${LIBELLES[c.t] || c.t}`;
  rendre();
}

canvas.addEventListener('mousemove', (evt) => {
  const cell = caseDepuisEvent(evt);
  if (!cell) return;
  if (!survol || survol.x !== cell.x || survol.y !== cell.y) {
    survol = cell;
    rendre();
  }
});

canvas.addEventListener('mouseleave', () => {
  survol = null;
  rendre();
});

canvas.addEventListener('click', (evt) => {
  const cell = caseDepuisEvent(evt);
  if (cell) selectionne(cell);
});

// animation : 4 images par seconde suffisent pour l'écume et les palmes
setInterval(() => {
  if (document.hidden) return;                  // on ne peint pas un onglet invisible
  frame = (frame + 1) % 4;
  if (monde) rendre();
}, 250);

charge().catch((err) => {
  hintEl.textContent = `Monde indisponible : ${err.message}`;
});