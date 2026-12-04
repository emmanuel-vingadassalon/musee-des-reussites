// 2031 (souvenir du futur) — La poliomyélite est vaincue.
// Un champ de points s'allume ; ils s'éteignent un à un, d'abord nombreux puis de plus en plus rares,
// jusqu'au dernier. Un seul cercle s'élargit à sa place, puis la toile reste vide et calme. Boucle lente.
import { TAU, rgba, clamp, cycle, bruit, fbm } from '../kit.js?v=8';

const T = 38, DEBUT = 3, FIN = 25;

export default {
  pose: 19,

  setup({ w, h, hasard }) {
    const m = Math.min(w, h), marge = 0.08 * m, n = bruit(Math.floor(hasard() * 1e9));
    const ecart2 = (0.026 * m) ** 2;
    const pts = [];
    // Points regroupés en foyers (densité donnée par un bruit), jamais trop proches les uns des autres.
    for (let essai = 0; essai < 8000 && pts.length < 260; essai++) {
      const x = marge + hasard() * (w - 2 * marge), y = marge + hasard() * (h - 2 * marge);
      const dens = fbm(n, x / (0.22 * m), y / (0.22 * m), 3);
      if (hasard() > 0.25 + 0.75 * clamp((dens + 0.15) * 2.5)) continue;
      if (pts.some(p => (p.x - x) ** 2 + (p.y - y) ** 2 < ecart2)) continue;
      pts.push({ x, y, apparait: 0.3 + hasard() * 2 });
    }
    // Ordre d'extinction : du plus loin au plus près du dernier foyer, avec un peu de désordre.
    const dernier = pts[Math.floor(hasard() * pts.length)];
    for (const p of pts) p.cle = p === dernier ? -1 : Math.hypot(p.x - dernier.x, p.y - dernier.y) / m + 0.3 * hasard();
    pts.sort((a, b) => b.cle - a.cle);
    pts.forEach((p, i) => { p.eteint = DEBUT + (FIN - DEBUT) * (i / (pts.length - 1)) ** 1.8; });
    return { pts, dernier };
  },

  draw(ctx, w, h, t, { pts, dernier }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h), c = cycle(t, T) * T;
    const r0 = Math.max(1.6, 0.0065 * m);
    const souvenir = 1 - clamp((c - FIN - 0.5) / 6); // les traces s'effacent après le dernier

    ctx.fillStyle = palette.vif;
    ctx.beginPath();
    const traces = new Path2D();
    for (const p of pts) {
      const e = (c - p.eteint) / 1.4;
      if (e < 0) {
        const a = clamp((c - p.apparait) / 0.8);
        if (a <= 0) continue;
        ctx.moveTo(p.x + r0 * a, p.y);
        ctx.arc(p.x, p.y, r0 * a, 0, TAU);
      } else {
        traces.moveTo(p.x + r0 * 0.8, p.y);
        traces.arc(p.x, p.y, r0 * 0.8, 0, TAU);
      }
    }
    ctx.fill();
    if (souvenir > 0) {
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = rgba(palette.encre, 0.16 * souvenir);
      ctx.stroke(traces);
    }

    // Extinction : le point se contracte, un anneau fin s'en échappe.
    ctx.lineWidth = 1;
    for (const p of pts) {
      const e = (c - p.eteint) / 1.4;
      if (e < 0 || e >= 1) continue;
      ctx.fillStyle = rgba(palette.vif, 1 - e);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r0 * (1 - e), 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(palette.vif, 0.6 * (1 - e));
      ctx.beginPath();
      ctx.arc(p.x, p.y, r0 * (1 + 2 * e), 0, TAU);
      ctx.stroke();
    }

    // Après le dernier : un seul cercle s'élargit lentement à sa place, puis le calme.
    const e = (c - FIN - 1) / 10;
    if (e > 0 && e < 1) {
      ctx.strokeStyle = rgba(palette.accent, 0.55 * (1 - e));
      ctx.beginPath();
      ctx.arc(dernier.x, dernier.y, r0 * 2 + e * 0.35 * m, 0, TAU);
      ctx.stroke();
    }
  },
};
