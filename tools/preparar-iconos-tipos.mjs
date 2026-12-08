// Recorta los 12 iconos de tipo de  recursos/originales/Interfaz/iconos_tipos.png
// (hoja de 4 × 3 círculos hecha con ChatGPT, fondo transparente) y deja uno por tipo en
// public/assets/tipos/<Tipo>.png  (128 × 128). También muestra el color de cada círculo.
// Uso:  node tools/preparar-iconos-tipos.mjs
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { Img, readPNG, writePNG } from './lib/png.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'recursos', 'originales', 'Interfaz', 'iconos_tipos.png');
const OUT = join(ROOT, 'public', 'assets', 'tipos');
const ORDER = ['Ignis', 'Aqua', 'Natura', 'Terra', 'Ventus', 'Glacies', 'Fulgur', 'Machina', 'Fortis', 'Umbra', 'Lux', 'Fera'];
const SIZE = 128;

const im = readPNG(SRC);
// 1. Buscar los círculos: zonas de píxeles visibles unidas entre sí.
const label = new Int32Array(im.w * im.h).fill(-1);
const blobs = [];
for (let y = 0; y < im.h; y++) {
  for (let x = 0; x < im.w; x++) {
    if (label[y * im.w + x] !== -1 || im.px[(y * im.w + x) * 4 + 3] < 128) continue;
    const id = blobs.length;
    const b = { x0: x, y0: y, x1: x, y1: y, n: 0 };
    const stack = [y * im.w + x];
    label[y * im.w + x] = id;
    while (stack.length) {
      const i = stack.pop();
      const px = i % im.w, py = (i - px) / im.w;
      b.n++;
      b.x0 = Math.min(b.x0, px); b.x1 = Math.max(b.x1, px); b.y0 = Math.min(b.y0, py); b.y1 = Math.max(b.y1, py);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = px + dx, ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= im.w || ny >= im.h) continue;
        const j = ny * im.w + nx;
        if (label[j] === -1 && im.px[j * 4 + 3] >= 128) { label[j] = id; stack.push(j); }
      }
    }
    blobs.push(b);
  }
}
const circles = blobs.filter((b) => b.n > 5000);
if (circles.length !== 12) throw new Error(`Esperaba 12 círculos y he encontrado ${circles.length}`);
// Ordenar por filas (de arriba abajo) y dentro de cada fila de izquierda a derecha.
circles.sort((a, b) => a.y0 - b.y0);
const rows = [circles.slice(0, 4), circles.slice(4, 8), circles.slice(8, 12)].map((r) => r.sort((a, b) => a.x0 - b.x0));

mkdirSync(OUT, { recursive: true });
const hex = (c) => '0x' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
rows.flat().forEach((b, k) => {
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const half = Math.max(b.x1 - b.x0, b.y1 - b.y0) / 2 + 2;
  // 2. Color del círculo: media de un anillo cerca del borde (ahí no hay símbolo).
  let sum = [0, 0, 0], n = 0;
  for (let a = 0; a < 360; a += 2) {
    for (const f of [0.8, 0.85, 0.9]) {
      const p = im.get(Math.round(cx + Math.cos((a * Math.PI) / 180) * half * f), Math.round(cy + Math.sin((a * Math.PI) / 180) * half * f));
      if (p[3] > 250) { sum = sum.map((s, i) => s + p[i]); n++; }
    }
  }
  // 3. Reducir a 128 × 128 haciendo la media de cada bloque (con la transparencia bien mezclada).
  const out = new Img(SIZE, SIZE);
  const step = (half * 2) / SIZE;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let r = 0, g = 0, bl = 0, a = 0, cnt = 0;
      for (let sy = 0; sy < step; sy++) {
        for (let sx = 0; sx < step; sx++) {
          const ox = Math.floor(cx - half + x * step + sx), oy = Math.floor(cy - half + y * step + sy);
          cnt++;
          if (ox < 0 || oy < 0 || ox >= im.w || oy >= im.h) continue;
          const i = oy * im.w + ox;
          if (label[i] !== blobs.indexOf(b) && im.px[i * 4 + 3] >= 128) continue; // píxeles de otro círculo
          const p = im.get(ox, oy);
          r += p[0] * p[3]; g += p[1] * p[3]; bl += p[2] * p[3]; a += p[3];
        }
      }
      if (a > 0) out.px.set([r / a, g / a, bl / a, a / cnt].map(Math.round), out.idx(x, y));
    }
  }
  writePNG(join(OUT, `${ORDER[k]}.png`), out);
  console.log(`${ORDER[k].padEnd(8)} color ${hex(sum.map((s) => s / n))}`);
});
