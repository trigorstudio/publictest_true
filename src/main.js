// Page noire : il n'y a rien, et tout ce que les gens ajoutent avec TRUE vient ici.
// Une contribution = du HTML + du CSS, injectés tels quels (nettoyés du script).

const hote = document.getElementById('contributions');
const centre = document.getElementById('centre');

// On accepte du HTML, jamais du script ni de ressource distante.
function nettoieHtml(html) {
  const t = document.createElement('template');
  t.innerHTML = String(html || '');
  t.content.querySelectorAll('script, iframe, object, embed, link, meta, base').forEach((n) => n.remove());
  t.content.querySelectorAll('*').forEach((n) => {
    [...n.attributes].forEach((a) => {
      const nom = a.name.toLowerCase();
      const valeur = String(a.value || '');
      const bas = valeur.toLowerCase();
      if (nom.startsWith('on')) n.removeAttribute(a.name);
      else if ((nom === 'href' || nom === 'src' || nom === 'action') && (bas.includes('javascript:') || /https?:\/\//.test(bas))) {
        n.removeAttribute(a.name);
      }
    });
  });
  return t.innerHTML;
}

// Chaque contribution est confinée à sa propre classe : elle ne peut pas casser les autres.
function scopedCss(css, prefixe) {
  const source = String(css || '');
  let sortie = '';
  let i = 0;
  while (i < source.length) {
    const ouvrante = source.indexOf('{', i);
    const at = source.indexOf('@', i);
    if (ouvrante === -1) { sortie += source.slice(i); break; }
    if (at !== -1 && at < ouvrante) {
      const nom = /^@[\w-]+/.exec(source.slice(at))[0];
      if (nom === '@media' || nom === '@supports') {
        const fin = source.indexOf('}', ouvrante);
        sortie += `${nom} ${source.slice(at + nom.length, ouvrante).trim()} {${scopedCss(source.slice(ouvrante + 1, fin), prefixe)}}`;
        i = fin + 1;
        continue;
      }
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
    const liste = selecteurs.split(',').map((s) => {
      const propre = s.trim();
      if (!propre) return '';
      return `${prefixe} ${propre}`;
    }).filter(Boolean).join(', ');
    sortie += `${liste} {${corps}}`;
    i = fermante + 1;
  }
  return sortie;
}

let rendues = new Map();

function actualiseScene(visibles) {
  // Une contribution plus récente peut en remplacer une ancienne sans la supprimer.
  const indexParSlug = new Map(visibles.map((c, index) => [c.slug, index]));
  const remplacees = new Set();
  visibles.forEach((c, index) => {
    if (!Array.isArray(c.supersedes)) return;
    c.supersedes.forEach((slug) => {
      const cible = indexParSlug.get(slug);
      if (cible !== undefined && cible < index) remplacees.add(slug);
    });
  });

  const suivantes = new Map();
  for (const c of visibles) {
    if (remplacees.has(c.slug)) continue;
    const contenu = JSON.stringify([c.html, c.css, c.buildsOn]);
    const existante = rendues.get(c.slug);
    if (existante?.contenu === contenu) {
      suivantes.set(c.slug, existante);
      continue;
    }
    const id = `contrib-${c.slug.replace(/[^a-z0-9-]/gi, '-').toLowerCase()}`;
    const style = document.createElement('style');
    style.textContent = scopedCss(c.css, `.${id}`);

    const boite = document.createElement('div');
    boite.className = `contrib ${id}`;
    boite.dataset.slug = c.slug;
    if (Array.isArray(c.buildsOn) && c.buildsOn.length) boite.dataset.buildsOn = c.buildsOn.join(',');
    boite.innerHTML = nettoieHtml(c.html);
    suivantes.set(c.slug, { boite, style, contenu });
  }

  for (const [slug, rendue] of rendues) {
    if (rendue === suivantes.get(slug)) continue;
    rendue.boite.remove();
    rendue.style.remove();
  }
  let index = 0;
  let stylePrecedent;
  for (const rendue of suivantes.values()) {
    const avant = hote.children[index++] || null;
    if (avant !== rendue.boite) hote.insertBefore(rendue.boite, avant);
    if (stylePrecedent) {
      if (stylePrecedent.nextSibling !== rendue.style) stylePrecedent.after(rendue.style);
    } else if (!rendue.style.isConnected) {
      document.head.append(rendue.style);
    }
    stylePrecedent = rendue.style;
  }
  rendues = suivantes;
  centre.classList.toggle('discret', suivantes.size > 0);
}

async function rafraichit() {
  try {
    const reponse = await fetch('/api/scene');
    if (reponse.ok) actualiseScene(await reponse.json());
  } catch { /* conserver la dernière scène valide */ }
  setTimeout(rafraichit, 10_000);
}

rafraichit();