// Les premières images du télescope James Webb (2022).
// Un champ profond qui dérive très lentement : galaxies elliptiques (tracées en isophotes), spirales,
// petits arcs étirés par la lentille gravitationnelle d'un amas. Quelques étoiles portent les aigrettes
// propres à Webb : 6 branches dues aux segments hexagonaux du miroir, plus 2 courtes, horizontales,
// dues au support du miroir secondaire.
import { TAU, rgba } from '../kit.js?v=9';

export default {
  pose: 6,

  setup({ w, h, hasard }) {
    const m = Math.min(w, h), marge = m * 0.22;
    const lieu = z => ({ x: hasard() * (w + 2 * marge), y: hasard() * (h + 2 * marge), z });
    const teinte = () => (hasard() < 0.6 ? 0 : hasard() < 0.6 ? 1 : 2); // 0 accent, 1 vif, 2 encre
    const spirale = r => { // deux bras en spirale logarithmique, inclinés et tournés
      const inc = 0.35 + hasard() * 0.65, rot = hasard() * TAU, sens = hasard() < 0.5 ? -1 : 1, pts = [];
      for (let bras = 0; bras < 2; bras++) {
        const bout = [];
        for (let i = 0; i <= 40; i++) {
          const th = (i / 40) * 2.6 * Math.PI, rho = r * Math.exp(0.28 * (th - 2.6 * Math.PI));
          const x = rho * Math.cos(sens * th + bras * Math.PI), y = rho * Math.sin(sens * th + bras * Math.PI) * inc;
          bout.push(x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot));
        }
        pts.push(bout);
      }
      return { pts, inc, rot };
    };
    return {
      m, marge,
      poussiere: Array.from({ length: 420 }, () => ({
        ...lieu(0.55 + hasard() * 0.25), rx: m * (0.0018 + hasard() ** 3 * 0.011),
        q: 0.35 + hasard() * 0.65, rot: hasard() * TAU, c: teinte(), fort: hasard() < 0.45,
      })),
      elliptiques: Array.from({ length: 30 }, () => ({
        ...lieu(0.85), rx: m * (0.009 + hasard() ** 2 * 0.024), q: 0.5 + hasard() * 0.5, rot: hasard() * TAU,
        c: hasard() < 0.75 ? 0 : 1,
      })),
      spirales: Array.from({ length: 9 }, () => {
        const r = m * (0.022 + hasard() ** 2 * 0.045);
        return { ...lieu(0.9), r, c: hasard() < 0.6 ? 1 : 2, ...spirale(r) };
      }),
      amas: {
        x: w * 0.62 + marge, y: h * 0.4 + marge, z: 0.85, // l'amas est placé dans le champ à la pose
        membres: Array.from({ length: 6 }, () => ({
          dx: (hasard() - 0.5) * m * 0.1, dy: (hasard() - 0.5) * m * 0.08,
          rx: m * (0.006 + hasard() * 0.01), q: 0.6 + hasard() * 0.4, rot: hasard() * TAU,
        })),
        arcs: Array.from({ length: 9 }, () => ({
          R: m * (0.08 + hasard() * 0.07), a: hasard() * TAU, len: 0.12 + hasard() * 0.28,
          ep: m * (0.002 + hasard() * 0.003), c: hasard() < 0.6 ? 1 : 0,
        })),
      },
      points: Array.from({ length: 90 }, () => ({ ...lieu(1.15), fort: hasard() < 0.3 })),
      etoiles: Array.from({ length: 6 }, (_, i) => ({ // réparties en largeur pour qu'elles restent visibles
        x: marge + w * (0.08 + (i + hasard() * 0.7) * 0.14), y: marge + h * (0.1 + hasard() * 0.8), z: 1.15,
        L: m * (0.035 + hasard() * 0.05),
      })),
    };
  },

  draw(ctx, w, h, t, e, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const { m, marge } = e;
    const couleurs = [palette.accent, palette.vif, palette.encre];
    const vx = m * 0.0035, vy = -m * 0.0012; // dérive très lente, plus rapide au premier plan (parallaxe)
    const mod = (a, b) => ((a % b) + b) % b;
    const P = o => [mod(o.x + t * vx * o.z, w + 2 * marge) - marge, mod(o.y + t * vy * o.z, h + 2 * marge) - marge];
    const ellipse = (p, x, y, rx, ry, rot) => {
      p.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
      p.ellipse(x, y, rx, ry, rot, 0, TAU);
    };

    // Petites galaxies lointaines, groupées par couleur et opacité.
    for (let c = 0; c < 3; c++) for (const fort of [false, true]) {
      const p = new Path2D();
      for (const g of e.poussiere) if (g.c === c && g.fort === fort) {
        const [x, y] = P(g); ellipse(p, x, y, g.rx, g.rx * g.q, g.rot);
      }
      ctx.fillStyle = rgba(couleurs[c], fort ? 0.8 : 0.4);
      ctx.fill(p);
    }

    // Galaxies elliptiques : trois isophotes emboîtées et un cœur.
    const isophotes = [[1, 0.22], [0.62, 0.4], [0.32, 0.7]];
    ctx.lineWidth = 0.7;
    for (let c = 0; c < 2; c++) for (const [k, a] of isophotes) {
      const p = new Path2D();
      for (const g of e.elliptiques) if (g.c === c) {
        const [x, y] = P(g); ellipse(p, x, y, g.rx * k, g.rx * g.q * k, g.rot);
      }
      ctx.strokeStyle = rgba(couleurs[c], a);
      ctx.stroke(p);
    }
    const coeurs = new Path2D();
    for (const g of e.elliptiques) { const [x, y] = P(g); ellipse(coeurs, x, y, g.rx * 0.14, g.rx * g.q * 0.14, g.rot); }
    ctx.fillStyle = rgba(palette.encre, 0.75);
    ctx.fill(coeurs);

    // Spirales.
    ctx.lineWidth = 0.8;
    for (const c of [1, 2]) {
      const p = new Path2D(), noyaux = new Path2D();
      for (const g of e.spirales) if (g.c === c) {
        const [x, y] = P(g);
        for (const bout of g.pts) {
          p.moveTo(x + bout[0], y + bout[1]);
          for (let i = 2; i < bout.length; i += 2) p.lineTo(x + bout[i], y + bout[i + 1]);
        }
        ellipse(noyaux, x, y, g.r * 0.12, g.r * 0.12 * g.inc, g.rot);
      }
      ctx.strokeStyle = rgba(couleurs[c], 0.55);
      ctx.stroke(p);
      ctx.fillStyle = rgba(couleurs[c], 0.8);
      ctx.fill(noyaux);
    }

    // L'amas et ses arcs : des galaxies lointaines étirées en croissants autour de lui.
    const [ax, ay] = P(e.amas);
    const membres = new Path2D();
    for (const g of e.amas.membres) ellipse(membres, ax + g.dx, ay + g.dy, g.rx, g.rx * g.q, g.rot);
    ctx.fillStyle = rgba(palette.accent, 0.45);
    ctx.fill(membres);
    ctx.strokeStyle = rgba(palette.accent, 0.3);
    ctx.stroke(membres);
    ctx.lineCap = 'round';
    for (const a of e.amas.arcs) {
      ctx.strokeStyle = rgba(couleurs[a.c], 0.65);
      ctx.lineWidth = a.ep;
      ctx.beginPath(); ctx.arc(ax, ay, a.R, a.a - a.len / 2, a.a + a.len / 2); ctx.stroke();
    }
    ctx.lineCap = 'butt';

    // Étoiles du premier plan : points fins, et aigrettes de diffraction sur les plus brillantes.
    for (const fort of [false, true]) {
      const p = new Path2D();
      for (const s of e.points) if (s.fort === fort) { const [x, y] = P(s); p.rect(x - 0.6, y - 0.6, 1.2, 1.2); }
      ctx.fillStyle = rgba(palette.encre, fort ? 0.85 : 0.45);
      ctx.fill(p);
    }
    const aigrettes = new Path2D(), coeursEtoiles = new Path2D();
    const branche = (x, y, ang, L, demi) => { // triangle très fin : la branche s'affine jusqu'à sa pointe
      const c = Math.cos(ang), s = Math.sin(ang);
      aigrettes.moveTo(x - s * demi, y + c * demi);
      aigrettes.lineTo(x + c * L, y + s * L);
      aigrettes.lineTo(x + s * demi, y - c * demi);
      aigrettes.closePath();
    };
    for (const s of e.etoiles) {
      const [x, y] = P(s), demi = 0.5 + s.L * 0.006;
      for (let k = 0; k < 6; k++) branche(x, y, Math.PI / 6 + k * Math.PI / 3, s.L, demi);
      for (const ang of [0, Math.PI]) branche(x, y, ang, s.L * 0.42, demi * 0.7);
      coeursEtoiles.moveTo(x + 1.8, y);
      coeursEtoiles.arc(x, y, 1.8, 0, TAU);
    }
    ctx.fillStyle = rgba(palette.encre, 0.38);
    ctx.fill(aigrettes);
    ctx.fillStyle = palette.encre;
    ctx.fill(coeursEtoiles);
  },
};
