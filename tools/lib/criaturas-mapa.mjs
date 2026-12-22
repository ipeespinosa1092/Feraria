// Convierte la ilustración de una criatura en un dibujo de mapa con el estilo del protagonista:
// píxel del mismo tamaño, contorno negro, líneas interiores marcadas y pocos tonos.
import { readPNG, Img } from './png.mjs';

const light = (r, g, b) => (r * 3 + g * 6 + b) / 10;

/** Marca el dibujo. Algunas ilustraciones traen fondo blanco: se quita desde los bordes hacia dentro. */
function cutout(src) {
  const { w, h } = src;
  const solid = new Uint8Array(w * h);
  const white = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const [r, g, b, a] = src.px.subarray(i * 4, i * 4 + 4);
    solid[i] = a > 150 ? 1 : 0;
    white[i] = a <= 150 || Math.min(r, g, b) > 236 ? 1 : 0;
  }
  if (src.get(0, 0)[3] > 0 || solid[w * h - 1]) {
    const seen = new Uint8Array(w * h);
    const queue = [];
    const visit = (x, y) => {
      const i = y * w + x;
      if (x < 0 || y < 0 || x >= w || y >= h || seen[i] || !white[i]) return;
      seen[i] = 1;
      solid[i] = 0;
      queue.push(x, y);
    };
    for (let x = 0; x < w; x++) { visit(x, 0); visit(x, h - 1); }
    for (let y = 0; y < h; y++) { visit(0, y); visit(w - 1, y); }
    while (queue.length) {
      const y = queue.pop(), x = queue.pop();
      visit(x + 1, y); visit(x - 1, y); visit(x, y + 1); visit(x, y - 1);
    }
  }
  return solid;
}

/** Reduce los colores a unos pocos tonos (k-medias con semillas repartidas por luz). */
function limit(colors, k) {
  const sorted = [...colors].sort((a, b) => light(...a) - light(...b));
  let centers = Array.from({ length: k }, (_, i) => [...sorted[Math.floor((i + 0.5) * sorted.length / k)]]);
  const nearest = (c) => {
    let best = 0, dist = Infinity;
    centers.forEach((p, i) => {
      const d = (c[0] - p[0]) ** 2 * 2 + (c[1] - p[1]) ** 2 * 4 + (c[2] - p[2]) ** 2 * 3;
      if (d < dist) [best, dist] = [i, d];
    });
    return best;
  };
  for (let n = 0; n < 14; n++) {
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (const c of colors) {
      const s = sums[nearest(c)];
      s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; s[3]++;
    }
    centers = centers.map((c, i) => sums[i][3] ? sums[i].slice(0, 3).map((v) => v / sums[i][3]) : c);
  }
  return (c) => centers[nearest(c)].map(Math.round);
}

/** Devuelve el dibujo en píxeles de arte, con su contorno, ajustado a w × h. */
export function mapSprite(id, w, h, tones = 22) {
  const src = readPNG('public/assets/ilustraciones/' + id + '.png');
  const solid = cutout(src);
  let left = src.w, top = src.h, right = 0, bottom = 0;
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) if (solid[y * src.w + x]) {
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  const k = Math.max((right - left + 1) / (w - 2), (bottom - top + 1) / (h - 2)); // un píxel de contorno por lado
  const dw = Math.ceil((right - left + 1) / k), dh = Math.ceil((bottom - top + 1) / k);
  const cells = new Map();
  for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
    const inside = [];
    let total = 0;
    for (let j = Math.floor(top + y * k); j < top + (y + 1) * k; j++) for (let i = Math.floor(left + x * k); i < left + (x + 1) * k; i++) {
      total++;
      if (i < src.w && j < src.h && solid[j * src.w + i]) inside.push(src.get(i, j));
    }
    if (inside.length < total * 0.42) continue;
    // Las líneas finas de la ilustración se perderían al promediar: si ocupan bastante, mandan.
    const dark = inside.filter((c) => light(...c) < 88);
    const use = dark.length > inside.length * 0.26 ? dark : inside.filter((c) => light(...c) >= 88);
    let c = [0, 1, 2].map((n) => use.reduce((s, p) => s + p[n], 0) / use.length);
    const l = light(...c);
    const dim = dark === use ? 0.62 : 1;
    // Más viveza y contraste, como el protagonista.
    c = c.map((v) => Math.max(0, Math.min(255, ((l + (v - l) * 1.22 - 128) * 1.1 + 124) * dim)));
    cells.set(y * dw + x, c);
  }
  const tone = limit([...cells.values()], tones);
  const out = new Img(dw + 2, dh + 2);
  for (const [i, c] of cells) out.set(i % dw + 1, Math.floor(i / dw) + 1, [...tone(c), 255]);
  const filled = (x, y) => x > 0 && y > 0 && x <= dw && y <= dh && cells.has((y - 1) * dw + x - 1);
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) {
    if (!filled(x, y) && (filled(x + 1, y) || filled(x - 1, y) || filled(x, y + 1) || filled(x, y - 1))) out.set(x, y, [12, 8, 12, 255]);
  }
  return out;
}
