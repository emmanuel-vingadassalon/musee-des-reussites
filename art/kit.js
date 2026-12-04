// Boîte à outils partagée par les œuvres génératives du musée.
// Aucune dépendance : seulement les mathématiques et l'API Canvas 2D du navigateur.

export const TAU = Math.PI * 2;

// Transforme un texte en nombre entier (hachage FNV-1a) : même texte, même nombre, sur tous les appareils.
export function graine(texte) {
  let h = 2166136261;
  for (const c of String(texte)) {
    h ^= c.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Générateur pseudo-aléatoire reproductible (mulberry32).
// Renvoie une fonction qui donne un nombre dans [0, 1[ ; la même graine donne toujours la même suite.
export function hasard(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Bruit 2D lissé et reproductible, entre -1 et 1 : reliefs, flux, ondulations.
export function bruit(seed) {
  const r = hasard(seed);
  const p = new Uint8Array(512);
  const g = new Float32Array(256);
  for (let i = 0; i < 256; i++) { p[i] = i; g[i] = r() * 2 - 1; }
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const lisse = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const u = lisse(x - xi), w = lisse(y - yi);
    const X = xi & 255, Y = yi & 255;
    const v = (i, j) => g[p[p[X + i] + Y + j]];
    return (v(0, 0) * (1 - u) + v(1, 0) * u) * (1 - w) + (v(0, 1) * (1 - u) + v(1, 1) * u) * w;
  };
}

// Bruit fractal : plusieurs couches de bruit de plus en plus fines. n = fonction renvoyée par bruit().
export function fbm(n, x, y, octaves = 4) {
  let somme = 0, amp = 0.5, freq = 1, total = 0;
  for (let i = 0; i < octaves; i++) {
    somme += amp * n(x * freq, y * freq);
    total += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return somme / total;
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
// Accélération puis décélération douce, pour t entre 0 et 1.
export const doux = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
// Cycle : renvoie la position (0 à 1) de t dans une boucle de durée `periode` secondes.
export const cycle = (t, periode) => ((t % periode) + periode) % periode / periode;

// "#rrggbb" + opacité (0 à 1) → "rgba(r, g, b, a)".
export function rgba(hex, a = 1) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

// Mélange deux couleurs "#rrggbb" : t = 0 donne a, t = 1 donne b.
export function melange(a, b, t) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const c = s => Math.round(lerp((x >> s) & 255, (y >> s) & 255, t));
  return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1);
}
