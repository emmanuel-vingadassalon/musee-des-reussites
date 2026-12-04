// La première image d'un trou noir, M87* (2019).
// Un anneau de matière autour d'une ombre : des milliers d'arcs fins qui tournent lentement, plus vite près
// du centre (loi de Kepler). Le bas de l'anneau est plus lumineux, comme sur l'image réelle : la matière qui
// vient vers nous y brille davantage (effet Doppler). Aucun flou : la lumière vient de la densité et de
// l'opacité des traits.
import { TAU, melange, rgba } from '../kit.js?v=9';

const NB = 9; // niveaux d'opacité : les arcs de même niveau sont tracés ensemble (un seul stroke)

export default {
  pose: 6,

  setup({ hasard }) {
    const gauss = () => (hasard() + hasard() + hasard() + hasard() - 2) / 0.577; // loi normale approchée
    return {
      arcs: Array.from({ length: 2600 }, () => {
        const u = gauss();
        const r = 1 + (u > 0 ? 0.16 : 0.055) * u; // bord intérieur net, bord extérieur diffus
        return {
          r,
          a0: hasard() * TAU,
          len: 0.06 + hasard() ** 2 * 0.6,
          om: 0.035 * Math.pow(r, -1.5) * (0.85 + 0.3 * hasard()),
        };
      }),
    };
  },

  draw(ctx, w, h, t, { arcs }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h), R = m * 0.27, cx = w / 2, cy = h / 2;
    const chemins = Array.from({ length: NB }, () => new Path2D());
    for (const a of arcs) {
      const th = a.a0 + a.om * t, milieu = th + a.len / 2;
      const doppler = (1 + Math.cos(milieu - Math.PI / 2)) / 2; // 1 en bas, 0 en haut
      const dr = (a.r - 1) / 0.1;
      const v = (0.1 + 0.9 * doppler * doppler) * (0.3 + 0.7 * Math.exp(-dr * dr));
      const p = chemins[Math.min(NB - 1, (v * NB) | 0)], rr = a.r * R;
      p.moveTo(cx + rr * Math.cos(th), cy + rr * Math.sin(th));
      p.arc(cx, cy, rr, th, th + a.len);
    }
    for (let k = 0; k < NB; k++) {
      ctx.strokeStyle = rgba(melange(palette.accent, palette.encre, (k / (NB - 1)) * 0.55), 0.05 + 0.5 * (k + 1) / NB);
      ctx.lineWidth = 0.45 + 0.5 * k / NB;
      ctx.stroke(chemins[k]);
    }
  },
};
