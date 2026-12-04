// 2021 — Un vaccin contre le paludisme.
// Des trajectoires fines et hésitantes de moustiques traversent la toile de gauche à droite ;
// autour de trois figures rondes, un champ protecteur (cercles concentriques) les fait dévier.
import { TAU, rgba, clamp, cycle, bruit } from '../kit.js?v=8';

export default {
  pose: 8,

  setup({ w, h, hasard }) {
    const m = Math.min(w, h), cx = w / 2, cy = h / 2;
    const figures = [
      { x: cx - 0.11 * m, y: cy + 0.03 * m, r: 0.05 * m },
      { x: cx + 0.12 * m, y: cy - 0.07 * m, r: 0.036 * m },
      { x: cx + 0.1 * m, y: cy + 0.14 * m, r: 0.032 * m },
    ].map(f => ({ ...f, a: f.r * 2.6 })); // a = rayon du champ protecteur
    const n = bruit(Math.floor(hasard() * 1e9));
    const ds = 0.006 * m;

    // Chaque trajectoire suit un écoulement autour des champs (écoulement potentiel autour d'un disque),
    // avec un cap qui hésite (bruit) : le vol erratique d'un moustique.
    const chemins = [];
    for (let i = 0; i < 34; i++) {
      let x = -0.04 * w, y = cy + (hasard() + hasard() - 1) * 0.65 * h; // plus de vols près des figures
      const pts = [x, y], z = hasard() * 50;
      for (let k = 0; k < 4000 && x < 1.04 * w; k++) {
        let vx = 1, vy = 0;
        for (const f of figures) {
          const dx = x - f.x, dy = y - f.y, r2 = dx * dx + dy * dy, a2 = f.a * f.a;
          vx -= (a2 * (dx * dx - dy * dy)) / (r2 * r2);
          vy -= (2 * a2 * dx * dy) / (r2 * r2);
        }
        const cap = Math.atan2(vy, vx) + 0.55 * n(x / (0.2 * m) + z, y / (0.2 * m)) + 0.7 * n(k * 0.25, z);
        x += Math.cos(cap) * ds;
        y += Math.sin(cap) * ds;
        for (const f of figures) {
          const dx = x - f.x, dy = y - f.y, r = Math.hypot(dx, dy);
          if (r < f.a * 1.03) { x = f.x + (dx / r) * f.a * 1.03; y = f.y + (dy / r) * f.a * 1.03; }
        }
        pts.push(x, y);
      }
      chemins.push({ pts: new Float32Array(pts), periode: 22 + hasard() * 12, phase: hasard() });
    }
    return { figures, chemins };
  },

  draw(ctx, w, h, t, { figures, chemins }, { palette }) {
    ctx.fillStyle = palette.toile;
    ctx.fillRect(0, 0, w, h);
    const m = Math.min(w, h);

    // Toutes les trajectoires, très pâles : la trame de l'estampe.
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = rgba(palette.doux, 0.45);
    ctx.beginPath();
    for (const { pts } of chemins) {
      ctx.moveTo(pts[0], pts[1]);
      for (let i = 4; i < pts.length; i += 4) ctx.lineTo(pts[i], pts[i + 1]);
    }
    ctx.stroke();

    // Les moustiques : une traîne qui s'efface derrière une tête.
    const trainee = 60;
    ctx.lineCap = 'round';
    for (const ch of chemins) {
      const n = ch.pts.length / 2;
      const tete = Math.floor(cycle(t + ch.phase * ch.periode, ch.periode) * (n + trainee));
      for (let s = 0; s < 3; s++) {
        const a = clamp(tete - trainee + (s * trainee) / 3, 0, n - 1), b = clamp(tete - trainee + ((s + 1) * trainee) / 3, 0, n - 1);
        if (b - a < 1) continue;
        ctx.lineWidth = 0.7 + s * 0.35;
        ctx.strokeStyle = rgba(palette.encre, 0.15 + s * 0.3);
        ctx.beginPath();
        ctx.moveTo(ch.pts[a * 2], ch.pts[a * 2 + 1]);
        for (let i = a + 1; i <= b; i++) ctx.lineTo(ch.pts[i * 2], ch.pts[i * 2 + 1]);
        ctx.stroke();
      }
      if (tete < n) {
        ctx.fillStyle = palette.encre;
        ctx.beginPath();
        ctx.arc(ch.pts[tete * 2], ch.pts[tete * 2 + 1], Math.max(1.4, 0.003 * m), 0, TAU);
        ctx.fill();
      }
    }

    // Les figures et leur champ : cercles fins qui respirent lentement.
    ctx.lineWidth = 1;
    figures.forEach((f, i) => {
      for (let k = 0; k < 4; k++) {
        const r = f.r + (f.a - f.r) * ((k + 1) / 4) * (1 + 0.025 * Math.sin(t * 0.5 + i * 2 + k * 0.7));
        ctx.strokeStyle = rgba(palette.accent, 0.2 + 0.18 * k);
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, TAU);
        ctx.stroke();
      }
      ctx.fillStyle = palette.vif;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 0.62, 0, TAU);
      ctx.fill();
    });
  },
};
