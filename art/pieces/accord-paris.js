// L'accord de Paris sur le climat (2015, COP21).
// Des lignes fines partent chacune d'un point différent du bord, convergent,
// puis avancent ensemble en un seul faisceau sous la ligne de seuil : tous tiennent sous la limite.
import { rgba, clamp, doux, cycle, lerp, bruit } from '../kit.js?v=8';

const PERIODE = 34;

export default {
  pose: 6,

  setup({ w, h, hasard, graine }) {
    const m = Math.min(w, h);
    const n = 64;
    const seuil = h * 0.42;
    const xc = w * 0.62;                  // abscisse où toutes les lignes ont rejoint le faisceau
    const haut = seuil + m * 0.03;        // haut du faisceau, juste sous le seuil
    const epaisseur = m * 0.085;
    const ondule = bruit(graine);
    const lignes = [];
    for (let i = 0; i < n; i++) {
      // Point de départ sur le bord : dessus (p de 0 à 1), gauche (1 à 2), dessous (2 à 3).
      const p = (i + 0.15 + hasard() * 0.7) / n * 3;
      let x, y, dx, dy;
      if (p < 1) { x = w * 0.52 * (1 - p); y = 0; dx = 0; dy = 1; }
      else if (p < 2) { x = 0; y = h * (p - 1); dx = 1; dy = 0; }
      else { x = w * 0.52 * (p - 2); y = h; dx = 0; dy = -1; }
      const yb = haut + epaisseur * (i / (n - 1));
      const d = Math.hypot(xc - x, yb - y);
      const c1x = x + dx * d * 0.45, c1y = y + dy * d * 0.45;
      const c2x = lerp(x, xc, 0.5), c2y = yb;
      // Courbe de Bézier échantillonnée, avec une légère hésitation qui s'éteint à l'arrivée.
      const pts = [];
      const N = 44;
      for (let k = 0; k <= N; k++) {
        const s = k / N, u = 1 - s;
        let px = u * u * u * x + 3 * u * u * s * c1x + 3 * u * s * s * c2x + s * s * s * xc;
        let py = u * u * u * y + 3 * u * u * s * c1y + 3 * u * s * s * c2y + s * s * s * yb;
        const a = ondule(i * 0.37, s * 3) * m * 0.03 * 4 * s * u;
        pts.push(px + a * 0.5, py + a);
      }
      pts.push(w + 4, yb);
      const cum = [0];
      for (let k = 2; k < pts.length; k += 2) {
        cum.push(cum[cum.length - 1] + Math.hypot(pts[k] - pts[k - 2], pts[k + 1] - pts[k - 1]));
      }
      lignes.push({ pts, cum, total: cum[cum.length - 1], retard: hasard() * 0.24, vive: i % 9 === 4 });
    }
    return { lignes, seuil };
  },

  draw(ctx, w, h, t, { lignes, seuil }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h);
    const g = cycle(t + 11, PERIODE);
    const fondu = 1 - doux(clamp((g - 0.86) / 0.12));

    // Ligne de seuil, graduée comme une règle.
    ctx.strokeStyle = rgba(palette.accent, 0.9);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, seuil);
    ctx.lineTo(w, seuil);
    const pas = m * 0.05;
    for (let x = pas / 2; x < w; x += pas) {
      ctx.moveTo(x, seuil);
      ctx.lineTo(x, seuil - m * 0.012);
    }
    ctx.stroke();

    // Lignes : chacune se trace depuis son bord jusqu'au faisceau.
    const chemins = [new Path2D(), new Path2D()];
    const tetes = new Path2D();
    for (const l of lignes) {
      const q = doux(clamp((g - l.retard) / 0.46));
      if (q <= 0) continue;
      const cible = l.total * q;
      const p = chemins[l.vive ? 1 : 0];
      const { pts, cum } = l;
      p.moveTo(pts[0], pts[1]);
      let k = 1;
      while (k < cum.length && cum[k] <= cible) { p.lineTo(pts[2 * k], pts[2 * k + 1]); k++; }
      if (k < cum.length) {
        const f = (cible - cum[k - 1]) / (cum[k] - cum[k - 1] || 1);
        const x = lerp(pts[2 * k - 2], pts[2 * k], f), y = lerp(pts[2 * k - 1], pts[2 * k + 1], f);
        p.lineTo(x, y);
        tetes.moveTo(x + 1.6, y);
        tetes.arc(x, y, 1.6, 0, Math.PI * 2);
      }
    }
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = rgba(palette.encre, 0.55 * fondu);
    ctx.stroke(chemins[0]);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = rgba(palette.vif, 0.9 * fondu);
    ctx.stroke(chemins[1]);
    ctx.fillStyle = rgba(palette.encre, 0.85 * fondu);
    ctx.fill(tetes);
  },
};
