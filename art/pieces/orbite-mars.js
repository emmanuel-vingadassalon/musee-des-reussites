// Le premier équipage autour de Mars (2036, souvenir du futur).
// Schéma orbital : le Soleil, la Terre et Mars sur leurs orbites, l'ellipse de transfert de Hohmann tracée
// au trait. Le vaisseau part quand Mars a environ 44° d'avance, parcourt la demi-ellipse en suivant les lois
// de Kepler, puis se place en orbite autour de Mars. Rapport réel des orbites (1,524) ; une année = 20 s.
import { TAU, clamp, cycle, doux, rgba } from '../kit.js?v=8';

const AN = 20;                                  // secondes pour une année terrestre
const RAPPORT = 1.524;                          // rayon de l'orbite de Mars / rayon de l'orbite terrestre
const E = (RAPPORT - 1) / (RAPPORT + 1);        // excentricité de l'ellipse de transfert
const A = (1 + RAPPORT) / 2;                    // demi-grand axe, en rayons de l'orbite terrestre
const TRANSFERT = 0.5 * Math.pow(A, 1.5) * AN;  // demi-période de l'ellipse (3e loi de Kepler)
const W_T = TAU / AN, W_M = W_T * Math.pow(RAPPORT, -1.5); // vitesses angulaires de la Terre et de Mars
const AVANCE = Math.PI - W_M * TRANSFERT;       // avance de Mars au départ (environ 44°)
const PERIODE = 32, DEPART = 3, ARRIVEE = DEPART + TRANSFERT;
const THETA0 = 3.6;                             // direction du départ (radians)

// Anomalie excentrique : on résout l'équation de Kepler E - e sin E = M par la méthode de Newton.
function kepler(M) {
  let x = M;
  for (let i = 0; i < 8; i++) x -= (x - E * Math.sin(x) - M) / (1 - E * Math.cos(x));
  return x;
}

export default {
  pose: 12,

  draw(ctx, w, h, t, _e, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h), s = cycle(t, PERIODE) * PERIODE;
    const rT = m * 0.27, rM = rT * RAPPORT, a = A * rT, b = a * Math.sqrt(1 - E * E);
    const ex = -a * E * Math.cos(THETA0), ey = -a * E * Math.sin(THETA0); // centre de l'ellipse (le Soleil est un foyer)
    const pol = (r, th) => [r * Math.cos(th), r * Math.sin(th)];
    ctx.translate(w / 2, h / 2);
    ctx.scale(1, -1); // sens trigonométrique : les planètes tournent dans le sens inverse des aiguilles d'une montre

    // Graduations tous les 5°, plus longues tous les 30°.
    ctx.strokeStyle = rgba(palette.encre, 0.18);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let k = 0; k < 72; k++) {
      const th = k * TAU / 72, r1 = rM + m * 0.03, r2 = r1 + (k % 6 ? m * 0.008 : m * 0.02);
      ctx.moveTo(...pol(r1, th)); ctx.lineTo(...pol(r2, th));
    }
    ctx.stroke();

    // Orbites, ellipse de transfert complète en pointillés, ligne des apsides.
    ctx.strokeStyle = rgba(palette.doux, 1);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, rT, 0, TAU); ctx.moveTo(rM, 0); ctx.arc(0, 0, rM, 0, TAU); ctx.stroke();
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.ellipse(ex, ey, a, b, THETA0, 0, TAU);
    ctx.moveTo(...pol(rT, THETA0)); ctx.lineTo(...pol(rM, THETA0 + Math.PI));
    ctx.stroke();
    ctx.setLineDash([]);

    // Soleil.
    ctx.fillStyle = palette.encre;
    ctx.beginPath(); ctx.arc(0, 0, m * 0.014, 0, TAU); ctx.fill();

    const vue = clamp(s / 1) * (1 - clamp((s - PERIODE + 1.5) / 1.5)); // fondu en début et fin de boucle
    ctx.globalAlpha = vue;
    const thT = THETA0 + W_T * (s - DEPART), thM = THETA0 + AVANCE + W_M * (s - DEPART);
    const terre = pol(rT, thT), mars = pol(rM, thM);

    // Repères : la Terre au départ, Mars au rendez-vous.
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(palette.vif, 0.6);
    ctx.beginPath(); ctx.arc(...pol(rT, THETA0), m * 0.02, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba(palette.accent, 0.6);
    ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.arc(...pol(rM, THETA0 + Math.PI), m * 0.02, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);

    // Chemin parcouru par chaque planète depuis le départ.
    ctx.lineWidth = 1.6;
    if (s > DEPART) {
      ctx.strokeStyle = rgba(palette.vif, 0.7);
      ctx.beginPath(); ctx.arc(0, 0, rT, THETA0, thT); ctx.stroke();
      ctx.strokeStyle = rgba(palette.accent, 0.7);
      ctx.beginPath(); ctx.arc(0, 0, rM, THETA0 + AVANCE, thM); ctx.stroke();
    }

    // Position du vaisseau à l'instant u : sur Terre, puis sur l'ellipse, puis en orbite autour de Mars.
    const rho = m * 0.04, wOrb = 1.3;
    const vaisseau = u => {
      const tM = THETA0 + AVANCE + W_M * (u - DEPART), pm = pol(rM, tM);
      let p;
      if (u <= DEPART) p = pol(rT, THETA0 + W_T * (u - DEPART));
      else if (u >= ARRIVEE) p = pm;
      else {
        const Ea = kepler(Math.PI * (u - DEPART) / TRANSFERT);
        const x = a * (Math.cos(Ea) - E), y = b * Math.sin(Ea);
        p = [x * Math.cos(THETA0) - y * Math.sin(THETA0), x * Math.sin(THETA0) + y * Math.cos(THETA0)];
      }
      const k = doux(clamp((u - ARRIVEE + 1.2) / 1.8)), psi = THETA0 + wOrb * (u - ARRIVEE);
      return [p[0] * (1 - k) + (pm[0] + rho * Math.cos(psi)) * k, p[1] * (1 - k) + (pm[1] + rho * Math.sin(psi)) * k];
    };

    // Le trajet du vaisseau tracé au trait sur l'ellipse (de 0 à l'anomalie excentrique actuelle).
    if (s > DEPART) {
      const Ea = s >= ARRIVEE ? Math.PI : kepler(Math.PI * (s - DEPART) / TRANSFERT);
      ctx.strokeStyle = palette.encre;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(ex, ey, a, b, THETA0, 0, Ea); ctx.stroke();
    }
    // L'orbite autour de Mars, une fois le vaisseau capturé.
    const capture = clamp((s - ARRIVEE) / 1.5);
    if (capture > 0) {
      ctx.strokeStyle = rgba(palette.encre, 0.45 * capture);
      ctx.lineWidth = 0.8;
      ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.arc(mars[0], mars[1], rho, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Planètes.
    ctx.fillStyle = palette.vif;
    ctx.beginPath(); ctx.arc(...terre, m * 0.014, 0, TAU); ctx.fill();
    ctx.fillStyle = palette.accent;
    ctx.beginPath(); ctx.arc(...mars, m * 0.011, 0, TAU); ctx.fill();

    // Le vaisseau : un petit triangle orienté selon sa vitesse.
    const [px, py] = vaisseau(s), [qx, qy] = vaisseau(s - 0.05);
    const ang = Math.atan2(py - qy, px - qx), L = m * 0.013;
    ctx.save();
    ctx.translate(px, py); ctx.rotate(ang);
    ctx.fillStyle = palette.encre;
    ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(-L * 0.7, L * 0.55); ctx.lineTo(-L * 0.7, -L * 0.55); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  },
};
