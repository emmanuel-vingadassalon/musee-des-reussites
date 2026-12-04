// 2020 — Les vaccins à ARN messager.
// Un long ruban d'ARN, ses codons en quatre teintes, glisse à travers un ribosome. À chaque codon lu,
// une perle de la même teinte sort par le haut : la chaîne s'allonge et se replie en protéine « spike »
// (une tige et une tête à trois lobes), qui se détache puis s'efface. En boucle.
import { TAU, rgba, clamp, doux, cycle, melange } from '../kit.js?v=9';

const T = 28;   // secondes par cycle (un codon lu par seconde)
const K = 28;   // codons par motif du ruban
const N = 22;   // perles de la protéine : 6 pour la tige, 16 pour la tête

export default {
  pose: 21.5,

  setup({ hasard }) {
    return { codons: Array.from({ length: K }, () => Math.floor(hasard() * 4)) };
  },

  draw(ctx, w, h, t, { codons }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h), rx = w / 2, ry = h * 0.68;
    const teintes = [palette.accent, palette.vif, palette.encre, melange(palette.doux, palette.encre, 0.4)];
    const c = cycle(t, T) * T;
    const pc = 0.052 * m;            // longueur d'un codon
    const defile = (c / T) * K * pc; // le ruban avance d'un motif complet par cycle

    // Ruban : droit dans le ribosome, ondulant de part et d'autre.
    const yRuban = x => {
      const env = doux(clamp((Math.abs(x - rx) - 0.13 * m) / (0.3 * m)));
      return ry + env * 0.06 * m * Math.sin((TAU * (x - rx + defile)) / ((K * pc) / 2));
    };
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(palette.encre, 0.35);
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) x ? ctx.lineTo(x, yRuban(x)) : ctx.moveTo(x, yRuban(x));
    ctx.stroke();

    ctx.lineWidth = 0.016 * m;
    ctx.lineCap = 'round';
    const j0 = Math.floor((defile - rx) / pc) - 1, j1 = Math.ceil((defile + w - rx) / pc) + 1;
    for (let j = j0; j <= j1; j++) {
      const xa = rx + j * pc - defile + pc * 0.18, xb = xa + pc * 0.64;
      ctx.strokeStyle = teintes[codons[((j % K) + K) % K]];
      ctx.beginPath();
      for (let k = 0; k <= 3; k++) {
        const x = xa + ((xb - xa) * k) / 3;
        k ? ctx.lineTo(x, yRuban(x)) : ctx.moveTo(x, yRuban(x));
      }
      ctx.stroke();
    }

    // Protéine : la perle k sort quand le codon k a été lu ; chaque perle avance de place en place.
    const ex = rx, ey = ry - 0.13 * m, d = 0.042 * m, Rc = 0.12 * m;
    // Tête en trèfle (trois lobes, comme le trimère de la protéine spike) posée sur la tige.
    const place = j => {
      if (j <= 6) return [ex, ey - (j - 0.6) * d];
      const a = Math.PI / 2 + ((j - 6) / (N - 5)) * TAU;
      const r = Rc * (0.35 + 0.65 * (0.5 + 0.5 * Math.cos(3 * (a + Math.PI / 2))));
      return [ex + Math.cos(a) * r, ey - 5.4 * d - 0.35 * Rc + Math.sin(a) * r];
    };
    const interp = p => {
      const i = Math.floor(p), f = p - i, a = place(i), b = place(i + 1);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    const P = clamp(c, 0, N);
    const libere = doux(clamp((c - 23) / 4));
    const alpha = 1 - libere, monte = libere * 0.18 * m;
    if (alpha > 0.01) {
      const perles = [];
      for (let k = 0; k < N && k < P; k++) {
        const [x, y] = interp(Math.min(P - k, N));
        perles.push([x, y - monte, teintes[codons[k % K]]]);
      }
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = rgba(palette.encre, 0.6 * alpha);
      ctx.beginPath();
      perles.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      for (const [x, y, col] of perles) {
        ctx.fillStyle = rgba(col, alpha);
        ctx.beginPath();
        ctx.arc(x, y, 0.014 * m, 0, TAU);
        ctx.fill();
      }
    }

    // Ribosome : grande sous-unité au-dessus du ruban, petite en dessous (avec quelques contours intérieurs).
    const sousUnite = (y, rxE, ryE) => {
      ctx.fillStyle = palette.mur;
      ctx.beginPath();
      ctx.ellipse(rx, y, rxE, ryE, 0, 0, TAU);
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = palette.encre;
      ctx.stroke();
      ctx.lineWidth = 1;
      for (const s of [0.72, 0.44]) {
        ctx.strokeStyle = rgba(palette.encre, s * 0.35);
        ctx.beginPath();
        ctx.ellipse(rx, y + ryE * (1 - s) * 0.3, rxE * s, ryE * s, 0, 0, TAU);
        ctx.stroke();
      }
    };
    sousUnite(ry - 0.012 * m - 0.058 * m, 0.11 * m, 0.058 * m);
    sousUnite(ry + 0.012 * m + 0.034 * m, 0.09 * m, 0.034 * m);
  },
};
