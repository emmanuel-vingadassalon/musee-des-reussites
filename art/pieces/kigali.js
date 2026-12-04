// L'amendement de Kigali (2016) : réduire les HFC, gaz des réfrigérateurs et climatiseurs.
// Un serpentin de réfrigérateur parcouru de molécules à trois atomes, agitées,
// qui une à une deviennent des molécules plus légères et paisibles.
import { TAU, rgba, clamp, doux, cycle, melange } from '../kit.js?v=9';

const PERIODE = 60;
const RANGS = 6;

export default {
  pose: 6,

  setup({ w, h, hasard }) {
    const m = Math.min(w, h);
    const haut = m * 0.6, larg = Math.min(w * 0.8, m * 1.4);
    const x0 = (w - larg) / 2, x1 = x0 + larg, y0 = (h - haut) / 2;
    const dy = haut / (RANGS - 1), r = dy / 2;
    // Le serpentin : des droites horizontales reliées par des demi-cercles.
    const segs = [];
    for (let i = 0; i < RANGS; i++) {
      const y = y0 + i * dy, versDroite = i % 2 === 0;
      let a = versDroite ? x0 + r : x1 - r, b = versDroite ? x1 - r : x0 + r;
      if (i === 0) a = 0;
      if (i === RANGS - 1) b = versDroite ? w : 0;
      segs.push({ droite: true, a, b, y, len: Math.abs(b - a) });
      if (i < RANGS - 1) {
        segs.push({ droite: false, cx: versDroite ? x1 - r : x0 + r, cy: y + r, sens: versDroite ? 1 : -1, len: Math.PI * r });
      }
    }
    const total = segs.reduce((s, g) => s + g.len, 0);
    const tube = new Path2D();
    tube.moveTo(segs[0].a, segs[0].y);
    for (const g of segs) {
      if (g.droite) tube.lineTo(g.b, g.y);
      else tube.arc(g.cx, g.cy, r, -Math.PI / 2, g.sens > 0 ? Math.PI / 2 : -Math.PI * 1.5, g.sens < 0);
    }
    // Grille de fils verticaux, comme au dos d'un réfrigérateur.
    const grille = new Path2D();
    const pas = m * 0.022;
    for (let x = x0 + pas / 2; x < x1; x += pas) { grille.moveTo(x, y0 - r * 1.2); grille.lineTo(x, y0 + haut + r * 1.2); }
    const n = 24;
    const ordre = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(hasard() * (i + 1)); [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; }
    const mol = ordre.map((rang, k) => ({ k, quand: 0.08 + 0.74 * rang / (n - 1), phase: hasard() * TAU }));
    return { segs, total, tube, grille, mol, r, epais: dy * 0.42 };
  },

  draw(ctx, w, h, t, { segs, total, tube, grille, mol, r, epais }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const g = cycle(t + 14, PERIODE);
    const fondu = Math.min(clamp(g / 0.04), 1 - clamp((g - 0.93) / 0.07));

    ctx.lineWidth = 0.7;
    ctx.strokeStyle = rgba(palette.doux, 0.6);
    ctx.stroke(grille);
    ctx.lineCap = 'round';
    ctx.lineWidth = epais;
    ctx.strokeStyle = rgba(palette.encre, 0.8);
    ctx.stroke(tube);
    ctx.lineWidth = epais - 2.4;
    ctx.strokeStyle = palette.toile;
    ctx.stroke(tube);

    const pos = s => {
      for (const sg of segs) {
        if (s <= sg.len) {
          if (sg.droite) return [sg.a + Math.sign(sg.b - sg.a) * s, sg.y];
          const a = -Math.PI / 2 + sg.sens * s / r;
          return [sg.cx + Math.cos(a) * r, sg.cy + Math.sin(a) * r];
        }
        s -= sg.len;
      }
      return [-99, -99];
    };

    const ra = epais * 0.17;
    const vitesse = total / 80;
    ctx.lineCap = 'butt';
    for (const p of mol) {
      const s = ((p.k / mol.length) * total + t * vitesse) % total;
      const [x, y] = pos(s);
      const f = doux(clamp((g - p.quand) / 0.05));
      const rot = p.phase + t * 0.15 + (1 - f) * Math.sin(t * 2.4 + p.phase) * 0.6;
      // Avant : trois atomes en V, agités. Ils s'écartent et s'effacent pendant la transformation.
      if (f < 1) {
        const ecart = ra * (2.3 + f * 2.5);
        ctx.strokeStyle = rgba(palette.encre, 0.85 * (1 - f) * fondu);
        ctx.fillStyle = rgba(palette.encre, 0.85 * (1 - f) * fondu);
        ctx.lineWidth = 1;
        for (const d of [-1.05, 1.05]) {
          const ax = x + Math.cos(rot + d) * ecart, ay = y + Math.sin(rot + d) * ecart;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(rot + d) * ra, y + Math.sin(rot + d) * ra);
          ctx.lineTo(ax - Math.cos(rot + d) * ra * 0.7, ay - Math.sin(rot + d) * ra * 0.7);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(ax, ay, ra * 0.7, 0, TAU);
          ctx.fill();
        }
      }
      // Atome central : plein et clair avant, anneau léger couleur accent après.
      const c = melange(palette.encre, palette.accent, f);
      ctx.fillStyle = rgba(c, (1 - f) * 0.9 * fondu);
      ctx.beginPath();
      ctx.arc(x, y, ra * (1 - 0.2 * f), 0, TAU);
      ctx.fill();
      if (f > 0) {
        ctx.strokeStyle = rgba(palette.accent, f * fondu);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x, y, ra * 1.1, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = rgba(palette.accent, f * fondu);
        ctx.beginPath();
        ctx.arc(x, y, ra * 0.3, 0, TAU);
        ctx.fill();
      }
    }
  },
};
