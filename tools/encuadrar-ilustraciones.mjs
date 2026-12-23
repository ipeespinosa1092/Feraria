// Mide cada criatura dentro de su ilustración para que todas se vean a un tamaño parecido en la carta.
// Uso: node tools/encuadrar-ilustraciones.mjs  → src/data/encuadre.json. Las ilustraciones no cambian.
// Repetir al añadir o cambiar una ilustración.
import fs from 'node:fs';
import { readPNG } from './lib/png.mjs';

const dir = 'public/assets/ilustraciones/';
// En altos del recuadro de la carta.
const AREA = 0.36; // superficie de criatura que buscan todas
const TALL = 0.93; // alto máximo
const WIDE = 1.3; // ancho máximo
const BOX = 1.408; // ancho del hueco del dibujo

const all = {};
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.png'))) {
  const { w, h, px } = readPNG(dir + file);
  // Fondo: lo transparente o casi blanco que llega hasta el borde. Así cuentan las tripas y plumas blancas.
  const paper = (p) => px[p * 4 + 3] < 40 || Math.min(px[p * 4], px[p * 4 + 1], px[p * 4 + 2]) >= 225;
  const out = new Uint8Array(w * h);
  const queue = [];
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
  // Las filas y columnas con motas sueltas no cuentan.
  const cols = new Uint32Array(w);
  const rows = new Uint32Array(h);
  let area = 0;
  for (let p = 0; p < w * h; p++) if (!out[p]) { cols[p % w]++; rows[Math.floor(p / w)]++; area++; }
  const ends = (list) => [list.findIndex((n) => n > 3), list.findLastIndex((n) => n > 3) + 1];
  const [x0, x1] = ends(cols);
  const [y0, y1] = ends(rows);
  const unit = Math.min(1 / h, BOX / w); // lo que mide un punto al encajar el dibujo en el hueco
  const k = Math.min(Math.sqrt(AREA / area) / unit, TALL / (y1 - y0) / unit, WIDE / (x1 - x0) / unit);
  const pct = (n) => Math.round(n * 1000) / 10;
  all[file.slice(0, -4)] = [Math.round(k * 100) / 100, pct((w - x0 - x1) / 2 * unit / BOX), pct((h - y0 - y1) / 2 * unit)];
}
fs.writeFileSync('src/data/encuadre.json', '{\n' + Object.entries(all).map(([id, v]) => `  "${id}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
console.log(Object.keys(all).length + ' ilustraciones medidas');
