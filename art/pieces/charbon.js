// Souvenir du futur, 2044 : la dernière centrale à charbon s'éteint.
// Les fumées des cheminées s'arrêtent une à une ; quand la dernière s'éteint,
// le voile du ciel se lève et les éoliennes de l'horizon se mettent à tourner.
import { TAU, rgba, clamp, doux, cycle, lerp, melange, bruit } from '../kit.js?v=8';

const P = 50;                 // durée d'un cycle complet (secondes)
const N = 5;                  // cheminées
const ARRET = k => P * (0.1 + 0.1 * k);   // instant où la cheminée k s'arrête
const AGE = 14;               // durée de vie d'une volute de fumée
const ON = ARRET(N - 1) + 2, OFF = P * 0.9, RAMPE = 4;
// Vitesse choisie pour que les pales fassent un nombre entier de tiers de tour : la boucle ne saute pas.
const OMEGA = Math.round(0.8 * (OFF - ON - RAMPE) / (TAU / 3)) * (TAU / 3) / (OFF - ON - RAMPE);

function angleEolienne(tc) {
  const s = tc - ON, d = OFF - ON;
  if (s <= 0) return 0;
  if (s < RAMPE) return OMEGA * s * s / (2 * RAMPE);
  if (s < d - RAMPE) return OMEGA * (s - RAMPE / 2);
  if (s < d) return OMEGA * (d - RAMPE) - OMEGA * (d - s) ** 2 / (2 * RAMPE);
  return OMEGA * (d - RAMPE);
}

