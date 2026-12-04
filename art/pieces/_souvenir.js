// Œuvre générique des « souvenirs du futur » écrits par les visiteurs.
// La graine (tirée du souvenir) choisit une composition parmi quatre, puis tous ses réglages :
// courbes de niveau, orbites, ramification, interférences. Fonctionne avec la palette de toute salle.
import { TAU, rgba, clamp, doux, bruit } from '../kit.js?v=8';

const TYPES = ['niveaux', 'orbites', 'ramification', 'interferences'];

function ramifier(hasard, profMax) {
  // Arbre : chaque branche a un angle relatif, une longueur, et deux ou trois filles.
  const brin = prof => {
    const b = { angle: (hasard() - 0.5) * 0.5, long: 0.64 + hasard() * 0.16, phase: hasard() * TAU, bouton: hasard() < 0.2, filles: [] };
    const n = prof >= profMax ? 0 : hasard() < 0.18 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const f = brin(prof + 1);
      f.angle += (i - (n - 1) / 2) * (0.5 + hasard() * 0.35);
      b.filles.push(f);
    }
    return b;
  };
  return brin(0);
}

export default {
  pose: 6,

  setup({ graine, hasard }) {
    const type = TYPES[graine % TYPES.length];
    const couleurs = ['accent', 'vif'];
    const e = {
      type,
      teinte: couleurs[Math.floor(hasard() * 2)],
      bruit: bruit(graine),
      cx: 0.5 + (hasard() - 0.5) * 0.3,
      cy: 0.5 + (hasard() - 0.5) * 0.3,
    };
    if (type === 'niveaux') {
      e.anneaux = 14 + Math.floor(hasard() * 12);
      e.relief = 0.18 + hasard() * 0.25;
      e.echelle = 0.8 + hasard() * 1.4;
      e.marque = Math.floor(hasard() * e.anneaux);
    } else if (type === 'orbites') {
      const n = 5 + Math.floor(hasard() * 6);
      e.orbites = Array.from({ length: n }, (_, i) => {
        const a = 0.08 + ((i + 1) / n) * 0.36 + hasard() * 0.02;
        return { a, ex: 0.05 + hasard() * 0.45, rot: hasard() * TAU, prec: (hasard() - 0.5) * 0.02, phase: hasard() * TAU, vit: 0.5 * (0.12 / a) ** 1.5 };
      });
      e.centre = hasard() < 0.5;
    } else if (type === 'ramification') {
      e.bras = hasard() < 0.45 ? 1 : 3 + Math.floor(hasard() * 4);
      e.prof = e.bras === 1 ? 7 : 5;
      e.arbres = Array.from({ length: e.bras }, () => ramifier(hasard, e.prof));
      e.tourne = hasard() * TAU;
    } else {
      const n = 2 + Math.floor(hasard() * 2);
      e.sources = Array.from({ length: n }, () => ({ x: 0.2 + hasard() * 0.6, y: 0.2 + hasard() * 0.6 }));
      e.ecart = 0.032 + hasard() * 0.025;
    }
    return e;
  },

  draw(ctx, w, h, t, e, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h);
    const lw = Math.max(1, m / 650);
    const cx = w * e.cx, cy = h * e.cy;
    const teinte = palette[e.teinte];
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (e.type === 'niveaux') {
      // Courbes de niveau d'une colline : anneaux emboîtés déformés par un bruit qui dérive lentement.
      const pts = 140;
      const rMax = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy)) * 0.92;
      for (let i = 0; i < e.anneaux; i++) {
        const r0 = ((i + 1) / e.anneaux) * rMax;
        const maitre = i % 5 === 4;
        ctx.lineWidth = maitre ? lw * 1.8 : lw;
        ctx.strokeStyle = i === e.marque ? teinte : rgba(maitre ? palette.encre : palette.doux, maitre ? 0.8 : 0.9);
        ctx.beginPath();
        for (let k = 0; k <= pts; k++) {
          const a = (k / pts) * TAU;
          const d = e.bruit(Math.cos(a) * e.echelle + i * 0.05 + t * 0.02, Math.sin(a) * e.echelle + i * 0.05);
          const r = r0 * (1 + e.relief * d);
          k ? ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        ctx.stroke();
      }
    } else if (e.type === 'orbites') {
      // Orbites elliptiques qui précessent lentement ; chaque corps laisse un arc derrière lui.
      const R = m * 1.05;
      if (e.centre) {
        ctx.fillStyle = palette.encre;
        ctx.beginPath(); ctx.arc(cx, cy, lw * 3, 0, TAU); ctx.fill();
      }
      for (const o of e.orbites) {
        const a = o.a * R, b = a * Math.sqrt(1 - o.ex * o.ex), rot = o.rot + t * o.prec;
        // Le foyer de l'ellipse reste au centre de la composition.
        const fx = cx - Math.cos(rot) * a * o.ex, fy = cy - Math.sin(rot) * a * o.ex;
        ctx.lineWidth = lw;
        ctx.strokeStyle = rgba(palette.doux, 0.9);
        ctx.beginPath(); ctx.ellipse(fx, fy, a, b, rot, 0, TAU); ctx.stroke();
        const E = o.phase + t * o.vit;
        ctx.lineWidth = lw * 2;
        ctx.strokeStyle = rgba(teinte, 0.85);
        ctx.beginPath(); ctx.ellipse(fx, fy, a, b, rot, E - 0.7, E); ctx.stroke();
        const px = fx + Math.cos(rot) * a * Math.cos(E) - Math.sin(rot) * b * Math.sin(E);
        const py = fy + Math.sin(rot) * a * Math.cos(E) + Math.cos(rot) * b * Math.sin(E);
        ctx.fillStyle = palette.encre;
        ctx.beginPath(); ctx.arc(px, py, lw * 2.6, 0, TAU); ctx.fill();
      }
    } else if (e.type === 'ramification') {
      // Ramification qui pousse puis se balance doucement (positions recalculées à chaque image).
      const pousse = doux(clamp(t / 5)) * (e.prof + 1);
      const tracer = (b, x, y, ang, long, prof) => {
        const vis = clamp(pousse - prof);
        if (vis <= 0) return;
        const a = ang + b.angle + Math.sin(t * 0.35 + b.phase) * 0.025 * (prof + 1);
        const l = long * b.long * vis;
        const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
        ctx.lineWidth = Math.max(0.8, lw * 3.2 * 0.72 ** prof);
        ctx.strokeStyle = rgba(palette.encre, 0.35 + 0.6 * 0.82 ** prof);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
        if (!b.filles.length && b.bouton && vis >= 1) {
          ctx.fillStyle = teinte;
          ctx.beginPath(); ctx.arc(x2, y2, lw * 1.8, 0, TAU); ctx.fill();
        }
        for (const f of b.filles) tracer(f, x2, y2, a, long * b.long, prof + 1);
      };
      if (e.bras === 1) tracer(e.arbres[0], w / 2, h / 2 + m * 0.46, -Math.PI / 2, m * 0.25, 0);
      else e.arbres.forEach((b, i) => tracer(b, w / 2, h / 2, e.tourne + (i / e.bras) * TAU, m * 0.15, 0));
    } else {
      // Interférences : des cercles partent de deux ou trois sources ; leurs croisements dessinent des franges.
      const ecart = e.ecart * m, rmax = Math.hypot(w, h);
      e.sources.forEach((s, k) => {
        const sx = w * s.x, sy = h * s.y;
        const decal = (t * 0.08 * m) % ecart;
        ctx.lineWidth = lw;
        for (let r = decal; r < rmax; r += ecart) {
          const fondu = (1 - r / rmax) ** 2;
          ctx.strokeStyle = rgba(k === 0 ? palette.encre : k === 1 ? teinte : palette.doux, 0.55 * fondu);
          ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.stroke();
        }
      });
    }
  },
};
