// Atelier : affiche une seule œuvre, pour la mettre au point et pour les captures (aperçus de partage).
// Adresse : atelier.html?id=crispr&t=6&l=1200&h=630&anim=1
//   t = instant montré, l et h = taille en pixels, anim=1 pour l'animer, graine et texte facultatifs.
import { monter } from './galerie.js?v=8';
import { OEUVRES } from './palettes.js?v=8';

const q = new URLSearchParams(location.search);
const id = q.get('id') || 'crispr';
const canvas = document.getElementById('toile');
const l = Number(q.get('l')) || 1200, h = Number(q.get('h')) || 630;
canvas.style.width = l + 'px';
canvas.style.height = h + 'px';
canvas.dataset.oeuvre = id;
canvas.dataset.salle = q.get('salle') || OEUVRES[id]?.salle || 'sante';
if (q.get('graine')) canvas.dataset.graine = q.get('graine');
if (q.get('texte')) canvas.dataset.texte = q.get('texte');

const debut = performance.now();
monter(canvas, {
  largeur: l, hauteur: h,
  t: q.has('t') ? Number(q.get('t')) : undefined,
  fige: q.get('anim') !== '1',
}).then(() => {
  document.documentElement.dataset.pret = '1';
  document.title = `${id} prêt en ${Math.round(performance.now() - debut)} ms`;
}).catch(err => {
  document.title = 'ERREUR ' + err.message;
  const pre = document.createElement('pre');
  pre.style.color = '#f88';
  pre.textContent = String(err.stack || err);
  document.body.append(pre);
});
