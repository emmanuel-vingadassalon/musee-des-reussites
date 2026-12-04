// Curiosity se pose sur Mars (2012).
// Un relief martien en lignes de niveau (bruit fractal, calculé une seule fois) traversé par les deux
// traces des roues, qui s'allongent. Détail réel : les roues de Curiosity sont percées de trous qui
// impriment dans le sol le code Morse des lettres « JPL » (· − − −  · − − ·  · − · ·), à chaque tour de roue.
import { bruit, fbm, clamp, cycle, rgba } from '../kit.js?v=8';

const PERIODE = 48; // secondes : la traversée, une pause, puis les traces s'effacent et tout recommence
const PAS = 2;      // px entre deux points du trajet rééchantillonné
const MORSE = ['.---', '.--.', '.-..']; // J, P, L

// Motif en unités Morse : point = 1, trait = 3, 1 entre signes, 3 entre lettres, 7 après le mot.
function motifMorse() {
  const marques = [];
  let u = 0;
  for (const lettre of MORSE) {
    for (const s of lettre) {
      const l = s === '.' ? 1 : 3;
      marques.push([u, l]);
      u += l + 1;
    }
    u += 2;
  }
  return { marques, longueur: u + 4 };
}

// Lignes de niveau par « marching squares » : dans chaque case de la grille, on relie les points où le
// relief croise l'altitude cherchée. Calculé une fois, rangé dans des Path2D (rapide à redessiner).
function lignesDeNiveau(w, h, m, graine) {
  const n = bruit(graine);
  const pas = m / 70, nx = Math.ceil(w / pas) + 2, ny = Math.ceil(h / pas) + 2, f = 2.4 / m;
  const v = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = fbm(n, i * pas * f + 3.1, j * pas * f + 7.7, 5);
  const niveaux = [];
  for (let k = 0; k < 24; k++) {
    const L = -0.6 + k * 0.05, p = new Path2D();
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = v[j * nx + i], b = v[j * nx + i + 1], c = v[(j + 1) * nx + i + 1], d = v[(j + 1) * nx + i];
      const q = [];
      if ((a > L) !== (b > L)) q.push(i + (L - a) / (b - a), j);
      if ((b > L) !== (c > L)) q.push(i + 1, j + (L - b) / (c - b));
      if ((d > L) !== (c > L)) q.push(i + (L - d) / (c - d), j + 1);
      if ((a > L) !== (d > L)) q.push(i, j + (L - a) / (d - a));
      for (let r = 0; r + 3 < q.length; r += 4) {
        p.moveTo(q[r] * pas, q[r + 1] * pas);
        p.lineTo(q[r + 2] * pas, q[r + 3] * pas);
      }
    }
    niveaux.push({ p, maitresse: k % 5 === 0 });
  }
  return niveaux;
}

// Trajet du rover, rééchantillonné à pas constant : le point à la distance d est l'indice d / PAS.
function trajet(w, h, m) {
  const brut = [];
  for (let i = 0; i <= 800; i++) {
    const s = i / 800;
    brut.push([-0.12 * w + 1.24 * w * s, h * 0.56 + m * 0.13 * Math.sin(s * 5.2 + 0.6) + m * 0.04 * Math.sin(s * 11 + 2)]);
  }
  const X = [], Y = [];
  let dist = 0, k = 0;
  for (let i = 1; i < brut.length; i++) {
    const [x0, y0] = brut[i - 1], [x1, y1] = brut[i], l = Math.hypot(x1 - x0, y1 - y0);
    while (k * PAS <= dist + l) {
      const u = (k * PAS - dist) / l;
      X.push(x0 + (x1 - x0) * u); Y.push(y0 + (y1 - y0) * u); k++;
    }
    dist += l;
  }
  const N = X.length, NX = new Float32Array(N), NY = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
    const dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy) || 1;
    NX[i] = -dy / l; NY[i] = dx / l;
  }
  return { X, Y, NX, NY, N, total: (N - 1) * PAS };
}

