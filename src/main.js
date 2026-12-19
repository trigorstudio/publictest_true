// Une case = un élément HTML. Les contributions sont du HTML + CSS libres, injectés
// par-dessus la grille : elles peuvent tenir sur une case ou se promener sur toute la
// carte. Aucun moteur de rendu, aucun catalogue imposé.

const statsEl = document.getElementById('stats');
const hintEl = document.getElementById('hint');
const stageEl = document.getElementById('stage');
const worldEl = document.getElementById('world');
const contribsEl = document.getElementById('contribs');
const panelEmpty = document.getElementById('panel-empty');
const panelContent = document.getElementById('panel-content');
const cellTitle = document.getElementById('cell-title');
const cellFacts = document.getElementById('cell-facts');
const cellContribs = document.getElementById('cell-contribs');

const LIBELLES = { ocean: 'océan libre', sable: 'sable', ile: 'île', recif: 'récif' };

let monde = null;
let cases = new Map();
let contributions = [];
let selection = null;

// --- nettoyage : on accepte du HTML, jamais du script ------------------------
function nettoieHtml(html) {
  const t = document.createElement('template');
  t.innerHTML = String(html || '');
  t.content.querySelectorAll('script, iframe, object, embed, link, meta, base').forEach((n) => n.remove());
  t.content.querySelectorAll('*').forEach((n) => {
    [...n.attributes].forEach((a) => {
      const nom = a.name.toLowerCase();
      const valeur = String(a.value || '').toLowerCase();
      if (nom.startsWith('on')) n.removeAttribute(a.name);
      else if ((nom === 'href' || nom === 'src' || nom === 'action') && valeur.includes('javascript:')) n.removeAttribute(a.name);
      else if (/https?:\/\//.test(valeur)) n.removeAttribute(a.name);
    });
  });
  return t.innerHTML;
}

// --- CSS : on préfixe les sélecteurs pour que les contributions ne se marchent pas dessus
function scopedCss(css, prefixe) {
  const source = String(css || '');
  let sortie = '';
  let i = 0;
  while (i < source.length) {
    const at = source.indexOf('@', i);
    const ouvrante = source.indexOf('{', i);
    if (ouvrante === -1) { sortie += source.slice(i); break; }
    if (at !== -1 && at < ouvrante) {
      // @keyframes, @media… : on garde l'at-rule telle quelle
      const nom = /^@[\w-]+/.exec(source.slice(at))[0];
      if (nom === '@media' || nom === '@supports') {
        const fin = source.indexOf('}', ouvrante);
        const interieur = source.slice(ouvrante + 1, fin);
        sortie += `${nom} ${source.slice(at + nom.length, ouvrante).trim()} {${scopedCss(interieur, prefixe)}}`;
        i = fin + 1;
        continue;
      }
      // @keyframes et autres : bloc conservé intégralement
      let profondeur = 0;
      let j = ouvrante;
      for (; j < source.length; j += 1) {
        if (source[j] === '{') profondeur += 1;
        else if (source[j] === '}') { profondeur -= 1; if (profondeur === 0) break; }
      }
      sortie += source.slice(at, j + 1);
      i = j + 1;
      continue;
    }
    const selecteurs = source.slice(i, ouvrante).trim();
    const fermante = source.indexOf('}', ouvrante);
    if (fermante === -1) { sortie += source.slice(i); break; }
    const corps = source.slice(ouvrante + 1, fermante);
    const prefixes = selecteurs.split(',').map((s) => {
      const propre = s.trim().replace(/^:root$/, ':root');
      if (!propre) return '';
      if (propre.startsWith('@')) return propre;
      return `${prefixe} ${propre}`;
    }).filter(Boolean).join(', ');
    sortie += `${prefixes} {${corps}}`;
    i = fermante + 1;
  }
  return sortie;
}

// --- construction de la grille ---------------------------------------------
function construitGrille() {
  const { w, h } = monde.grid;
  worldEl.style.setProperty('--cols', w);
  worldEl.style.setProperty('--rows', h);
  worldEl.textContent = '';
  const frag = document.createDocumentFragment();
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const c = cases.get(`${x},${y}`);
      const div = document.createElement('div');
      div.className = `cell t-${(c && c.t) || 'ocean'}`;
      div.dataset.x = String(x);
      div.dataset.y = String(y);
      if (c && c.by) div.dataset.by = c.by;
      frag.append(div);
    }
  }
  worldEl.append(frag);
}

// Ajuste la taille des cases pour que toute la carte tienne à l'écran, sans défilement.
function ajusteEchelle() {
  if (!monde) return;
  const { w, h } = monde.grid;
  const dispoL = Math.max(240, stageEl.clientWidth - 20);
  const dispoH = Math.max(200, window.innerHeight - 190);
  const cote = Math.max(8, Math.min(Math.floor(dispoL / w), Math.floor(dispoH / h)));
  document.documentElement.style.setProperty('--tuile', `${cote}px`);
}

