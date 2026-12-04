// La fin de la barrière des langues (2038, souvenir du futur).
// Des lignes horizontales forment une onde sonore ; là où passe un mot, la ligne s'épaissit et l'écrit.
// « Bonjour » se dit tour à tour dans dix langues : chaque mot se dissout dans l'onde, le suivant en émerge.
import { clamp, doux, rgba, melange } from '../kit.js?v=9';

const MOTS = ['bonjour', 'hello', 'hola', 'سلام', 'jambo', '你好', 'こんにちは', 'привет', 'नमस्ते', 'olá'];
const DUREE = 4.5;   // secondes par mot
const FONDU = 1.6;   // durée du passage d'un mot à l'autre
const MARGE = 7;     // lignes d'onde au-dessus et au-dessous du mot

export default {
  pose: 6,

  // Chaque mot est dessiné une fois hors écran, puis lu ligne par ligne : on garde les segments « encrés ».
  setup({ w, h }) {
    const m = Math.min(w, h);
    const pas = Math.max(2.5, m / 125);
    const F = Math.min(m * 0.22, w * 0.2);
    const rangs = Math.ceil((F * 1.5) / pas);
    const W = Math.ceil(w), H = Math.ceil(rangs * pas);
    const toile = document.createElement('canvas');
    toile.width = W;
    toile.height = H;
    const c = toile.getContext('2d', { willReadFrequently: true });
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#000';
    const mots = MOTS.map(mot => {
      c.clearRect(0, 0, W, H);
      c.font = `500 ${F}px system-ui`;
      const largeur = c.measureText(mot).width;
      if (largeur > w * 0.8) c.font = `500 ${(F * w * 0.8) / largeur}px system-ui`;
      c.fillText(mot, W / 2, H / 2);
      const data = c.getImageData(0, 0, W, H).data;
      const segments = [];
      for (let j = 0; j < rangs; j++) {
        const y = Math.min(H - 1, Math.floor((j + 0.5) * pas));
        let debut = -1;
        for (let x = 0; x <= W; x++) {
          const encre = x < W && data[(y * W + x) * 4 + 3] > 110;
          if (encre && debut < 0) debut = x;
          if (!encre && debut >= 0) { segments.push(debut - W / 2, x - W / 2, j); debut = -1; }
        }
      }
      return segments;
    });
    return { mots, pas, rangs };
  },

  draw(ctx, w, h, t, { mots, pas, rangs }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h), cx = w / 2, cy = h / 2;
    const yRang = j => cy + (j - (rangs - 1) / 2) * pas;

    // Les deux mots présents : celui qui se dissout et celui qui émerge (d = 0 net, d = 1 dissous).
    const k = Math.floor(t / DUREE);
    const tau = t - k * DUREE;
    const dissol = tau < DUREE - FONDU ? 0 : doux((tau - (DUREE - FONDU)) / FONDU);
    const emerge = tau < DUREE - FONDU ? 1 : 1 - doux((tau - (DUREE - FONDU)) / FONDU);
    const energie = 4 * dissol * emerge; // l'onde s'agite pendant le passage, s'apaise quand le mot est lisible

    // Déplacement vertical de l'onde : calme au centre quand un mot se lit, vivant sur les bords.
    const onde = (x, j) => {
      const X = (x - cx) / m;
      const bord = clamp((Math.abs(x - cx) / (w / 2) - 0.62) / 0.38);
      const amp = pas * 2.8 * (energie + 0.45 * bord);
      return amp * (0.6 * Math.sin(X * 9 - t * 1.6 + j * 0.23) + 0.4 * Math.sin(X * 23 + t * 2.1 - j * 0.11));
    };

    // Les lignes fines de l'onde.
    const dx = Math.max(6, w / 150);
    ctx.lineWidth = Math.max(0.8, pas * 0.16);
    ctx.lineCap = 'round';
    for (let j = -MARGE; j < rangs + MARGE; j++) {
      const hors = j < 0 ? -j : j >= rangs ? j - rangs + 1 : 0;
      ctx.strokeStyle = rgba(palette.doux, 0.85 * (1 - hors / (MARGE + 1)));
      ctx.beginPath();
      for (let x = 0; x <= w + dx; x += dx) {
        const y = yRang(j) + onde(x, j);
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Les mots : segments épais posés sur les lignes. En se dissolvant, ils s'étirent, ondulent et s'effacent.
    const peindre = (segments, d) => {
      if (d >= 1) return;
      ctx.strokeStyle = rgba(melange(palette.encre, palette.accent, d), (1 - d) ** 1.4);
      ctx.lineWidth = pas * 0.62 * (1 - 0.45 * d);
      ctx.beginPath();
      for (let i = 0; i < segments.length; i += 3) {
        const j = segments[i + 2];
        const x0 = cx + segments[i] * (1 + 0.7 * d), x1 = cx + segments[i + 1] * (1 + 0.7 * d);
        const brouille = x => d * pas * 3 * Math.sin((x - cx) / m * 14 + j * 0.9 + t * 2.4);
        const n = Math.max(1, Math.ceil((x1 - x0) / dx));
        for (let s = 0; s <= n; s++) {
          const x = x0 + ((x1 - x0) * s) / n;
          const y = yRang(j) + onde(x, j) + brouille(x);
          s === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    };
    const idx = i => ((i % MOTS.length) + MOTS.length) % MOTS.length;
    peindre(mots[idx(k)], dissol);
    if (dissol > 0) peindre(mots[idx(k + 1)], emerge);
  },
};