export default {
  pose: 24,

  setup({ w, h, graine }) {
    const m = Math.min(w, h);
    return {
      niveaux: lignesDeNiveau(w, h, m, graine),
      chemin: trajet(w, h, m),
      morse: motifMorse(),
      g: m * 0.034,                      // demi-écart entre les deux traces
      tw: m * 0.026,                     // largeur d'une trace
      unite: Math.max(1.6, m * 0.0045),  // longueur d'une unité Morse dans le sol
      ws: m * 0.03,                      // écart entre deux roues d'un même côté
    };
  },

  draw(ctx, w, h, t, e, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const { niveaux, chemin, morse, g, tw, unite, ws } = e;
    const { X, Y, NX, NY, N, total } = chemin;

    // Le relief : une ligne maîtresse toutes les cinq, comme sur une carte topographique.
    for (const { p, maitresse } of niveaux) {
      ctx.strokeStyle = rgba(palette.accent, maitresse ? 0.42 : 0.2);
      ctx.lineWidth = maitresse ? 1.1 : 0.7;
      ctx.stroke(p);
    }

    const c = cycle(t, PERIODE);
    const L = clamp(c / 0.8) * total;           // longueur de trace déjà imprimée
    ctx.globalAlpha = 1 - clamp((c - 0.9) / 0.08); // les traces s'effacent avant la boucle suivante
    const voie = (o, d1, d2) => {               // segment de trace décalé de o, entre les distances d1 et d2
      const i1 = clamp(Math.floor(d1 / PAS), 0, N - 1), i2 = clamp(Math.ceil(d2 / PAS), 0, N - 1);
      ctx.moveTo(X[i1] + NX[i1] * o, Y[i1] + NY[i1] * o);
      for (let i = i1 + 1; i <= i2; i++) ctx.lineTo(X[i] + NX[i] * o, Y[i] + NY[i] * o);
    };
    ctx.lineCap = 'butt';

    // 1. Sol tassé : la bande de chaque trace efface le relief dessous.
    ctx.strokeStyle = palette.toile;
    ctx.lineWidth = tw;
    ctx.beginPath(); voie(-g, 0, L); voie(g, 0, L); ctx.stroke();

    // 2. Bords des traces et crampons (petits traits le long des bords).
    ctx.strokeStyle = rgba(palette.encre, 0.38);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (const o of [-g, g]) { voie(o - tw / 2, 0, L); voie(o + tw / 2, 0, L); }
    for (let d = 0; d < L; d += unite * 2) {
      const i = Math.floor(d / PAS);
      for (const o of [-g, g]) for (const s of [-1, 1]) {
        const a = o + s * tw / 2, b = o + s * tw * 0.24;
        ctx.moveTo(X[i] + NX[i] * a, Y[i] + NY[i] * a);
        ctx.lineTo(X[i] + NX[i] * b, Y[i] + NY[i] * b);
      }
    }
    ctx.stroke();

    // 3. Le code Morse « JPL », répété à chaque tour de roue, au milieu de chaque trace.
    ctx.strokeStyle = rgba(palette.encre, 0.92);
    ctx.lineWidth = tw * 0.3;
    ctx.beginPath();
    const periode = morse.longueur * unite;
    for (const [o, decalage] of [[-g, 0], [g, 0.37]]) {
      for (let base = -decalage * periode; base < L; base += periode) {
        for (const [u, l] of morse.marques) {
          const d1 = base + u * unite, d2 = Math.min(L, d1 + l * unite);
          if (d1 >= L) break;
          if (d2 > 0) voie(o, Math.max(0, d1), d2);
        }
      }
    }
    ctx.stroke();

    // 4. Le rover, vu de dessus : caisse, six roues, mât.
    if (L < total) {
      const i = Math.floor(L / PAS), j = Math.min(N - 1, i + 2), k = Math.max(0, i - 2);
      ctx.save();
      ctx.translate(X[i], Y[i]);
      ctx.rotate(Math.atan2(Y[j] - Y[k], X[j] - X[k]));
      ctx.fillStyle = palette.toile;
      ctx.strokeStyle = rgba(palette.encre, 0.9);
      ctx.lineWidth = 1;
      const forme = (x, y, l, H) => { ctx.beginPath(); ctx.rect(x, y, l, H); ctx.fill(); ctx.stroke(); };
      forme(-ws * 2.3, -g * 0.62, ws * 2.7, g * 1.24);
      for (let r = 0; r < 3; r++) for (const s of [-1, 1]) forme(-r * ws - ws * 0.3, s * g - tw / 2, ws * 0.6, tw);
      ctx.beginPath(); ctx.moveTo(-ws * 0.2, -g * 0.3); ctx.lineTo(ws * 0.15, -g * 0.3); ctx.stroke();
      forme(ws * 0.15, -g * 0.42, tw * 0.45, tw * 0.45);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  },
};
