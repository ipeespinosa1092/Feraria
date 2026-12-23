// Quita el fondo claro de las ilustraciones que lo traen, para la carta full-art del rango S.
// Uso: node tools/recortar-ilustraciones.mjs  → public/assets/recortes/<id>.png (las originales no cambian)
import fs from 'node:fs';
import { readPNG, writePNG } from './lib/png.mjs';

const ids = ['axozap', 'bouldrino', 'creddie', 'cuprynx', 'glidelon', 'leafis', 'sheafy', 'tidlet'];
// Huecos cerrados por el dibujo (entre patas, cola…): un punto dentro de cada uno, mirado a ojo.
const HOLES = { axozap: [[259, 318]], creddie: [[243, 262]] };
const LIGHT = 206; // el canal más oscuro de un punto de fondo
const TINT = 34; // cuánto puede tener de color

fs.mkdirSync('public/assets/recortes', { recursive: true });
for (const id of ids) {
  const img = readPNG(`public/assets/ilustraciones/${id}.png`);
  const { w, h, px: data } = img;
  const low = (p) => Math.min(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]);
  const high = (p) => Math.max(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]);
  const paper = (p) => low(p) >= LIGHT && high(p) - low(p) <= TINT;
  const out = new Uint8Array(w * h);
  const queue = (HOLES[id] ?? []).map(([x, y]) => y * w + x);
  for (let x = 0; x < w; x++) queue.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) queue.push(y * w, y * w + w - 1);
  while (queue.length) {
    const p = queue.pop();
    if (out[p] || !paper(p)) continue;
    out[p] = 1;
    const x = p % w;
    if (x) queue.push(p - 1);
    if (x < w - 1) queue.push(p + 1);
    if (p >= w) queue.push(p - w);
    if (p < w * (h - 1)) queue.push(p + w);
  }
  // El borde suavizado mezcla línea y papel: se deja solo la parte de línea.
  for (let p = 0; p < w * h; p++) {
    if (out[p]) { data[p * 4 + 3] = 0; continue; }
    const near = [p - 1, p + 1, p - w, p + w, p - w - 1, p - w + 1, p + w - 1, p + w + 1].some((q) => out[q]);
    if (!near) continue;
    const alpha = Math.min(1, (255 - low(p)) / 150);
    for (let k = 0; k < 3; k++) data[p * 4 + k] = Math.max(0, Math.round((data[p * 4 + k] - 255 * (1 - alpha)) / alpha));
    data[p * 4 + 3] = Math.round(alpha * 255);
  }
  writePNG(`public/assets/recortes/${id}.png`, img);
  console.log(id, w + '×' + h, 'fondo quitado:', Math.round(100 * out.reduce((a, b) => a + b, 0) / (w * h)) + ' %');
}
