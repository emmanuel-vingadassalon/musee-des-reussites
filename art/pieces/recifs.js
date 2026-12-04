// Souvenir du futur, 2035 : le retour des récifs de corail.
// Des coraux branchus repoussent depuis le fond ; la couleur remonte de la base vers les pointes,
// du blanc du corail blanchi vers les teintes du vivant. Lente boucle.
import { rgba, clamp, doux, cycle, melange, bruit } from '../kit.js?v=8';

const PERIODE = 40;
const PROFONDEUR = 5;

export default {
  pose: 6,

  setup({ w, h, hasard, graine, palette }) {
    const m = Math.min(w, h);
    const n = bruit(graine);
    const fond = x => h * 0.9 + n(x / m * 3, 0.5) * m * 0.025;
    const nb = clamp(Math.round(w / (m * 0.36)), 3, 6);
    const teintes = [palette.accent, palette.vif, melange(palette.accent, palette.vif, 0.5), melange(palette.vif, palette.encre, 0.3)];
    const colonies = [];
    for (let j = 0; j < nb; j++) {
      const rx = w * (j + 0.5) / nb + (hasard() - 0.5) * w / nb * 0.4;
      const ry = fond(rx);
      const haut = m * (0.4 + hasard() * 0.18);
      const segs = []; // x1, y1, x2, y2, distance au départ, longueur, profondeur, pointe
      let max = 0;
      const pousse = (x, y, a, l, d, prof) => {
        const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
        const fin = prof === PROFONDEUR;
        segs.push([x, y, x2, y2, d, l, prof, fin]);
        max = Math.max(max, d + l);
        if (fin) return;
        // Fourches qui se redressent vers la lumière, parfois un simple prolongement (corail branchu).
        const enfants = hasard() < 0.2 ? 1 : 2;
        for (let c = 0; c < enfants; c++) {
          const ouverture = enfants === 1 ? (hasard() - 0.5) * 0.3 : (c ? 1 : -1) * (0.3 + hasard() * 0.22);
          const na = a + ouverture + (-Math.PI / 2 - a) * 0.3;
          pousse(x2, y2, na, l * (0.8 + hasard() * 0.12), d + l, prof + 1);
        }
      };
      // Plusieurs tiges partent du pied en éventail.
      const tiges = 3 + Math.floor(hasard() * 3);
      for (let k = 0; k < tiges; k++) {
        const a = -Math.PI / 2 + (k / (tiges - 1) - 0.5) * 1.5 + (hasard() - 0.5) * 0.2;
        pousse(rx, ry, a, haut * (0.17 + hasard() * 0.06), 0, 0);
      }
      for (const s of segs) { s[4] /= max; s[5] /= max; }
      colonies.push({ segs, rx, ry, haut, teinte: teintes[j % teintes.length], decalage: j * 1.7, phase: hasard() * 6 });
    }
    // Ligne du fond marin, précalculée.
    const sol = new Path2D();
    for (let x = 0; x <= w + 8; x += 8) sol.lineTo(x, fond(x));
    return { colonies, sol, fond };
  },

  draw(ctx, w, h, t, { colonies, sol, fond }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h);

    // Strates d'eau qui ondulent lentement.
    ctx.strokeStyle = rgba(palette.doux, 0.45);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const y0 = h * (0.08 + i * 0.07);
      for (let x = 0; x <= w + 20; x += 20) {
        const y = y0 + Math.sin(x / m * 4 + t * 0.15 + i * 1.3) * m * 0.008;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    ctx.lineCap = 'round';
    for (const c of colonies) {
      const g = cycle(t + 18 - c.decalage, PERIODE);
      const croissance = doux(clamp(g / 0.5));
      const couleur = doux(clamp((g - 0.28) / 0.42));
      const fondu = 1 - doux(clamp((g - 0.9) / 0.1));
      if (croissance <= 0 || fondu <= 0) continue;
      const balance = (x, y) => {
        const f = clamp((c.ry - y) / c.haut);
        return x + Math.sin(t * 0.35 + c.phase + f * 2) * m * 0.008 * f * f;
      };
      const pointes = new Path2D(), rp = Math.max(1.6, m * 0.005);
      for (let p = 0; p <= PROFONDEUR; p++) {
        const chemin = new Path2D();
        let vu = false;
        for (const s of c.segs) {
          if (s[6] !== p || s[4] >= croissance) continue;
          const q = Math.min(1, (croissance - s[4]) / s[5]);
          const x2 = s[0] + (s[2] - s[0]) * q, y2 = s[1] + (s[3] - s[1]) * q;
          chemin.moveTo(balance(s[0], s[1]), s[1]);
          chemin.lineTo(balance(x2, y2), y2);
          if (s[7] && q === 1) { const px = balance(x2, y2); pointes.moveTo(px + rp, y2); pointes.arc(px, y2, rp, 0, Math.PI * 2); }
          vu = true;
        }
        if (!vu) continue;
        // La couleur revient d'abord à la base, puis gagne les pointes.
        const v = clamp(couleur * 1.7 - (p / PROFONDEUR) * 0.7);
        ctx.strokeStyle = rgba(melange(palette.encre, c.teinte, v), 0.95 * fondu);
        ctx.lineWidth = Math.max(1, m * 0.0095 * (1 - p / (PROFONDEUR + 4)));
        ctx.stroke(chemin);
      }
      ctx.fillStyle = rgba(melange(palette.encre, c.teinte, clamp(couleur * 1.4 - 0.4)), fondu);
      ctx.fill(pointes);
    }

    // Fond marin et quelques traits de sable.
    ctx.lineCap = 'butt';
    ctx.strokeStyle = rgba(palette.encre, 0.7);
    ctx.lineWidth = 1.2;
    ctx.stroke(sol);
    ctx.strokeStyle = rgba(palette.doux, 0.8);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      for (let x = (i % 2) * m * 0.02; x < w; x += m * 0.04) {
        const y = fond(x) + m * 0.018 * (i + 1);
        ctx.moveTo(x, y);
        ctx.lineTo(x + m * 0.014, y);
      }
    }
    ctx.stroke();
  },
};
