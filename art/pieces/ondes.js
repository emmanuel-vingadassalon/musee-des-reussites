// Les ondes gravitationnelles (2015).
// Deux trous noirs tournent l'un autour de l'autre, se rapprochent en spirale et fusionnent ; chaque crête
// d'onde part du couple et s'éloigne. En bas, le signal « chirp » se trace : fréquence et amplitude montent,
// puis tout s'arrête net. La spirale suit les lois de la relativité au premier ordre : avec τ le temps
// restant avant la fusion, la distance varie comme τ^(1/4), la phase comme τ^(5/8), l'amplitude comme τ^(-1/4).
import { TAU, clamp, cycle, rgba } from '../kit.js?v=9';

const PERIODE = 14, FUSION = 10.5; // secondes : durée de la boucle, instant de la fusion
const K = 14.5;                    // règle le nombre de tours avant la fusion (une dizaine)
const TMIN = 0.02;                 // en dessous, les deux corps n'en font plus qu'un
const M1 = 36, M2 = 29;            // masses du couple observé en 2015 (en masses solaires)

const phase = tau => -K * Math.pow(Math.max(tau, TMIN), 0.625);
const ecart = tau => Math.pow(Math.max(tau, 0) / FUSION, 0.25);
const amplitude = tau => Math.pow(Math.max(tau, TMIN) / TMIN, -0.25);
const OMEGA_FIN = 1.2 * 2 * 0.625 * K * Math.pow(TMIN, -0.375); // pulsation de l'onde juste après la fusion
const AMORTI = 0.07;               // durée d'amortissement du « ringdown »

function signal(s) { // hauteur du signal (entre -1 et 1) à l'instant s de la boucle
  const tau = FUSION - s;
  if (tau > TMIN) return amplitude(tau) * Math.cos(2 * phase(tau));
  const d = TMIN - tau;
  return Math.exp(-d / AMORTI) * Math.cos(2 * phase(TMIN) + OMEGA_FIN * d);
}

export default {
  pose: 9.4,

  draw(ctx, w, h, t, _e, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h), s = cycle(t, PERIODE) * PERIODE;
    const zone = m * 0.22, haut = h - zone;               // bande du signal, en bas
    const cx = w / 2, cy = haut / 2, r0 = Math.min(m * 0.17, haut * 0.3);
    const rmax = Math.hypot(w / 2, haut / 2) * 1.05, vitesse = rmax / 3.2;
    const apparition = clamp(s / 0.8) * (1 - clamp((s - PERIODE + 0.8) / 0.8));

    // Crêtes d'onde : la k-ième part quand la phase de l'onde (2 × phase orbitale) a fait k demi-tours.
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, w, haut); ctx.clip();
    const crete = (te, a, rDepart) => {
      if (s < te) return;
      const R = rDepart + (s - te) * vitesse;
      if (R > rmax) return;
      ctx.strokeStyle = rgba(palette.vif, (0.25 + 0.65 * a) * (1 - R / rmax) * clamp(s / 0.8));
      ctx.lineWidth = 0.6 + 1.2 * a;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
    };
    for (let k = 1; ; k++) {
      const tau = Math.pow(Math.PI * k / K, 1.6);
      if (tau > FUSION) break;
      crete(FUSION - tau, amplitude(tau), r0 * ecart(tau));
    }
    const periodeFin = TAU / OMEGA_FIN;
    for (let j = 1; j <= 3; j++) crete(FUSION + j * periodeFin, Math.exp(-j * periodeFin / AMORTI), 0);
    ctx.restore();

    // Le couple : sillages en spirale, puis le trou noir final.
    const br = m * 0.016, tau = FUSION - s;
    ctx.lineWidth = 1;
    if (tau > TMIN) {
      const phi = phase(tau), r = r0 * ecart(tau);
      const parts = [M2 / (M1 + M2), -M1 / (M1 + M2)]; // chacun tourne à une distance inverse de sa masse
      ctx.strokeStyle = rgba(palette.doux, apparition);
      ctx.beginPath();
      for (const part of parts) {
        for (let q = 0; q <= 80; q++) {
          const p = phi - q * (3 * Math.PI / 80), tq = Math.pow(-p / K, 1.6);
          if (tq > FUSION) break;
          const rq = r0 * ecart(tq) * part;
          const x = cx + rq * Math.cos(p), y = cy + rq * Math.sin(p);
          q ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
      }
      ctx.stroke();
      ctx.fillStyle = palette.toile;
      ctx.strokeStyle = rgba(palette.encre, apparition);
      ctx.lineWidth = 1.3;
      parts.forEach((part, i) => {
        ctx.beginPath();
        ctx.arc(cx + r * part * Math.cos(phi), cy + r * part * Math.sin(phi), i ? br * 0.9 : br, 0, TAU);
        ctx.fill(); ctx.stroke();
      });
    } else {
      ctx.fillStyle = palette.toile;
      ctx.strokeStyle = rgba(palette.encre, apparition);
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(cx, cy, br * 1.25, 0, TAU); ctx.fill(); ctx.stroke();
    }

    // Le signal « chirp », tracé jusqu'à l'instant présent.
    const x0 = w * 0.06, x1 = w * 0.94, yc = h - zone * 0.5, A = zone * 0.34;
    ctx.strokeStyle = rgba(palette.doux, 0.9);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, haut); ctx.lineTo(w, haut);
    ctx.moveTo(x0, yc); ctx.lineTo(x1, yc);
    for (let k = 0; k <= PERIODE; k++) {
      const x = x0 + (x1 - x0) * k / PERIODE;
      ctx.moveTo(x, yc + A * 1.15); ctx.lineTo(x, yc + A * 1.15 + 4);
    }
    ctx.stroke();
    const xs = x0 + (x1 - x0) * s / PERIODE;
    ctx.strokeStyle = rgba(palette.encre, 0.9);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = x0; x <= xs; x += 0.5) {
      const y = yc - A * signal((x - x0) / (x1 - x0) * PERIODE);
      x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = palette.accent;
    ctx.beginPath(); ctx.arc(xs, yc - A * signal(s), 2.5, 0, TAU); ctx.fill();
  },

  // Le chirp de 2015 rendu audible : une sinusoïde qui monte de 35 Hz à 250 Hz en 1,5 s. La montée est
  // un peu étalée par rapport au vrai signal (qui reste grave presque jusqu'au bout) pour rester audible.
  son(audio) {
    const t0 = audio.currentTime + 0.05, D = 1.5, N = 256;
    const f = new Float32Array(N), g = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const tau = D * (1 - i / (N - 1)); // temps restant avant la fusion
      f[i] = 250 / (1 + 6.14 * tau / D);  // 35 Hz au départ, 250 Hz à la fusion, de plus en plus vite
      g[i] = 0.18 * Math.pow(f[i] / 250, 2 / 3) * Math.min(1, i / (N * 0.08)); // entrée douce, sans clic
    }
    const osc = audio.createOscillator(), gain = audio.createGain();
    gain.gain.value = 0;
    osc.frequency.setValueCurveAtTime(f, t0, D);
    gain.gain.setValueCurveAtTime(g, t0, D);
    gain.gain.linearRampToValueAtTime(0, t0 + D + 0.08); // fin rapide mais sans clic
    osc.connect(gain).connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + D + 0.12);
    return new Promise(fin => { osc.onended = fin; });
  },
};
