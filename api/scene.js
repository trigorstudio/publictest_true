import { unzipSync } from 'fflate';
import { assemble } from '../tools/assembler.mjs';

const archive = 'https://codeload.github.com/trigorstudio/publictest_true/zip/refs/heads/main';
const chemin = /^publictest_true-main\/contributions\/([^/]+\.(?:html|css|json))$/;
let scene;
let lecture;

async function litScene() {
  const reponse = await fetch(archive, {
    headers: scene?.etag ? { 'If-None-Match': scene.etag } : {},
    signal: AbortSignal.timeout(8_000),
  });
  if (reponse.status === 304 && scene) return scene;
  if (!reponse.ok) throw new Error('Archive GitHub indisponible');

  const zip = unzipSync(new Uint8Array(await reponse.arrayBuffer()), {
    filter: ({ name }) => {
      const fichier = chemin.exec(name)?.[1];
      return fichier && fichier !== 'index.json';
    },
  });
  const masquees = JSON.parse(Buffer.from(zip['publictest_true-main/contributions/masquees.json']).toString('utf8'));
  if (!Array.isArray(masquees) || masquees.some((slug) => typeof slug !== 'string')) {
    throw new Error('Liste de masquage invalide');
  }
  const fichiers = new Map(Object.entries(zip).map(([nom, contenu]) => [
    chemin.exec(nom)[1], Buffer.from(contenu).toString('utf8'),
  ]));
  const { contributions } = assemble(fichiers);
  const cachees = new Set(masquees);
  scene = {
    etag: reponse.headers.get('etag'),
    visibles: contributions.filter((c) => !cachees.has(c.slug)),
  };
  return scene;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }
  try {
    lecture ??= litScene().finally(() => { lecture = undefined; });
    const { etag, visibles } = await lecture;
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=10');
    if (etag) res.setHeader('ETag', etag);
    if (etag && req.headers['if-none-match'] === etag) return res.status(304).end();
    return res.status(200).json(visibles);
  } catch {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ erreur: 'Scène momentanément indisponible' });
  }
}
