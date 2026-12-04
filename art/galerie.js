// Moteur d'exposition : affiche une œuvre générative dans un <canvas data-oeuvre="id">.
//
// Contrat d'une œuvre (fichier art/pieces/<id>.js) :
//   export default {
//     pose: 6,                                  // instant (en secondes) montré quand l'œuvre est immobile
//     setup(env) { return etat; },              // facultatif : préparer les données (env.hasard autorisé ici)
//     draw(ctx, w, h, t, etat, env) { ... },    // peindre l'image à l'instant t (secondes), en pixels CSS
//     son(audio) { ... },                       // facultatif : sonorisation (Web Audio) lancée par un bouton
//   };
// draw doit pouvoir peindre n'importe quel instant t directement (pas d'état qui s'accumule d'une image à
// l'autre) : c'est ce qui permet l'arrêt sur image, la capture et le respect de « réduire les animations ».

import { graine, hasard } from './kit.js?v=8';
import { PALETTES } from './palettes.js?v=8';

const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)');

export async function monter(canvas, options = {}) {
  const id = canvas.dataset.oeuvre;
  const module = await import(`./pieces/${id}.js?v=8`);
  const piece = module.default;
  const ctx = canvas.getContext('2d');
  const graineTexte = canvas.dataset.graine || id;
  const env = {
    palette: PALETTES[canvas.dataset.salle] || Object.values(PALETTES)[0],
    graine: graine(graineTexte),
    texte: canvas.dataset.texte || '',
  };
  const pose = options.t ?? piece.pose ?? 6;
  let w = 0, h = 0, etat = {}, visible = true, image = 0;
  let enPause = options.fige || mouvementReduit.matches;
  let netete = 1; // multiplié par la densité de l'écran : la scène 3D l'augmente pour l'œuvre regardée de près
  if (options.externe) visible = false; // la scène 3D décide elle-même quelles œuvres animer
  let origine = performance.now() - pose * 1000; // l'animation démarre à l'instant « pose »
  let tCourant = pose;

  function dimensionner() {
    const dpr = options.fige ? 1 : Math.min(window.devicePixelRatio || 1, 2) * netete;
    w = options.largeur || canvas.clientWidth || 600;
    h = options.hauteur || canvas.clientHeight || Math.round(w * 0.6);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    etat = piece.setup ? piece.setup({ ...env, w, h, hasard: hasard(env.graine) }) || {} : {};
  }

  function peindre(t) {
    tCourant = t;
    ctx.save();
    piece.draw(ctx, w, h, t, etat, { ...env, w, h });
    ctx.restore();
  }

  function boucle(maintenant) {
    image = 0;
    if (enPause || !visible || document.hidden) return;
    peindre((maintenant - origine) / 1000);
    image = requestAnimationFrame(boucle);
  }
  const relancer = () => {
    if (!image && !enPause && visible && !document.hidden) {
      origine = performance.now() - tCourant * 1000;
      image = requestAnimationFrame(boucle);
    }
  };

  dimensionner();
  peindre(pose);
  if (options.fige) return { piece };

  // Redessine si la taille change (rotation du téléphone, fenêtre redimensionnée).
  new ResizeObserver(() => {
    if (canvas.clientWidth && Math.abs(canvas.clientWidth - w) > 1) { dimensionner(); peindre(tCourant); }
  }).observe(canvas);
  // N'anime que l'œuvre visible à l'écran, et rien quand l'onglet est caché : économie de batterie.
  if (!options.externe) new IntersectionObserver(([e]) => { visible = e.isIntersecting; relancer(); }).observe(canvas);
  document.addEventListener('visibilitychange', relancer);

  // Bouton pause (critère WCAG 2.2.2 : tout mouvement de plus de 5 secondes doit pouvoir être arrêté).
  const bouton = options.bouton;
  const majBouton = () => {
    if (!bouton) return;
    bouton.textContent = enPause ? "Animer l'œuvre" : "Mettre l'œuvre en pause";
    bouton.setAttribute('aria-pressed', String(enPause));
  };
  if (bouton) {
    bouton.hidden = false;
    bouton.addEventListener('click', () => { enPause = !enPause; majBouton(); relancer(); });
    majBouton();
  }
  mouvementReduit.addEventListener('change', e => { enPause = e.matches; majBouton(); relancer(); });
  relancer();
  return {
    piece,
    animer(v) { visible = v; relancer(); },                       // œuvre proche de la caméra ou non
    pause(p) { enPause = p || mouvementReduit.matches; majBouton(); relancer(); },
    qualite(n) { if (n !== netete) { netete = n; dimensionner(); peindre(tCourant); } },
  };
}
