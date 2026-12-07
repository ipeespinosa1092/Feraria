// Piezas extra hechas a partir de los tilesets ya preparados:
//   - "trigo borde": Trigo1 sin la franja de tierra de abajo (para el borde inferior de un campo de trigo).
//   - "carromato pequeño": el carromato de Granja Maz reducido al 75 % (6×6 casillas en vez de 8×8),
//     cogiendo el píxel más cercano para que no se emborrone.
// Resultado: public/assets/mapa1/tilesets/extras.png y extras.tsj
//
// Uso:  node tools/preparar-extras.mjs   (después de preparar-recursos.mjs)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Img, readPNG, writePNG } from './lib/png.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TS_DIR = join(ROOT, 'public', 'assets', 'mapa1', 'tilesets');
const T = 32;
const COLS = 8;
const ROWS = 7;

const autotiles = readPNG(join(TS_DIR, 'autotiles.png'));
const granja = readPNG(join(TS_DIR, 'granja_maz.png'));
const AT = JSON.parse(readFileSync(join(ROOT, 'tools', 'data', 'autotiles-indice.json'), 'utf8'));
const out = new Img(COLS * T, ROWS * T);

// ---------------------------------------------------------------------------
// Trigo borde: la mitad de arriba de Trigo1 y, abajo, la parte alta de Trigo2 dada la vuelta,
// así las cañas acaban en puntas en vez de en la franja de tierra. Debajo, una sombra suave.
// ---------------------------------------------------------------------------
for (let f = 0; f < 8; f++) {
  const id1 = AT.trigo1.first + f;
  const id2 = AT.trigo2.first + f;
  const t1 = autotiles.crop((id1 % COLS) * T, Math.floor(id1 / COLS) * T, T, T);
  const t2 = autotiles.crop((id2 % COLS) * T, Math.floor(id2 / COLS) * T, T, T);
  const tile = new Img(T, T);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) tile.set(x, y, y < T / 2 ? t1.get(x, y) : t2.get(x, T - 1 - y));
  for (let x = 0; x < T; x++) {
    let low = -1;
    for (let y = T - 1; y >= 0; y--) if (tile.px[tile.idx(x, y) + 3] > 8) { low = y; break; }
    for (let k = 1; k <= 2; k++) if (low >= 0 && low + k < T) tile.set(x, low + k, [30, 60, 25, k === 1 ? 70 : 35]);
  }
  out.blit(tile, 0, 0, T, T, f * T, 0);
}

// ---------------------------------------------------------------------------
// Carromato pequeño: 8×8 casillas (256 px) → 6×6 (192 px).
// ---------------------------------------------------------------------------
{
  const SRC = 8 * T;
  const DST = 6 * T;
  const sx0 = 0;
  const sy0 = 61 * T;
  const k = SRC / DST;
  for (let y = 0; y < DST; y++) {
    for (let x = 0; x < DST; x++) {
      // vecino más cercano: mantiene los colores del pixel art sin emborronar
      const px = granja.get(sx0 + Math.floor((x + 0.5) * k), sy0 + Math.floor((y + 0.5) * k));
      out.set(x, T + y, px);
    }
  }
}

writePNG(join(TS_DIR, 'extras.png'), out);
const def = {
  type: 'tileset',
  version: '1.10',
  tiledversion: '1.11.0',
  name: 'extras',
  image: 'extras.png',
  imagewidth: out.w,
  imageheight: out.h,
  tilewidth: T,
  tileheight: T,
  columns: COLS,
  tilecount: COLS * ROWS,
  margin: 0,
  spacing: 0,
  tiles: [{ id: 0, animation: Array.from({ length: 8 }, (_, f) => ({ tileid: f, duration: 220 })) }],
};
writeFileSync(join(TS_DIR, 'extras.tsj'), JSON.stringify(def, null, 1));
console.log('extras.png y extras.tsj listos');