function celluleAt(x, y) {
  return worldEl.children[y * monde.grid.w + x] || null;
}

// --- injection des contributions -------------------------------------------
function injecteContributions() {
  contribsEl.textContent = '';
  contributions.forEach((c, index) => {
    const id = `contrib-${c.slug.replace(/[^a-z0-9-]/gi, '-').toLowerCase()}`;
    const style = document.createElement('style');
    style.textContent = scopedCss(c.css, `.${id}`);
    document.head.append(style);

    const boite = document.createElement('div');
    boite.className = `contrib ${id} ${c.scope === 'world' ? 'world-scope' : 'cell-scope'}`;
    boite.innerHTML = nettoieHtml(c.html);

    if (c.scope === 'world') {
      // posé sur toute la carte : son CSS peut le promener d'un bout à l'autre
      contribsEl.append(boite);
    } else {
      const cible = c.cell ? celluleAt(c.cell.x, c.cell.y) : null;
      const hote = cible || (worldEl.children[index % worldEl.children.length] || null);
      if (hote) hote.append(boite);
    }
  });
}

// --- statistiques et panneau ------------------------------------------------
function afficheStats() {
  const total = monde.grid.w * monde.grid.h;
  const parType = {};
  cases.forEach((c) => { parType[c.t] = (parType[c.t] || 0) + 1; });
  const libres = total - cases.size;
  statsEl.innerHTML = [
    `<span><strong>${total}</strong> cases HTML</span>`,
    `<span><strong>${contributions.length}</strong> contribution(s)</span>`,
    `<span><strong>${cases.size}</strong> cases habitées</span>`,
    `<span><strong>${libres}</strong> libres</span>`,
    Object.entries(parType).map(([t, n]) => `<span>${LIBELLES[t] || t} : <strong>${n}</strong></span>`).join(''),
    `<span>grille ${monde.grid.w}×${monde.grid.h}</span>`,
  ].join('');
}

function selectionne(x, y) {
  selection = { x, y };
  [...worldEl.children].forEach((el) => el.classList.toggle('sel', +el.dataset.x === x && +el.dataset.y === y));
  const c = cases.get(`${x},${y}`);
  panelEmpty.hidden = true;
  panelContent.hidden = false;
  cellTitle.textContent = `Case (${x}, ${y})`;

  const lignes = [
    ['terrain', LIBELLES[c?.t] || c?.t || 'océan'],
    ['état', c ? 'déclarée' : 'libre — rien dessus pour l’instant'],
  ];
  if (c?.by) lignes.push(['contribution', c.by]);
  cellFacts.innerHTML = lignes.map(([k, v]) => `<dt>${k}</dt><dd>${String(v)}</dd>`).join('');

  const ici = contributions.filter((co) => co.cell && co.cell.x === x && co.cell.y === y);
  const mondiales = contributions.filter((co) => co.scope === 'world');
  cellContribs.innerHTML = [
    ...ici.map((co) => `<p class="attach">Sur cette case : <strong>${co.name}</strong></p>`),
    ...mondiales.slice(0, 3).map((co) => `<p class="attach muted">Sur toute la carte : ${co.name}</p>`),
  ].join('') || '<p class="muted">Aucune contribution ici pour le moment.</p>';

  const bouton = document.querySelector('true-connect');
  if (bouton) {
    bouton.setAttribute('context', JSON.stringify({
      cell: { x, y },
      name: `case ${x},${y}`,
      terrain: c?.t || 'ocean',
      scope: 'cell',
      base: `contributions/case-${x}-${y}`,
    }));
  }
  hintEl.textContent = `case (${x}, ${y}) — ${LIBELLES[c?.t] || 'océan libre'}`;
}

worldEl.addEventListener('click', (evt) => {
  const cell = evt.target.closest('.cell');
  if (!cell) return;
  selectionne(+cell.dataset.x, +cell.dataset.y);
});

worldEl.addEventListener('mouseover', (evt) => {
  const cell = evt.target.closest('.cell');
  if (!cell) return;
  hintEl.textContent = `case (${cell.dataset.x}, ${cell.dataset.y}) — ${LIBELLES[cases.get(`${cell.dataset.x},${cell.dataset.y}`)?.t] || 'océan libre'}`;
});

// --- démarrage --------------------------------------------------------------
Promise.all([
  fetch('world.json', { cache: 'no-store' }).then((r) => r.json()),
  fetch('contributions/index.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
]).then(([data, contribs]) => {
  monde = data;
  cases = new Map();
  (data.cells || []).forEach((c) => cases.set(`${c.x},${c.y}`, { ...c, t: c.t || 'ocean' }));
  contributions = Array.isArray(contribs) ? contribs : [];
  construitGrille();
  ajusteEchelle();
  injecteContributions();
  afficheStats();
  window.addEventListener('resize', () => { ajusteEchelle(); });
}).catch((err) => {
  hintEl.textContent = `Monde indisponible : ${err.message}`;
});