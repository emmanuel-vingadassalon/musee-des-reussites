// 2012 — CRISPR-Cas9, les ciseaux de l'ADN.
// Une double hélice glisse puis s'arrête ; au centre, deux traits de coupe s'ouvrent, l'ancien segment
// s'en va, un segment de couleur vive prend sa place, l'hélice se referme et repart. En boucle.
import { TAU, rgba, clamp, doux, cycle, melange } from '../kit.js?v=8';

const T = 20;
const PH = (3 * TAU) / 8; // décalage entre les deux brins (sillons majeur et mineur)

export default {
  pose: 14.6,

  draw(ctx, w, h, t, _etat, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h), cx = w / 2, cy = h / 2;
    const L = 0.5 * m, A = 0.17 * m, W = 0.5 * L; // un tour d'hélice, amplitude, segment remplacé
    const c = cycle(t, T) * T;

    const defile = doux(clamp(c / 6));                                   // 0–6 s : glisse de deux tours
    const ouvre = doux(clamp((c - 6.5) / 2)) - doux(clamp((c - 15) / 2)); // coupe ouverte de 6,5 à 17 s
    const sort = doux(clamp((c - 8) / 3));                               // l'ancien segment descend
    const entre = doux(clamp((c - 11) / 3.5));                           // le nouveau arrive d'en haut
    const g = ouvre * 0.07 * m;
    const lw = Math.max(1.4, 0.007 * m);

    // Une portion d'hélice : u = position le long de la molécule, décalée de dx à l'écran.
    const piece = (u0, u1, dx, dy, brin, barreau, alpha) => {
      if (alpha <= 0.01 || u1 <= u0) return;
      const pas = L / 48;
      // Paires de bases : un barreau tous les dixièmes de tour, coupé en deux au milieu.
      ctx.lineWidth = Math.max(1, 0.0025 * m);
      ctx.strokeStyle = rgba(barreau, alpha);
      ctx.beginPath();
      for (let k = Math.ceil(u0 / (L / 10)); k * (L / 10) <= u1; k++) {
        const th = (TAU * k) / 10, x = cx + k * (L / 10) + dx;
        const y1 = cy + dy + A * Math.sin(th), y2 = cy + dy + A * Math.sin(th + PH);
        const mid = (y1 + y2) / 2, ecart = Math.sign(y2 - y1) * Math.min(2.5, Math.abs(y2 - y1) / 4);
        ctx.moveTo(x, y1); ctx.lineTo(x, mid - ecart);
        ctx.moveTo(x, mid + ecart); ctx.lineTo(x, y2);
      }
      ctx.stroke();
      // Deux brins : la partie qui passe derrière est plus pâle.
      for (const devant of [false, true]) {
        ctx.beginPath();
        for (const ph of [0, PH]) {
          // Échantillons alignés sur la grille : chaque bascule avant/arrière tombe pile sur un point.
          const i0 = Math.floor(u0 / pas), i1 = Math.ceil(u1 / pas);
          let px = 0, py = 0, pu = 0, ouvert = false;
          for (let i = i0; i <= i1; i++) {
            const u = clamp(i * pas, u0, u1);
            const x = cx + u + dx, y = cy + dy + A * Math.sin((TAU * u) / L + ph);
            if (i > i0) {
              const vu = Math.cos((TAU * (u + pu)) / 2 / L + ph) > 0 === devant;
              if (vu) {
                if (!ouvert) ctx.moveTo(px, py);
                ctx.lineTo(x, y);
              }
              ouvert = vu;
            }
            px = x; py = y; pu = u;
          }
        }
        ctx.lineWidth = devant ? lw : lw * 0.6;
        ctx.strokeStyle = rgba(brin, (devant ? 1 : 0.4) * alpha);
        ctx.stroke();
      }
    };

    const bord = w / 2 + L;
    if (c < 6.5) {
      // Glissement : le segment remplacé au cycle précédent s'éloigne vers la droite et se fond dans la molécule.
      const s = defile * 2 * L, f = 1 - defile;
      piece(-bord - s, -W / 2, s, 0, palette.encre, palette.doux, 1);
      piece(-W / 2, W / 2, s, 0, melange(palette.encre, palette.accent, f), melange(palette.doux, palette.vif, f), 1);
      piece(W / 2, bord, s, 0, palette.encre, palette.doux, 1);
    } else {
      piece(-bord, -W / 2, -g, 0, palette.encre, palette.doux, 1);
      piece(W / 2, bord, g, 0, palette.encre, palette.doux, 1);
      piece(-W / 2, W / 2, 0, sort * 0.3 * m, palette.encre, palette.doux, 1 - sort);
      piece(-W / 2, W / 2, 0, -(1 - entre) * 0.3 * m, palette.accent, palette.vif, entre);
      // Traits de coupe.
      if (ouvre > 0.01) {
        ctx.setLineDash([3, 5]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = rgba(palette.vif, 0.8 * ouvre);
        ctx.beginPath();
        for (const x of [cx - W / 2 - g / 2, cx + W / 2 + g / 2]) {
          ctx.moveTo(x, cy - A * 1.7);
          ctx.lineTo(x, cy + A * 1.7);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  },
};
