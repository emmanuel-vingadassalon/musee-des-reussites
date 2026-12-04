// AlphaFold (2020) : prédire la forme 3D d'une protéine à partir de sa chaîne d'acides aminés.
// Une chaîne de perles, d'abord étirée en ligne irrégulière, se replie en structure compacte
// (hélices en accent, feuillets en vif, boucles à l'encre), puis se déplie : une boucle lente.
// Coordonnées en ångströms, projetées en 3D avec une perspective légère.
import { TAU, clamp, doux, cycle, lerp, melange } from '../kit.js?v=8';

const PERIODE = 28;
const DECALAGE = 10.8; // t = 6 montre la protéine repliée

const sous = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norme = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => { const n = norme(a); return [a[0] / n, a[1] / n, a[2] / n]; };
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Hélice alpha : 3,6 résidus par tour, montée 1,5 Å, rayon 2,3 Å. Brin bêta : 3,3 Å par résidu, plissé.
function helice(a, b) {
  const d = sous(b, a), u = unit(d), n = Math.round(norme(d) / 1.5) + 1;
  const v1 = unit(croix(u, Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v2 = croix(u, v1);
  return Array.from({ length: n }, (_, i) => {
    const c = Math.cos(i * 1.745) * 2.3, s = Math.sin(i * 1.745) * 2.3;
    return [0, 1, 2].map(k => a[k] + u[k] * 1.5 * i + v1[k] * c + v2[k] * s);
  });
}
function brin(a, b) {
  const d = sous(b, a), u = unit(d), n = Math.round(norme(d) / 3.3) + 1;
  return Array.from({ length: n }, (_, i) => [a[0] + u[0] * 3.3 * i, a[1] + u[1] * 3.3 * i, a[2] + u[2] * 3.3 * i + (i % 2 ? 0.9 : -0.9)]);
}

// Repliement : deux hélices au-dessus d'un feuillet de trois brins, une hélice dessous, reliés par des boucles.
function structure() {
  const elements = [
    [0, [[-17, -15, 4]]],
    [1, helice([-12, -8, 9], [12, -8, 9])],
    [2, brin([11, -4.8, 0], [-9, -4.8, 0])],
    [2, brin([-10, 0, 0], [10, 0, 0])],
    [2, brin([11, 4.8, 0], [-9, 4.8, 0])],
    [1, helice([-12, 1, -9], [12, 1, -9])],
    [1, helice([11, 9.5, 7], [-11, 9.5, 7])],
    [0, [[-16, 14, 0]]],
  ];
  const pos = [], type = [];
  elements.forEach(([ty, pts], e) => {
    if (e > 0) {
      // Boucle : courbe de Bézier qui bombe vers l'extérieur, un résidu tous les 3,2 Å environ.
      const a = pos[pos.length - 1], b = pts[0];
      const mil = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      const dir = norme(mil) > 1 ? unit(mil) : [0, 0, 1];
      const c = mil.map((v, k) => v + dir[k] * 6);
      const n = Math.max(2, Math.round(norme(sous(b, a)) / 3.2));
      for (let i = 1; i <= n; i++) {
        const s = i / (n + 1);
        pos.push([0, 1, 2].map(k => (1 - s) ** 2 * a[k] + 2 * (1 - s) * s * c[k] + s * s * b[k]));
        type.push(0);
      }
    }
    for (const p of pts) { pos.push(p); type.push(ty); }
  });
  const g = [0, 1, 2].map(k => pos.reduce((s, p) => s + p[k], 0) / pos.length);
  return { pos: pos.map(p => sous(p, g)), type };
}

export default {
  pose: 6,

  setup({ hasard }) {
    const { pos, type } = structure();
    const n = pos.length;
    const ph = Array.from({ length: 6 }, () => hasard() * TAU);
    // La chaîne dépliée : une ligne qui ondule irrégulièrement dans les trois dimensions.
    const deplie = pos.map((_, i) => [
      (i / (n - 1) - 0.5) * 124 + 1.4 * Math.sin(i * 0.9 + ph[0]),
      6 * Math.sin(i * 0.19 + ph[1]) + 3.5 * Math.sin(i * 0.53 + ph[2]),
      6 * Math.cos(i * 0.16 + ph[3]) + 3 * Math.sin(i * 0.61 + ph[4]),
    ]);
    const rayon = Math.max(...pos.map(norme));
    return { replie: pos, deplie, type, rayon };
  },

  draw(ctx, w, h, t, { replie, deplie, type, rayon }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h), n = replie.length;

    // Avancement du repliement : déplié, se replie, reste replié, se déplie.
    const u = cycle(t + DECALAGE, PERIODE);
    const g = u < 0.12 ? 0 : u < 0.5 ? doux((u - 0.12) / 0.38) : u < 0.86 ? 1 : 1 - doux((u - 0.86) / 0.14);

    // Caméra : zoom de la ligne entière vers la pelote, rotation lente autour de l'axe horizontal.
    const echelle = lerp(Math.min(w * 0.88, h * 1.5) / 128, (m * 0.4) / rayon, g);
    const rPerle = lerp(m * 0.0068, echelle * 1.15, g);
    const a = t * 0.16, b = 0.35 * Math.sin(t * 0.07) + 0.25;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const camera = lerp(420, 4.2 * rayon, g);
    const profondeur = lerp(20, rayon, g);

    const proj = [];
    for (let i = 0; i < n; i++) {
      // Les résidus du milieu de la chaîne se replient un peu avant ceux des extrémités.
      const e = doux(clamp(g * 1.3 - 0.3 * Math.abs(i / (n - 1) - 0.5) * 2));
      const p = replie[i], q = deplie[i];
      let x = lerp(q[0], p[0], e), y = lerp(q[1], p[1], e), z = lerp(q[2], p[2], e);
      // Rotation autour de x, puis légère autour de y.
      [y, z] = [y * ca - z * sa, y * sa + z * ca];
      [x, z] = [x * cb + z * sb, -x * sb + z * cb];
      const f = camera / (camera + z);
      proj.push({ x: w / 2 + x * echelle * f, y: h / 2 + y * echelle * f, z, f });
    }

    // Perles et liaisons, triées de la plus lointaine à la plus proche.
    const objets = [];
    for (let i = 0; i < n; i++) objets.push({ z: proj[i].z, i, lien: false });
    for (let i = 0; i < n - 1; i++) objets.push({ z: (proj[i].z + proj[i + 1].z) / 2 + 0.01, i, lien: true });
    objets.sort((p, q) => q.z - p.z);

    const couleurs = [palette.encre, palette.accent, palette.vif].map(c => melange(palette.encre, c, g));
    for (const o of objets) {
      const brume = clamp(o.z / profondeur * 0.5 + 0.25, 0, 0.6); // plus loin = plus proche du fond
      const p = proj[o.i];
      if (o.lien) {
        const q = proj[o.i + 1];
        ctx.strokeStyle = melange(melange(palette.doux, palette.encre, 0.35), palette.toile, brume);
        ctx.lineWidth = Math.max(1, rPerle * 0.42 * (p.f + q.f) / 2);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
      } else {
        const r = Math.max(1, rPerle * p.f);
        ctx.fillStyle = melange(couleurs[type[o.i]], palette.toile, brume);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, TAU);
        ctx.fill();
        ctx.lineWidth = Math.max(0.8, r * 0.16);
        ctx.strokeStyle = palette.toile;
        ctx.stroke();
      }
    }
  },
};
