// La couche d'ozone se répare (2023).
// Vue polaire de l'Antarctique en courbes de niveau : chaque saison le trou s'ouvre puis se referme,
// et d'un cycle à l'autre il devient plus petit. Les points du bas gardent la mémoire des saisons.
import { TAU, rgba, clamp, cycle, lerp, bruit, fbm } from '../kit.js?v=8';

const SAISON = 10;     // secondes par saison
const SAISONS = 6;     // nombre de saisons avant de recommencer (le trou est fermé à la jonction)
const ANNEAUX = 18;
const PAS = 120;

const tailleSaison = k => lerp(0.6, 0.16, k / (SAISONS - 1));

export default {
  pose: 6,

  setup({ graine }) {
    const n = bruit(graine);
    // Contour du continent : fixe, tiré une seule fois.
    const continent = Array.from({ length: PAS }, (_, i) => {
      const a = i / PAS * TAU;
      return 0.2 * (1 + 0.4 * fbm(n, Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + 5, 3));
    });
    return { n, continent };
  },

  draw(ctx, w, h, t, { n, continent }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h);
    const R = m * 0.42, cx = w / 2, cy = h / 2;
    const tt = t + 3 * SAISON;
    const k = Math.floor(tt / SAISON) % SAISONS;
    const ph = cycle(tt, SAISON);
    const Hs = R * tailleSaison(k) * Math.sin(Math.PI * ph) ** 2;

    // Graticule : parallèles et méridiens.
    ctx.strokeStyle = rgba(palette.doux, 0.7);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      ctx.moveTo(cx + Math.cos(a) * R * 0.04, cy + Math.sin(a) * R * 0.04);
      ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    }
    for (const f of [1 / 3, 2 / 3]) { ctx.moveTo(cx + R * f, cy); ctx.arc(cx, cy, R * f, 0, TAU); }
    ctx.stroke();

    // Continent.
    ctx.strokeStyle = rgba(palette.doux, 1);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    continent.forEach((r, i) => {
      const a = i / PAS * TAU;
      ctx.lineTo(cx + Math.cos(a) * r * R, cy + Math.sin(a) * r * R);
    });
    ctx.closePath();
    ctx.stroke();

    // Bord du trou, déformé lentement.
    const H = new Float32Array(PAS);
    for (let i = 0; i < PAS; i++) {
      const a = i / PAS * TAU;
      H[i] = Hs * (1 + 0.28 * n(Math.cos(a) * 1.3 + 20, Math.sin(a) * 1.3 + tt * 0.04));
    }

    // Courbes de niveau : repoussées et serrées autour du trou.
    const gamma = 1 + 1.6 * Hs / R;
    for (let j = 0; j < ANNEAUX; j++) {
      const rho = (j + 1) / ANNEAUX * 0.94;
      const fort = j % 3 === 2;
      ctx.strokeStyle = rgba(palette.encre, fort ? 0.8 : 0.45);
      ctx.lineWidth = fort ? 1.1 : 0.7;
      ctx.beginPath();
      for (let i = 0; i < PAS; i++) {
        const a = i / PAS * TAU;
        const base = H[i] / R + (1 - H[i] / R) * rho ** gamma;
        const r = R * base * (1 + 0.035 * rho * n(j * 0.6 + Math.cos(a) * 1.5, Math.sin(a) * 1.5 + tt * 0.03));
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Le trou : contour net et hachures obliques.
    if (Hs > 1) {
      const trou = new Path2D();
      for (let i = 0; i < PAS; i++) {
        const a = i / PAS * TAU;
        trou.lineTo(cx + Math.cos(a) * H[i], cy + Math.sin(a) * H[i]);
      }
      trou.closePath();
      ctx.save();
      ctx.clip(trou);
      ctx.strokeStyle = rgba(palette.vif, 0.45);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      const e = Math.max(3, m * 0.009), lim = Hs * 1.4;
      for (let d = -lim * 2; d < lim * 2; d += e) {
        ctx.moveTo(cx + d - lim, cy + lim);
        ctx.lineTo(cx + d + lim, cy - lim);
      }
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.6;
      ctx.stroke(trou);
    }

    // Bord du disque.
    ctx.strokeStyle = rgba(palette.encre, 0.9);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.stroke();

    // Mémoire des saisons : un cercle par saison, de la taille du trou à son maximum.
    for (let s = 0; s < SAISONS; s++) {
      const a = Math.PI * (0.12 + 0.3 * s / (SAISONS - 1));
      const x = cx + Math.cos(a) * R * 1.09, y = cy + Math.sin(a) * R * 1.09;
      const rr = R * (0.006 + 0.045 * tailleSaison(s));
      ctx.beginPath();
      ctx.arc(x, y, rr, 0, TAU);
      if (s === k) { ctx.fillStyle = palette.accent; ctx.fill(); }
      else { ctx.strokeStyle = rgba(palette.encre, s < k ? 0.8 : 0.35); ctx.lineWidth = 1; ctx.stroke(); }
    }
  },
};
