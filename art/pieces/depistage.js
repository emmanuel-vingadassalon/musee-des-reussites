// 2039 (souvenir du futur) — Le dépistage pour tous.
// Un rayon traverse une goutte ; la lumière s'ouvre en cône et se décompose en une centaine de raies fines.
// Une ligne de lecture balaie le spectre : chaque raie lue change de teinte. Puis tout recommence.
import { TAU, rgba, clamp, doux, cycle, melange } from '../kit.js?v=9';

const T = 16;

export default {
  pose: 8,

  setup({ hasard }) {
    const n = 104;
    return {
      raies: Array.from({ length: n }, (_, i) => ({
        s: (i + 0.5 + (hasard() - 0.5) * 0.7) / n,
        haut: 0.2 + 0.8 * hasard() ** 1.6,
      })),
    };
  },

  draw(ctx, w, h, t, { raies }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h), cy = h / 2, c = cycle(t, T) * T;
    const dx = Math.max(0.17 * w, 0.12 * m), rD = 0.07 * m;
    const sx = dx + rD * 1.05;                           // sortie de la lumière
    const x0 = Math.max(dx + 0.2 * m, 0.36 * w), x1 = w - 0.07 * m;
    const H = Math.min(0.32 * h, 0.45 * m);
    const demi = x => H * clamp((x - sx) / (x1 - sx)) ** 0.85; // demi-hauteur du cône

    // Rayon d'entrée, puis cône de lumière.
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(palette.encre, 0.5);
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(dx - rD, cy);
    ctx.stroke();
    ctx.strokeStyle = rgba(palette.doux, 0.5);
    ctx.beginPath();
    for (let k = -4; k <= 4; k++) {
      ctx.moveTo(sx, cy);
      ctx.lineTo(x1, cy + (k / 4) * H);
    }
    ctx.stroke();

    // Goutte : contour principal et contours intérieurs, comme les courbes de niveau d'une carte.
    const goutte = s => {
      const r = rD * s, d = 2.3 * r, ox = dx, oy = cy + rD * 0.25 * (1 - s);
      const py = -(r * r) / d, px = Math.sqrt(r * r - py * py), a1 = Math.atan2(py, px);
      ctx.beginPath();
      ctx.moveTo(ox, oy - d);
      ctx.arc(ox, oy, r, a1, Math.PI - a1);
      ctx.closePath();
    };
    goutte(1);
    ctx.fillStyle = palette.toile;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.encre;
    ctx.stroke();
    ctx.lineWidth = 1;
    for (const s of [0.74, 0.5, 0.27]) {
      goutte(s);
      ctx.strokeStyle = rgba(palette.accent, 0.25 + 0.5 * (1 - s));
      ctx.stroke();
    }

    // Ligne de lecture : balaie de 1,5 s à 13 s ; les raies lues reprennent leur teinte en fin de cycle.
    const avance = clamp((c - 1.5) / 11.5);
    const xr = x0 - 0.02 * m + avance * (x1 - x0 + 0.04 * m);
    const lu = 1 - doux(clamp((c - 14.2) / 1.6));
    const presence = clamp((c - 1.5) / 0.6) * (1 - clamp((c - 13) / 0.6));
    const sigma = 0.02 * m;

    const lues = new Path2D(), aLire = new Path2D();
    ctx.lineWidth = Math.max(1, 0.0022 * m);
    for (const r of raies) {
      const x = x0 + r.s * (x1 - x0), hh = demi(x) * r.haut;
      const b = presence * Math.exp(-(((x - xr) / sigma) ** 2));
      if (b > 0.05) {
        const hb = hh + (demi(x) - hh) * b * 0.7;
        ctx.strokeStyle = melange(palette.accent, palette.encre, b);
        ctx.beginPath();
        ctx.moveTo(x, cy - hb);
        ctx.lineTo(x, cy + hb);
        ctx.stroke();
        continue;
      }
      const p = (c < 13 ? x < xr : true) && c >= 1.5 ? lues : aLire;
      p.moveTo(x, cy - hh);
      p.lineTo(x, cy + hh);
    }
    ctx.strokeStyle = rgba(palette.doux, 1);
    ctx.stroke(aLire);
    ctx.strokeStyle = melange(palette.doux, palette.accent, lu);
    ctx.stroke(lues);

    // Graduation discrète sous le spectre.
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(palette.encre, 0.3);
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const x = x0 + (i / 20) * (x1 - x0), l = i % 5 ? 0.012 * m : 0.024 * m;
      ctx.moveTo(x, cy + H + 0.03 * m);
      ctx.lineTo(x, cy + H + 0.03 * m + l);
    }
    ctx.stroke();

    if (presence > 0) {
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = rgba(palette.vif, presence);
      ctx.beginPath();
      ctx.moveTo(xr, cy - H - 0.03 * m);
      ctx.lineTo(xr, cy + H + 0.03 * m);
      ctx.moveTo(xr - 0.012 * m, cy - H - 0.03 * m);
      ctx.lineTo(xr + 0.012 * m, cy - H - 0.03 * m);
      ctx.stroke();
    }
  },
};
