// Prepara los fondos de combate para el juego.
//   node tools/preparar-fondos.mjs
// Lee recursos/originales/Battlebacks/battlebg<Nombre>.(png|gif) y escribe:
//   public/assets/fondos/<Nombre>.png   → tira de fotogramas (1 si es PNG, varios si es GIF)
//   public/assets/fondos/<Nombre>.json  → medidas y duración de cada fotograma
//   public/assets/fondos/miniaturas.png → todas en pequeño, para elegir en la selección
// Si un fondo está dibujado con píxeles dobles (cada píxel de 2×2), se guarda a la mitad
// sin perder nada, para que pese y ocupe menos memoria en el móvil.
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Img, readPNG, writePNG } from './lib/png.mjs';
import { readGIF } from './lib/gif.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'recursos', 'originales', 'Battlebacks');
const OUT = join(ROOT, 'public', 'assets', 'fondos');
const THUMB_W = 160;
const THUMB_H = 120;
const THUMB_COLS = 6;
mkdirSync(OUT, { recursive: true });

/** ¿Cada bloque de 2×2 es de un solo color en todos los fotogramas? */
function isDoubled(frames) {
  for (const f of frames) {
    if (f.w % 2 || f.h % 2) return false;
    for (let y = 0; y < f.h; y += 2)
      for (let x = 0; x < f.w; x += 2) {
        const i = f.idx(x, y);
        for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) {
          const j = f.idx(x + dx, y + dy);
          for (let k = 0; k < 4; k++) if (f.px[i + k] !== f.px[j + k]) return false;
        }
      }
  }
  return true;
}

function halve(f) {
  const o = new Img(f.w / 2, f.h / 2);
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) o.set(x, y, f.get(x * 2, y * 2));
  return o;
}

/** Reduce con media de píxeles (solo para las miniaturas). */
function shrink(f, w, h) {
  const o = new Img(w, h);
  const sx = f.w / w;
  const sy = f.h / h;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const acc = [0, 0, 0, 0];
      let n = 0;
      for (let yy = Math.floor(y * sy); yy < Math.floor((y + 1) * sy); yy++)
        for (let xx = Math.floor(x * sx); xx < Math.floor((x + 1) * sx); xx++) {
          const c = f.get(xx, yy);
          for (let k = 0; k < 4; k++) acc[k] += c[k];
          n++;
        }
      o.set(x, y, acc.map((v) => Math.round(v / n)));
    }
  return o;
}

const files = readdirSync(SRC)
  .filter((f) => /^battlebg.+\.(png|gif)$/i.test(f))
  .sort();
const names = [];
const thumbs = [];
for (const file of files) {
  const name = file.replace(/^battlebg/, '').replace(/\.(png|gif)$/i, '');
  let frames;
  let delays;
  if (/\.gif$/i.test(file)) {
    const gif = readGIF(join(SRC, file));
    frames = gif.frames.map((f) => f.img);
    delays = gif.frames.map((f) => f.delayMs || 100);
  } else {
    frames = [readPNG(join(SRC, file))];
    delays = [0];
  }
  const doubled = isDoubled(frames);
  if (doubled) frames = frames.map(halve);
  const { w, h } = frames[0];
  const cols = Math.min(frames.length, Math.max(1, Math.floor(2048 / w)));
  const rows = Math.ceil(frames.length / cols);
  if (rows * h > 2048) throw new Error(`${name}: la tira no cabe en 2048 px (${frames.length} fotogramas de ${w}×${h})`);
  const sheet = new Img(w * cols, h * rows);
  frames.forEach((f, i) => sheet.blit(f, 0, 0, w, h, (i % cols) * w, Math.floor(i / cols) * h));
  writePNG(join(OUT, `${name}.png`), sheet);
  writeFileSync(
    join(OUT, `${name}.json`),
    JSON.stringify({ frameWidth: w, frameHeight: h, frames: frames.length, delaysMs: delays }),
  );
  thumbs.push(shrink(frames[0], THUMB_W, THUMB_H));
  names.push(name);
  console.log(`${name}: ${frames.length} fotograma(s) de ${w}×${h}${doubled ? ' (píxel doble → a la mitad)' : ''}`);
}

const tRows = Math.ceil(thumbs.length / THUMB_COLS);
const sheet = new Img(THUMB_W * THUMB_COLS, THUMB_H * tRows);
thumbs.forEach((t, i) => sheet.blit(t, 0, 0, THUMB_W, THUMB_H, (i % THUMB_COLS) * THUMB_W, Math.floor(i / THUMB_COLS) * THUMB_H));
writePNG(join(OUT, 'miniaturas.png'), sheet);
console.log(`Miniaturas (${THUMB_W}×${THUMB_H}), en este orden: ${names.join(', ')}`);
