// Exemple de référence pour écrire une œuvre (non exposé dans le musée).
// Des orbites tracées au trait : chaque point a sa vitesse, choisie une fois dans setup.
import { TAU, rgba } from '../kit.js?v=9';

export default {
  pose: 6,

  setup({ w, h, hasard }) {
    // hasard() est utilisé ici seulement : draw reste une fonction de t, sans tirage aléatoire.
    return {
      points: Array.from({ length: 60 }, () => ({
        rayon: 0.1 + hasard() * 0.38,
        vitesse: 0.05 + hasard() * 0.2,
        phase: hasard() * TAU,
      })),
    };
  },

  draw(ctx, w, h, t, { points }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, m = Math.min(w, h);
    ctx.lineWidth = 1;
    for (const p of points) {
      const a = p.phase + t * p.vitesse;
      ctx.strokeStyle = rgba(palette.doux, 0.5);
      ctx.beginPath();
      ctx.arc(cx, cy, p.rayon * m, a - 0.6, a);
      ctx.stroke();
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * p.rayon * m, cy + Math.sin(a) * p.rayon * m, 2, 0, TAU);
      ctx.fill();
    }
  },
};
