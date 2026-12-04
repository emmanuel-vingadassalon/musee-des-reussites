// AlphaGo bat Lee Sedol (2016) : un goban 19×19 au trait, les pierres se posent une à une.
// Les parties sont générées dans setup avec les vraies règles de capture ; un coup inattendu
// (une « épaule » sur la cinquième ligne) est cerclé d'accent. La partie se remplit puis recommence.
import { TAU, rgba, clamp } from '../kit.js?v=9';

const N = 19;
const COUPS = 170;      // coups par partie
const PAS = 0.34;       // secondes entre deux coups
const PAUSE = 6;        // partie pleine exposée
const FONDU = 2;        // effacement avant la suivante
const DECALAGE = 34;    // t = 6 montre une partie déjà bien avancée
const FORMES = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 0], [0, 2], [-2, 0], [0, -2],
  [2, 1], [1, 2], [-2, 1], [-1, 2], [2, -1], [1, -2], [-2, -1], [-1, -2], [3, 0], [0, 3], [-3, 0], [0, -3]];

function partie(hasard) {
  const plateau = new Int8Array(N * N);        // 0 vide, 1 noir, 2 blanc
  const occupant = new Int32Array(N * N).fill(-1);
  const coups = [];                              // { x, y, c, pris } : pris = coup qui capture la pierre
  const voisins = i => {
    const x = i % N, y = (i / N) | 0, v = [];
    if (x > 0) v.push(i - 1); if (x < N - 1) v.push(i + 1);
    if (y > 0) v.push(i - N); if (y < N - 1) v.push(i + N);
    return v;
  };
  const groupe = i => {
    const c = plateau[i], vu = new Set([i]), pile = [i];
    let lib = 0;
    while (pile.length) {
      for (const v of voisins(pile.pop())) {
        if (plateau[v] === 0) lib++;
        else if (plateau[v] === c && !vu.has(v)) { vu.add(v); pile.push(v); }
      }
    }
    return { pierres: [...vu], lib };
  };
  const jouer = (x, y) => {
    if (x < 0 || y < 0 || x >= N || y >= N) return false;
    const i = y * N + x, c = coups.length % 2 ? 2 : 1;
    if (plateau[i]) return false;
    const vs = voisins(i);
    if (vs.every(v => plateau[v] === c)) return false;   // ne bouche pas son propre œil
    plateau[i] = c;
    let prise = false;
    for (const v of vs) {
      if (plateau[v] !== 3 - c) continue;
      const g = groupe(v);
      if (g.lib) continue;
      for (const p of g.pierres) { coups[occupant[p]].pris = coups.length; plateau[p] = 0; occupant[p] = -1; }
      prise = true;
    }
    if (!prise && !groupe(i).lib) { plateau[i] = 0; return false; }  // suicide interdit
    occupant[i] = coups.length;
    coups.push({ x, y, c, pris: Infinity });
    return true;
  };

  // Ouverture : un coup dans chaque coin.
  const coins = [[3, 3], [3, 2], [2, 3], [3, 4], [4, 3]];
  for (const [sx, sy] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const [a, b] = coins[Math.floor(hasard() * coins.length)];
    jouer(sx > 0 ? a : N - 1 - a, sy > 0 ? b : N - 1 - b);
  }
  let surprise = -1;
  for (let essai = 0; coups.length < COUPS && essai < 20000; essai++) {
    // Le 37e coup : une épaule sur la cinquième ligne, en diagonale d'une pierre adverse sur la quatrième.
    if (coups.length === 36 && surprise < 0) {
      const c = 1, cand = [];
      for (const p of coups) {
        if (p.c === c || p.pris < Infinity) continue;
        for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const x = p.x + dx, y = p.y + dy;
          const l5 = v => v === 4 || v === N - 5;
          const l4 = v => v === 3 || v === N - 4;
          if ((l5(x) && l4(p.x)) || (l5(y) && l4(p.y))) cand.push([x, y]);
        }
      }
      for (const [x, y] of cand) if (jouer(x, y)) { surprise = coups.length - 1; break; }
      if (surprise >= 0) continue;
      surprise = -2;
    }
    const r = hasard();
    let x, y;
    if (r < 0.88) {
      // Jouer près d'une pierre : surtout la dernière posée (réponse locale), sinon un coup récent.
      const recent = coups.slice(-8).filter(p => p.pris === Infinity);
      const base = r < 0.6 || !recent.length ? coups[coups.length - 1] : recent[Math.floor(hasard() * recent.length)];
      const [dx, dy] = FORMES[Math.floor(hasard() * FORMES.length)];
      x = base.x + dx; y = base.y + dy;
    } else {
      // Changer de zone : un point des lignes 3 et 4, le long d'un bord.
      const ligne = hasard() < 0.5 ? 2 + Math.floor(hasard() * 2) : N - 3 - Math.floor(hasard() * 2);
      const long = 2 + Math.floor(hasard() * (N - 4));
      [x, y] = hasard() < 0.5 ? [ligne, long] : [long, ligne];
    }
    // Comme dans une vraie partie : les lignes 3 et 4 d'abord, le centre plus tard, le bord rarement.
    const bord = Math.min(x, y, N - 1 - x, N - 1 - y);
    const garde = bord === 0 ? 0.12 : bord === 1 ? 0.5 : bord <= 3 ? 1 : coups.length < 70 ? 0.35 : 0.8;
    if (hasard() > garde) continue;
    jouer(x, y);
  }
  return { coups, surprise: surprise >= 0 ? surprise : 36 };
}

