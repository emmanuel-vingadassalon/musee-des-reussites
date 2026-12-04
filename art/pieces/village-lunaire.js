// Le premier village lunaire (2041, souvenir du futur).
// Horizon lunaire, la Terre au-dessus. Des dômes s'impriment couche par couche avec le sol lunaire :
// chaque ligne horizontale est une couche déposée par la buse d'un portique, qui avance de gauche à droite.
import { TAU, bruit, fbm, clamp, cycle, rgba } from '../kit.js?v=8';

const PERIODE = 40; // secondes : impression des dômes, pause, puis le village s'efface et recommence
const DOMES = [     // position (fraction de la largeur), profondeur (0 loin, 1 près), taille, début (s)
  { x: 0.48, z: 0.05, s: 0.36, debut: 22 },
  { x: 0.16, z: 0.2, s: 0.5, debut: 12 },
  { x: 0.6, z: 0.25, s: 0.62, debut: 7 },
  { x: 0.76, z: 0.45, s: 0.48, debut: 17, porte: true },
  { x: 0.34, z: 0.55, s: 1, debut: 0, porte: true },
];

export default {
  pose: 16,

  setup({ w, h, graine, hasard }) {
    const m = Math.min(w, h), n = bruit(graine), y0 = h * 0.64;
    // Crête de l'horizon et lignes du sol (de plus en plus espacées vers nous : perspective).
    const crete = [];
    for (let x = 0; x <= w + 6; x += 6) crete.push([x, y0 - m * 0.05 * Math.max(0, fbm(n, x * 1.6 / m, 0.5, 4) + 0.2)]);
    const sol = new Path2D();
    for (let j = 1; j <= 16; j++) {
      const y = y0 + (h - y0) * Math.pow(j / 16, 1.7), amp = m * 0.004 * (1 + j * 0.3);
      for (let x = 0; x <= w + 8; x += 8) {
        const yy = y + n(x * 3 / m, j * 3.1) * amp;
        x ? sol.lineTo(x, yy) : sol.moveTo(x, yy);
      }
    }
    const crateres = Array.from({ length: 4 }, () => {
      const p = 0.5 + hasard() * 0.4;
      return { x: w * (0.08 + hasard() * 0.84), y: y0 + (h - y0) * p, rx: m * (0.03 + hasard() * 0.04) * p, q: 0.16 + p * 0.1 };
    });
    const ex = w * 0.8, ey = y0 * 0.32, er = m * 0.07;
    const etoiles = [];
    while (etoiles.length < 80) {
      const x = hasard() * w, y = hasard() * (y0 - m * 0.08);
      if (Math.hypot(x - ex, y - ey) > er * 1.4) etoiles.push([x, y, hasard() < 0.3]);
    }
    return { m, y0, crete, sol, crateres, etoiles, ex, ey, er };
  },

  draw(ctx, w, h, t, e, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const { m, y0, ex, ey, er } = e;

    // Ciel : étoiles fixes, points fins.
    for (const fort of [false, true]) {
      ctx.fillStyle = rgba(palette.encre, fort ? 0.8 : 0.35);
      ctx.beginPath();
      for (const [x, y, f] of e.etoiles) if (f === fort) ctx.rect(x - 0.6, y - 0.6, 1.2, 1.2);
      ctx.fill();
    }

    // La Terre : contour, et partie éclairée hachurée de lignes horizontales.
    ctx.strokeStyle = rgba(palette.vif, 0.5);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(ex, ey, er, -Math.PI / 2, Math.PI / 2);
    ctx.ellipse(ex, ey, er * 0.4, er, 0, Math.PI / 2, Math.PI * 1.5);
    ctx.clip();
    ctx.strokeStyle = rgba(palette.vif, 0.8);
    ctx.beginPath();
    for (let y = ey - er; y < ey + er; y += 2.6) { ctx.moveTo(ex - er, y); ctx.lineTo(ex + er, y); }
    ctx.stroke();
    ctx.restore();

    // Horizon, sol, cratères.
    ctx.strokeStyle = rgba(palette.encre, 0.55);
    ctx.beginPath();
    e.crete.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.strokeStyle = rgba(palette.doux, 0.8);
    ctx.lineWidth = 0.7;
    ctx.stroke(e.sol);
    for (const c of e.crateres) {
      ctx.fillStyle = palette.toile;
      ctx.strokeStyle = rgba(palette.doux, 1);
      ctx.beginPath(); ctx.ellipse(c.x, c.y, c.rx, c.rx * c.q, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = rgba(palette.encre, 0.3);
      ctx.beginPath(); ctx.ellipse(c.x, c.y + c.rx * c.q * 0.15, c.rx * 0.85, c.rx * c.q * 0.75, 0, Math.PI, TAU); ctx.stroke();
    }

    // Les dômes, du plus lointain au plus proche, imprimés couche par couche.
    const S = cycle(t, PERIODE) * PERIODE;
    const fondu = 1 - clamp((S - 37) / 2.5);
    const dl = Math.max(2.5, m * 0.0075);
    for (const d of DOMES) {
      const W = m * 0.34 * d.s, H = W * 0.42, x = w * d.x, base = y0 + d.z * (h - y0) * 0.45;
      const n = Math.max(8, Math.round(H / dl)), pas = H / n;
      const prog = clamp((S - d.debut) / (5 + 4 * d.s)) * n;
      // Emprise au sol, avant et pendant l'impression.
      ctx.globalAlpha = fondu;
      ctx.strokeStyle = rgba(palette.encre, 0.25);
      ctx.lineWidth = 0.8;
      ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.ellipse(x, base, W / 2, W * 0.05, 0, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      if (prog <= 0 || fondu <= 0) continue;
      const pleines = Math.floor(prog), frac = prog - pleines, finie = pleines >= n;
      const yHaut = base - (finie ? n : pleines + 1) * pas;
      // La partie imprimée cache ce qui est derrière.
      ctx.save();
      ctx.beginPath(); ctx.rect(x - W / 2 - 1, yHaut, W + 2, base - yHaut + 1); ctx.clip();
      ctx.fillStyle = palette.toile;
      ctx.beginPath(); ctx.ellipse(x, base, W / 2, H, 0, Math.PI, TAU); ctx.fill();
      ctx.restore();
      const demi = i => (W / 2) * Math.sqrt(Math.max(0, 1 - (((i + 0.5) * pas) / H) ** 2));
      const porteX = x + W * 0.12, porteL = W * 0.07, porteH = H * 0.4;
      const couche = (i, x1, x2) => {
        const y = base - (i + 0.5) * pas;
        if (d.porte && (i + 0.5) * pas < porteH && x2 > porteX - porteL) { // la porte reste ouverte
          if (x1 < porteX - porteL) { ctx.moveTo(x1, y); ctx.lineTo(porteX - porteL, y); }
          if (x2 > porteX + porteL) { ctx.moveTo(Math.max(x1, porteX + porteL), y); ctx.lineTo(x2, y); }
        } else { ctx.moveTo(x1, y); ctx.lineTo(x2, y); }
      };
      ctx.strokeStyle = rgba(palette.encre, 0.75);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < Math.min(pleines, n); i++) couche(i, x - demi(i), x + demi(i));
      ctx.stroke();
      if (finie) continue;
      // Couche en cours, la buse et le portique.
      const hw = demi(pleines), xb = x - hw + 2 * hw * frac, yc = base - (pleines + 0.5) * pas;
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); couche(pleines, x - hw, xb); ctx.stroke();
      const g = m * 0.014, yPont = yc - m * 0.03;
      ctx.strokeStyle = rgba(palette.encre, 0.5);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - W / 2 - g, base); ctx.lineTo(x - W / 2 - g, yPont);
      ctx.lineTo(x + W / 2 + g, yPont); ctx.lineTo(x + W / 2 + g, base);
      ctx.moveTo(xb, yPont); ctx.lineTo(xb, yc - 2);
      ctx.stroke();
      ctx.fillStyle = palette.accent;
      ctx.fillRect(xb - 1.5, yPont - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;
  },
};
