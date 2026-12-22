// Barrera de los caminos cerrados: dos postes de madera y una cadena de hierro con candado.
// Se dibuja en píxeles de arte del mismo tamaño que los del protagonista.
import { Img } from './png.mjs';

const INK = [12, 8, 12, 255];
const IRON = [[42, 48, 60], [74, 84, 100], [116, 129, 146], [172, 186, 200], [228, 238, 244]];
const WOOD = [[70, 36, 24], [104, 58, 32], [142, 84, 44], [180, 114, 60], [212, 150, 86]];
const BRASS = [[122, 74, 20], [196, 136, 34], [250, 206, 84]];

/** Pinta una forma: «shade» devuelve un color o nada; lo pintado recibe contorno negro alrededor. */
function stamp(img, x0, y0, x1, y1, shade) {
  const cells = new Map();
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = shade(x, y);
    if (c) cells.set(x + ',' + y, [x, y, c]);
  }
  for (const [x, y] of cells.values()) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (!cells.has((x + i) + ',' + (y + j))) img.set(x + i, y + j, INK);
  }
  for (const [x, y, c] of cells.values()) img.set(x, y, [...c, 255]);
}

function shadow(img, cx, cy, rx, ry) {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    if ((x / rx) ** 2 + (y / ry) ** 2 <= 1 && !img.get(cx + x, cy + y)[3]) img.set(cx + x, cy + y, [50, 31, 32, 82]);
  }
}

function post(img, cx, base, height) {
  const half = 5;
  const top = base - height;
  shadow(img, cx + 1, base, 9, 3);
  // Fuste con veta y luz por la izquierda.
  stamp(img, cx - half, top, cx + half, base, (x, y) => {
    const u = x - cx;
    if (Math.abs(u) === half && (y === top || y === base)) return;
    const grain = (y * 7 + (u + 9) * 13) % 17 === 0 || (u === 1 && y % 11 > 4) ? -1 : 0;
    const tone = u < -3 ? 3 : u < 0 ? 3 : u < 3 ? 2 : 1;
    return WOOD[Math.max(0, tone + grain)];
  });
  // Tapa cortada, vista desde arriba.
  stamp(img, cx - half, top - 3, cx + half, top + 2, (x, y) => {
    const d = ((x - cx) / (half + 0.4)) ** 2 + ((y - top + 0.5) / 2.9) ** 2;
    if (d <= 1) return d < 0.2 ? WOOD[2] : d < 0.55 ? WOOD[4] : WOOD[3];
  });
  // Abrazadera de hierro donde se sujeta la cadena.
  const ring = top + 9;
  stamp(img, cx - half - 1, ring, cx + half + 1, ring + 5, (x, y) => {
    const u = x - cx;
    if ((u === -3 || u === 3) && y === ring + 2) return IRON[4];
    return IRON[y === ring ? 3 : y === ring + 5 ? 0 : u < 0 ? 2 : 1];
  });
  // Mata de hierba al pie.
  for (const [x, h, c] of [[-7, 3, 1], [-6, 5, 0], [-4, 3, 1], [4, 3, 0], [6, 5, 1], [7, 3, 0]]) {
    for (let j = 0; j < h; j++) img.set(cx + x + (j > 2 ? Math.sign(x) : 0), base + 1 - j, [...(c ? [148, 192, 48] : [82, 140, 40]), 255]);
  }
}

/** Eslabón con volumen: de frente es un aro; de canto, una barra. */
function link(img, cx, cy, angle, edge) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const a = edge ? 5 : 6.4, b = edge ? 1.9 : 4.3;
  stamp(img, Math.floor(cx - 8), Math.floor(cy - 8), Math.ceil(cx + 8), Math.ceil(cy + 8), (x, y) => {
    const u = (x - cx) * cos + (y - cy) * sin;
    const v = -(x - cx) * sin + (y - cy) * cos;
    const straight = Math.max(0, Math.abs(u) - (a - b));
    const d = Math.hypot(straight, v);
    if (d > b || (!edge && d < b - 2.6)) return;
    // Luz desde arriba a la izquierda sobre un tubo redondo.
    const nu = Math.sign(u) * straight / (d || 1), nv = v / (d || 1);
    const round = edge ? d / b : (d - (b - 1.3)) / 1.3;
    const nx = nu * cos - nv * sin, ny = nu * sin + nv * cos;
    const glow = 2.1 - round * (nx * 0.55 + ny * 0.85) * 2;
    return IRON[Math.max(0, Math.min(4, Math.round(glow)))];
  });
}

function chain(img, from, to, sag) {
  const at = (t) => [0, 1].map((n) => from[n] + (to[n] - from[n]) * t + sag[n] * 4 * t * (1 - t));
  let length = 0;
  const marks = [[0, 0]];
  for (let i = 1; i <= 400; i++) {
    const [p, q] = [at((i - 1) / 400), at(i / 400)];
    length += Math.hypot(q[0] - p[0], q[1] - p[1]);
    marks.push([i / 400, length]);
  }
  const n = 2 * Math.round(length / 7.6 / 2) + 1; // impar: empieza y acaba igual
  const links = Array.from({ length: n }, (_, i) => {
    const t = marks.find((m) => m[1] >= (i + 0.5) * length / n - 1e-6)[0];
    const [p, q] = [at(Math.max(0, t - 0.01)), at(Math.min(1, t + 0.01))];
    return [...at(t), Math.atan2(q[1] - p[1], q[0] - p[0])];
  });
  links.forEach(([x, y, r], i) => i % 2 || link(img, x, y, r, false));
  links.forEach(([x, y, r], i) => i % 2 && link(img, x, y, r, true));
  return at(0.5).map(Math.round);
}

function padlock(img, cx, cy) {
  stamp(img, cx - 5, cy - 8, cx + 5, cy, (x, y) => {
    const d = Math.hypot(x - cx, Math.min(0, y - cy + 3));
    if (d <= 4.6 && d > 2.2) return IRON[x < cx ? 3 : 1];
  });
  stamp(img, cx - 7, cy, cx + 7, cy + 11, (x, y) => {
    const u = Math.abs(x - cx), v = y - cy;
    if (u === 7 && (v === 0 || v === 11)) return;
    if (u < 2 && v > 3 && v < 6 || u < 1 && v >= 6 && v < 9) return INK.slice(0, 3);
    return v < 2 ? BRASS[2] : u > 5 || v > 9 ? BRASS[0] : BRASS[x < cx - 2 ? 2 : 1];
  });
}

/** Cierre de un camino que sube o baja: 3 casillas de ancho. */
export function barrierAcross() {
  const img = new Img(156, 60);
  post(img, 12, 52, 34);
  post(img, 143, 52, 34);
  const [x, y] = chain(img, [18, 30], [137, 30], [0, 9]);
  padlock(img, x, y + 3);
  return img;
}

/** Cierre de un camino que va de lado a lado: 2 casillas de alto. */
export function barrierAlong() {
  const img = new Img(48, 138);
  post(img, 24, 38, 30);
  const [x, y] = chain(img, [24, 25], [24, 112], [-7, 0]);
  post(img, 24, 128, 30);
  padlock(img, x, y - 4);
  return img;
}