export default {
  pose: 6,

  setup({ w, h, graine }) {
    const m = Math.min(w, h);
    const hor = h * 0.7;
    const cheminees = Array.from({ length: N }, (_, k) => ({
      x: w * (0.12 + k * (w > h * 1.2 ? 0.1 : 0.12)),
      haut: h * (0.24 + 0.08 * Math.abs(Math.sin(k * 2.3))),
      lg: m * 0.024,
    }));
    const taille = Math.min(m, w * 0.55);
    const eoliennes = [0.72, 0.8, 0.88, 0.96].map((x, i) => ({ x: w * x, haut: taille * [0.3, 0.22, 0.26, 0.17][i], phase: i * 0.9 }));
    return { n: bruit(graine), hor, cheminees, eoliennes };
  },

  draw(ctx, w, h, t, { n, hor, cheminees, eoliennes }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h);
    const tc = cycle(t + 27, P) * P;

    // Voile du ciel : il suit l'activité des cheminées, avec un peu de retard.
    let voile = 0;
    for (let k = 0; k < N; k++) voile += clamp(tc / 4) * clamp((ARRET(k) + 6 - tc) / 6);
    voile /= N;
    const clair = 1 - voile;

    // Soleil, simple disque plat, qui apparaît quand le ciel se dégage.
    ctx.fillStyle = rgba(palette.accent, lerp(0.1, 0.85, clair));
    ctx.beginPath();
    ctx.arc(w * 0.82, h * 0.2, m * 0.038, 0, TAU);
    ctx.fill();

    if (voile > 0.01) {
      ctx.strokeStyle = rgba(palette.doux, 0.7 * voile);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let y = h * 0.04; y < hor - 4; y += h * 0.022) {
        for (let x = 0; x <= w + 24; x += 24) {
          const yy = y + n(x / m * 2 + t * 0.05, y / m * 6) * m * 0.01;
          if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
      }
      ctx.stroke();
    }

    // Éoliennes : immobiles et pâles sous le voile, puis claires et en rotation.
    const vie = doux(clamp((tc - ON + 2) / 4)) * (1 - doux(clamp((tc - OFF - 0.5) / 4)));
    const rot = angleEolienne(tc);
    ctx.strokeStyle = melange(palette.doux, palette.encre, vie);
    ctx.lineCap = 'round';
    for (const e of eoliennes) {
      const hx = e.x, hy = hor - e.haut;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(hx - e.haut * 0.02, hor);
      ctx.lineTo(hx, hy);
      ctx.lineTo(hx + e.haut * 0.02, hor);
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let b = 0; b < 3; b++) {
        const a = e.phase + rot + b * TAU / 3;
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx + Math.cos(a) * e.haut * 0.38, hy + Math.sin(a) * e.haut * 0.38);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, hy, Math.max(1.5, e.haut * 0.025), 0, TAU);
      ctx.fillStyle = palette.toile;
      ctx.fill();
      ctx.stroke();
    }

    // Fumées : chaque volute garde sa forme en montant ; une cheminée arrêtée n'en émet plus.
    ctx.lineCap = 'butt';
    for (let k = 0; k < N; k++) {
      const c = cheminees[k];
      const x0 = c.x, y0 = hor - c.haut;
      const amin = Math.max(0, tc - ARRET(k)), amax = Math.min(AGE, tc);
      if (amin >= amax) continue;
      for (let l = 0; l < 7; l++) {
        const o = (l - 3) / 3;
        for (let bande = 0; bande < 4; bande++) {
          const a0 = Math.max(amin, AGE * bande / 4), a1 = Math.min(amax, AGE * (bande + 1) / 4);
          if (a0 >= a1) continue;
          ctx.strokeStyle = rgba(palette.encre, 0.55 * (1 - bande / 4));
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          for (let i = 0; i <= 8; i++) {
            const a = lerp(a0, a1, i / 8);
            const e = tc - a; // instant d'émission : la forme suit la volute
            const large = m * 0.012 + a * m * 0.011;
            const x = x0 + a * m * 0.022 + n(e * 0.3, k * 7) * m * 0.03 * Math.sqrt(a)
              + o * large + n(e * 0.5 + l * 3, k * 7 + 3) * large * 0.4;
            const y = y0 - a * h * 0.035;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
    }

    // Usine et cheminées.
    const usine = new Path2D();
    const ux0 = w * 0.06, ux1 = cheminees[N - 1].x + w * 0.07, uh = h * 0.07, dents = 6;
    usine.moveTo(ux0, hor);
    for (let i = 0; i < dents; i++) {
      const a = lerp(ux0, ux1, i / dents), b = lerp(ux0, ux1, (i + 1) / dents);
      usine.lineTo(a, hor - uh);
      usine.lineTo(b, hor - uh * 1.5);
      usine.lineTo(b, hor - uh);
    }
    usine.lineTo(ux1, hor);
    ctx.fillStyle = palette.toile;
    ctx.strokeStyle = palette.encre;
    ctx.lineWidth = 1.2;
    ctx.lineJoin = 'round';
    for (let k = 0; k < N; k++) {
      const c = cheminees[k];
      const froid = doux(clamp((tc - ARRET(k)) / 3)) * (1 - doux(clamp((tc - P * 0.94) / (P * 0.06))));
      ctx.strokeStyle = melange(palette.encre, palette.doux, froid * 0.6);
      const p = new Path2D();
      p.moveTo(c.x - c.lg * 0.75, hor);
      p.lineTo(c.x - c.lg / 2, hor - c.haut);
      p.lineTo(c.x + c.lg / 2, hor - c.haut);
      p.lineTo(c.x + c.lg * 0.75, hor);
      ctx.fill(p);
      ctx.stroke(p);
      ctx.beginPath();
      for (const f of [0.08, 0.14]) {
        const y = hor - c.haut * (1 - f), d = lerp(c.lg / 2, c.lg * 0.75, f);
        ctx.moveTo(c.x - d, y);
        ctx.lineTo(c.x + d, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = palette.encre;
    ctx.fill(usine);
    ctx.stroke(usine);

    // Horizon et sillons du sol, plus serrés au loin.
    ctx.beginPath();
    ctx.moveTo(0, hor);
    ctx.lineTo(w, hor);
    ctx.stroke();
    ctx.strokeStyle = rgba(palette.doux, 0.8);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 1; i <= 6; i++) {
      const y = hor + (h - hor) * (i / 6.5) ** 1.6;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  },
};