export default {
  pose: 6,

  setup({ hasard }) {
    const parties = Array.from({ length: 3 }, () => partie(hasard));
    const durees = parties.map(p => p.coups.length * PAS + PAUSE + FONDU);
    return { parties, durees, total: durees.reduce((a, b) => a + b, 0) };
  },

  draw(ctx, w, h, t, { parties, durees, total }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h);
    const cell = (m * 0.9) / 20;
    const ox = w / 2 - cell * 9, oy = h / 2 - cell * 9;
    const lw = Math.max(1, m / 700);

    // Le goban : un cadre, 19 × 19 lignes, 9 points d'étoile.
    ctx.strokeStyle = rgba(palette.doux, 0.9);
    ctx.lineWidth = lw;
    ctx.strokeRect(ox - cell, oy - cell, cell * 20, cell * 20);
    ctx.strokeStyle = rgba(palette.encre, 0.32);
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + 18 * cell);
      ctx.moveTo(ox, oy + i * cell); ctx.lineTo(ox + 18 * cell, oy + i * cell);
    }
    ctx.stroke();
    ctx.fillStyle = rgba(palette.encre, 0.55);
    for (const a of [3, 9, 15]) for (const b of [3, 9, 15]) {
      ctx.beginPath(); ctx.arc(ox + a * cell, oy + b * cell, cell * 0.1, 0, TAU); ctx.fill();
    }

    // Quelle partie, à quel moment.
    let tau = (((t + DECALAGE) % total) + total) % total, g = 0;
    while (tau >= durees[g]) { tau -= durees[g]; g++; }
    const { coups, surprise } = parties[g];
    const fin = coups.length * PAS + PAUSE;
    const general = 1 - clamp((tau - fin) / FONDU);

    const r = cell * 0.47;
    for (let i = 0; i < coups.length; i++) {
      const p = coups[i];
      const pose = i * PAS;
      if (tau < pose) break;
      const entree = clamp((tau - pose) / 0.3);
      const sortie = 1 - clamp((tau - p.pris * PAS) / 0.3);
      const a = entree * sortie * general;
      if (a <= 0) continue;
      const x = ox + p.x * cell, y = oy + p.y * cell, rr = r * (0.9 + 0.1 * entree);
      ctx.beginPath();
      ctx.arc(x, y, rr, 0, TAU);
      if (p.c === 2) {
        ctx.fillStyle = rgba(palette.encre, a);
        ctx.fill();
      } else {
        // Pierre noire : le fond de la toile, cerclée d'un trait.
        ctx.fillStyle = rgba(palette.toile, a);
        ctx.fill();
        ctx.lineWidth = lw * 1.3;
        ctx.strokeStyle = rgba(palette.encre, 0.85 * a);
        ctx.stroke();
      }
      if (i === surprise) {
        ctx.lineWidth = lw * 2.5;
        ctx.strokeStyle = rgba(palette.accent, a);
        ctx.beginPath();
        ctx.arc(x, y, cell * 0.8, 0, TAU);
        ctx.stroke();
      }
    }
  },
};
