// Un traité des Nations unies pour protéger la haute mer (2023).
// Un champ de courants agités ; dans la grande aire protégée (pointillés), les lignes s'apaisent
// et la silhouette d'une baleine, faite de quelques traits, passe lentement.
import { TAU, rgba, clamp, cycle, lerp, bruit, fbm } from '../kit.js?v=8';

const PAS_LIGNE = 14;
const TRAVERSEE = 70;

// Baleine vue de profil, tête à droite, longueur 1 : listes de points de Bézier cubiques.
const CORPS = [
  [0, 0.01],
  [-0.02, -0.08, -0.18, -0.135, -0.42, -0.12],
  [-0.6, -0.11, -0.78, -0.05, -0.88, -0.025],
  [-0.93, -0.04, -0.98, -0.07, -1.03, -0.08],
  [-1.0, -0.045, -0.98, -0.02, -0.96, -0.005],
  [-0.98, 0.01, -1.0, 0.025, -1.03, 0.04],
  [-0.98, 0.035, -0.93, 0.02, -0.88, 0.015],
  [-0.75, 0.06, -0.5, 0.12, -0.28, 0.125],
  [-0.12, 0.13, -0.02, 0.08, 0, 0.01],
];
const NAGEOIRE = [[-0.2, 0.11], [-0.28, 0.19, -0.4, 0.26, -0.47, 0.26], [-0.42, 0.2, -0.33, 0.15, -0.3, 0.12]];

export default {
  pose: 6,

  setup({ w, h, hasard, graine }) {
    const m = Math.min(w, h);
    const zone = { x: w * 0.5, y: h * 0.56, rx: w * 0.4, ry: h * 0.27 };
    const e = m * 0.042;
    const graines = [];
    for (let y = -e / 2; y < h + e; y += e) {
      for (let x = -e / 2; x < w + e; x += e) {
        const gx = x + (hasard() - 0.5) * e, gy = y + (hasard() - 0.5) * e;
        const d = Math.hypot((gx - zone.x) / zone.rx, (gy - zone.y) / zone.ry);
        graines.push({ x: gx, y: gy, calme: d < 1 });
      }
    }
    return { n: bruit(graine), zone, graines };
  },

  draw(ctx, w, h, t, { n, zone, graines }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h);
    const f = 2.6 / m, pas = m * 0.009;

    // Direction du courant : agitée au large, presque horizontale dans l'aire protégée.
    const angle = (x, y) => {
      const d = Math.hypot((x - zone.x) / zone.rx, (y - zone.y) / zone.ry);
      const c = 1 - clamp((d - 0.82) / 0.28);
      const agite = fbm(n, x * f + t * 0.02, y * f - t * 0.015, 2) * TAU * 1.3;
      const calme = 0.18 * Math.sin(x / m * 5 + y / m * 2 + t * 0.12);
      return lerp(agite, calme, c * c * (3 - 2 * c));
    };
    const large = new Path2D(), abri = new Path2D();
    for (const s of graines) {
      const p = s.calme ? abri : large;
      let x = s.x, y = s.y;
      p.moveTo(x, y);
      for (let k = 0; k < PAS_LIGNE; k++) {
        const a = angle(x, y);
        x += Math.cos(a) * pas;
        y += Math.sin(a) * pas;
        p.lineTo(x, y);
      }
    }
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = rgba(palette.encre, 0.32);
    ctx.stroke(large);
    ctx.strokeStyle = rgba(palette.vif, 0.6);
    ctx.stroke(abri);

    // Limite de l'aire protégée.
    ctx.setLineDash([m * 0.006, m * 0.012]);
    ctx.strokeStyle = rgba(palette.accent, 0.8);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(zone.x, zone.y, zone.rx, zone.ry, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // La baleine traverse l'aire en une lente nage.
    const L = Math.min(w * 0.5, m * 0.75);
    const u = cycle(t - 6 + TRAVERSEE / 2, TRAVERSEE);
    const bx = lerp(-0.05 * L, w + L * 1.05, u);
    const by = zone.y + Math.sin(t * 0.2) * m * 0.015;
    const queue = Math.sin(t * 0.7) * 0.035;
    const tr = (x, y) => [bx + x * L, by + (y + (x < -0.6 ? queue * (-x - 0.6) / 0.4 : 0)) * L];
    const tracer = (pts, ferme) => {
      const p = new Path2D();
      p.moveTo(...tr(...pts[0]));
      for (const c of pts.slice(1)) p.bezierCurveTo(...tr(c[0], c[1]), ...tr(c[2], c[3]), ...tr(c[4], c[5]));
      if (ferme) p.closePath();
      return p;
    };
    const corps = tracer(CORPS, true);
    ctx.fillStyle = palette.toile;
    ctx.fill(corps);
    ctx.strokeStyle = palette.encre;
    ctx.lineWidth = 1.4;
    ctx.lineJoin = 'round';
    ctx.stroke(corps);
    ctx.lineWidth = 1;
    ctx.stroke(tracer(NAGEOIRE, false));
    // Sillons de la gorge et œil.
    ctx.strokeStyle = rgba(palette.encre, 0.6);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.moveTo(...tr(-0.03 - i * 0.012, 0.05 + i * 0.017));
      ctx.lineTo(...tr(-0.36 + i * 0.03, 0.105 + i * 0.005));
    }
    ctx.stroke();
    ctx.fillStyle = palette.encre;
    ctx.beginPath();
    ctx.arc(...tr(-0.13, 0.02), Math.max(1.2, L * 0.006), 0, TAU);
    ctx.fill();
  },
};
