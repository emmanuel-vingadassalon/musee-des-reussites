// Le boson de Higgs (2012) : affichage d'un événement de collision, vu dans l'axe des faisceaux.
// Les particules chargées tracent des arcs et des spirales (champ magnétique) ;
// deux traces droites, couleur accent, sont les deux photons laissés par le Higgs.
import { TAU, rgba, clamp, doux, cycle } from '../kit.js?v=9';

const PERIODE = 6;          // une nouvelle collision toutes les 6 secondes
const DECALAGE = 3.5;       // ainsi t = 6 tombe sur une collision entièrement tracée
const COUCHES = [0.09, 0.15, 0.22, 0.3, 0.4, 0.52, 0.64]; // couches du trajectographe (rayon 1 = bord du dessin)
const CALO = 0.76;          // rayon intérieur du calorimètre

// Une trace chargée : on avance pas à pas en tournant (rayon de courbure R) ; les particules lentes perdent
// de l'énergie et s'enroulent en spirale.
function traceChargee(hasard) {
  const q = hasard() < 0.5 ? -1 : 1;
  const lente = hasard() < 0.22;
  let R = lente ? 0.07 + hasard() * 0.16 : 0.45 + hasard() ** 1.6 * 6;
  let x = 0, y = 0, a = hasard() * TAU;
  const pts = [0, 0];
  const ds = 0.01;
  for (let i = 1; i < 700; i++) {
    a += (q * ds) / R;
    x += Math.cos(a) * ds;
    y += Math.sin(a) * ds;
    if (lente) R *= 0.993;
    if (x * x + y * y > CALO * CALO || R < 0.04) break;
    if (i % 2 === 0) pts.push(x, y);
  }
  return { pts, lente, sort: Math.hypot(x, y) > CALO * 0.98 };
}

// Points où la trace traverse une couche du détecteur (petits impacts), avec leur position le long de la trace.
function impacts(pts) {
  const res = [];
  const n = pts.length / 2;
  for (let i = 1; i < n; i++) {
    const r0 = Math.hypot(pts[2 * i - 2], pts[2 * i - 1]);
    const r1 = Math.hypot(pts[2 * i], pts[2 * i + 1]);
    for (const c of COUCHES) if ((r0 - c) * (r1 - c) < 0) res.push(pts[2 * i], pts[2 * i + 1], i / (n - 1));
  }
  return res;
}

function evenement(hasard) {
  const traces = [];
  const n = 13 + Math.floor(hasard() * 9);
  for (let i = 0; i < n; i++) {
    const tr = traceChargee(hasard);
    tr.impacts = impacts(tr.pts);
    const fx = tr.pts[tr.pts.length - 2], fy = tr.pts[tr.pts.length - 1];
    tr.sortie = Math.atan2(fy, fx);
    tr.depot = 0.03 + hasard() * 0.05;
    traces.push(tr);
  }
  // Les deux photons : presque dos à dos dans le plan transverse.
  const a = hasard() * TAU;
  const photons = [a, a + Math.PI + (hasard() - 0.5) * 0.7].map(ang => ({ ang, depot: 0.13 + hasard() * 0.07 }));
  return { traces, photons };
}

