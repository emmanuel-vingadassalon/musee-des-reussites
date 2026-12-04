// 2006 — Le premier vaccin contre les papillomavirus.
// La capside du virus : 72 capsomères (anneaux de 5 sous-unités) sur une sphère qui tourne lentement.
// Des anticorps en Y arrivent un à un et se fixent à sa surface, puis la scène se vide et recommence.
import { TAU, rgba, clamp, doux, cycle } from '../kit.js?v=9';

const CYCLE = 32;

export default {
  pose: 17,

  setup({ hasard }) {
    // 72 points répartis au mieux sur la sphère : spirale de Fibonacci, puis les points se repoussent.
    const n = 72;
    const p = [];
    for (let i = 0; i < n; i++) {
      const z = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - z * z), a = i * 2.39996;
      p.push([r * Math.cos(a), r * Math.sin(a), z]);
    }
    for (let it = 0; it < 150; it++) {
      const f = p.map(() => [0, 0, 0]);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const d = [p[i][0] - p[j][0], p[i][1] - p[j][1], p[i][2] - p[j][2]];
        const d2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
        const k = 1 / (d2 * Math.sqrt(d2));
        for (let c = 0; c < 3; c++) { f[i][c] += k * d[c]; f[j][c] -= k * d[c]; }
      }
      for (let i = 0; i < n; i++) {
        for (let c = 0; c < 3; c++) p[i][c] += 0.002 * f[i][c];
        const l = Math.hypot(...p[i]);
        for (let c = 0; c < 3; c++) p[i][c] /= l;
      }
    }
    // Base locale de chaque capsomère (deux vecteurs tangents à la sphère) et orientation de l'anneau.
    const capsomeres = p.map(c => {
      const ref = Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let u = [c[1] * ref[2] - c[2] * ref[1], c[2] * ref[0] - c[0] * ref[2], c[0] * ref[1] - c[1] * ref[0]];
      const l = Math.hypot(...u);
      u = u.map(x => x / l);
      const v = [c[1] * u[2] - c[2] * u[1], c[2] * u[0] - c[0] * u[2], c[0] * u[1] - c[1] * u[0]];
      return { c, u, v, a0: hasard() * TAU };
    });
    const anticorps = Array.from({ length: 9 }, (_, i) => ({
      angle: (i * 4 / 9) * TAU + (hasard() - 0.5) * 0.25, // ordre d'arrivée dispersé autour du virus
      arrivee: 2 + i * 2.4,
    }));
    return { capsomeres, anticorps };
  },

  draw(ctx, w, h, t, { capsomeres, anticorps }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h), cx = w / 2, cy = h / 2, R = 0.25 * m;
    const c = cycle(t, CYCLE) * CYCLE;

    // Rotation lente : autour de l'axe vertical, avec une inclinaison fixe.
    const ay = t * 0.06, ax = 0.42;
    const cY = Math.cos(ay), sY = Math.sin(ay), cX = Math.cos(ax), sX = Math.sin(ax);
    const tourne = ([x, y, z]) => {
      const x1 = x * cY + z * sY, z1 = -x * sY + z * cY;
      return [x1, y * cX - z1 * sX, y * sX + z1 * cX];
    };

    // Contour de la capside.
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(palette.doux, 0.8);
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.27, 0, TAU);
    ctx.stroke();

    // Capsomères visibles, du plus lointain au plus proche (chaque sous-unité cache celles de derrière).
    const vus = [];
    for (const k of capsomeres) {
      const p = tourne(k.c);
      if (p[2] > -0.2) vus.push({ k, p });
    }
    vus.sort((a, b) => a.p[2] - b.p[2]);
    const rs = R * 0.058;
    ctx.fillStyle = palette.toile;
    for (const { k, p } of vus) {
      const u = tourne(k.u), v = tourne(k.v);
      const prof = clamp((p[2] + 0.2) / 1.2);
      ctx.strokeStyle = rgba(palette.encre, 0.2 + 0.8 * prof);
      ctx.lineWidth = 0.6 + 0.9 * prof;
      for (let s = 0; s < 5; s++) {
        const a = k.a0 + (s * TAU) / 5, co = Math.cos(a) * 0.095, si = Math.sin(a) * 0.095;
        const x = cx + (p[0] + co * u[0] + si * v[0]) * R * 1.08;
        const y = cy + (p[1] + co * u[1] + si * v[1]) * R * 1.08;
        ctx.beginPath();
        ctx.arc(x, y, rs * (0.55 + 0.45 * prof), 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Anticorps en Y : ils approchent, se fixent par leurs deux bras, puis s'éloignent en fin de cycle.
    const depart = doux(clamp((c - 27) / 4));
    const L1 = 0.07 * m, L2 = 0.065 * m, ouv = 0.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const a of anticorps) {
      const arrive = doux(clamp((c - a.arrivee) / 3.5));
      const alpha = Math.min(arrive, 1 - depart);
      if (alpha <= 0) continue;
      const contact = R * 1.3 + (1 - arrive) * 0.35 * m + depart * 0.2 * m;
      const dx = Math.cos(a.angle), dy = Math.sin(a.angle);
      const fourche = contact + L1 * Math.cos(ouv);
      const fx = cx + dx * fourche, fy = cy + dy * fourche;
      ctx.beginPath();
      for (const sgn of [-1, 1]) {
        const b = a.angle + Math.PI + sgn * ouv;
        ctx.moveTo(fx + Math.cos(b) * L1, fy + Math.sin(b) * L1);
        ctx.lineTo(fx, fy);
      }
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + dx * L2, fy + dy * L2);
      ctx.strokeStyle = rgba(palette.accent, alpha);
      ctx.lineWidth = 0.016 * m;
      ctx.stroke();
      ctx.strokeStyle = rgba(palette.toile, alpha);
      ctx.lineWidth = 0.006 * m;
      ctx.stroke();
    }
  },
};