export default {
  pose: 6,

  setup({ hasard }) {
    return { evenements: Array.from({ length: 7 }, () => evenement(hasard)) };
  },

  draw(ctx, w, h, t, { evenements }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h);
    const cx = w / 2, cy = h / 2, R = m * 0.46;
    const lw = Math.max(1, m / 620);
    const X = v => cx + v * R, Y = v => cy + v * R;

    // Le détecteur : couches du trajectographe, calorimètre segmenté, chambres à muons.
    ctx.lineWidth = lw * 0.8;
    ctx.strokeStyle = rgba(palette.doux, 0.55);
    for (const c of COUCHES) { ctx.beginPath(); ctx.arc(cx, cy, c * R, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = rgba(palette.doux, 0.9);
    for (const c of [CALO, 0.9]) { ctx.beginPath(); ctx.arc(cx, cy, c * R, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = rgba(palette.doux, 0.45);
    ctx.beginPath();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU;
      ctx.moveTo(X(Math.cos(a) * CALO), Y(Math.sin(a) * CALO));
      ctx.lineTo(X(Math.cos(a) * 0.9), Y(Math.sin(a) * 0.9));
    }
    ctx.stroke();
    ctx.lineWidth = lw * 2.2;
    ctx.strokeStyle = rgba(palette.doux, 0.6);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      for (const r of [0.94, 0.99]) { ctx.beginPath(); ctx.arc(cx, cy, r * R, a + 0.04, a + TAU / 12 - 0.04); ctx.stroke(); }
    }

    // Quelle collision, et où en est-elle : les traces poussent depuis le centre, restent, puis s'effacent.
    const k = Math.floor((t + DECALAGE) / PERIODE);
    const ev = evenements[((k % evenements.length) + evenements.length) % evenements.length];
    const u = cycle(t + DECALAGE, PERIODE);
    const pousse = doux(clamp((u - 0.06) / 0.42));
    const alpha = 1 - doux(clamp((u - 0.8) / 0.17));
    if (pousse <= 0 || alpha <= 0) return;

    // Traces chargées.
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const tr of ev.traces) {
      const n = tr.pts.length / 2;
      const fin = pousse * (n - 1);
      const iFin = Math.floor(fin);
      ctx.lineWidth = lw;
      ctx.strokeStyle = rgba(palette.encre, (tr.lente ? 0.5 : 0.8) * alpha);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let i = 1; i <= iFin; i++) ctx.lineTo(X(tr.pts[2 * i]), Y(tr.pts[2 * i + 1]));
      if (iFin < n - 1) {
        const f = fin - iFin, j = iFin + 1;
        ctx.lineTo(X(tr.pts[2 * iFin] + (tr.pts[2 * j] - tr.pts[2 * iFin]) * f), Y(tr.pts[2 * iFin + 1] + (tr.pts[2 * j + 1] - tr.pts[2 * iFin + 1]) * f));
      }
      ctx.stroke();
      ctx.fillStyle = rgba(palette.encre, 0.9 * alpha);
      for (let i = 0; i < tr.impacts.length; i += 3) {
        if (tr.impacts[i + 2] > pousse) continue;
        ctx.fillRect(X(tr.impacts[i]) - lw * 1.2, Y(tr.impacts[i + 1]) - lw * 1.2, lw * 2.4, lw * 2.4);
      }
      // Dépôt d'énergie dans le calorimètre quand la particule y arrive.
      if (tr.sort && pousse > 0.98) {
        const c = Math.cos(tr.sortie), s = Math.sin(tr.sortie);
        ctx.lineCap = 'butt';
        ctx.lineWidth = lw * 3;
        ctx.strokeStyle = rgba(palette.doux, alpha);
        ctx.beginPath();
        ctx.moveTo(X(c * (CALO + 0.01)), Y(s * (CALO + 0.01)));
        ctx.lineTo(X(c * (CALO + 0.01 + tr.depot)), Y(s * (CALO + 0.01 + tr.depot)));
        ctx.stroke();
        ctx.lineCap = 'round';
      }
    }

    // Les deux photons : invisibles dans le trajectographe en vrai ; ici en trait accent, plus marqué.
    for (const p of ev.photons) {
      const c = Math.cos(p.ang), s = Math.sin(p.ang);
      const r = pousse * CALO;
      ctx.lineCap = 'round';
      ctx.lineWidth = lw * 2.2;
      ctx.strokeStyle = rgba(palette.accent, alpha);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(X(c * r), Y(s * r));
      ctx.stroke();
      if (pousse > 0.98) {
        ctx.lineCap = 'butt';
        ctx.lineWidth = lw * 7;
        ctx.beginPath();
        ctx.moveTo(X(c * (CALO + 0.01)), Y(s * (CALO + 0.01)));
        ctx.lineTo(X(c * (CALO + 0.01 + p.depot)), Y(s * (CALO + 0.01 + p.depot)));
        ctx.stroke();
      }
    }

    // Point de collision.
    ctx.fillStyle = rgba(palette.vif, alpha);
    ctx.beginPath();
    ctx.arc(cx, cy, lw * 2.4, 0, TAU);
    ctx.fill();
  },
};
