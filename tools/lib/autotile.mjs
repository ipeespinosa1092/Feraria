// Autotiles de RPG Maker XP → juego completo de casillas ("blob" de 47 piezas).
// Lo usan tanto preparar-recursos.mjs (para dibujar las casillas) como
// generar-zonas.mjs (para saber qué casilla poner según los vecinos).
import { Img } from './png.mjs';

// Vecinos (bits): N, NE, E, SE, S, SO, O, NO
export const N = 1, NE = 2, E = 4, SE = 8, S = 16, SW = 32, W = 64, NW = 128;

/** Las esquinas solo cuentan si los dos lados que las tocan también son del mismo terreno. */
export function canonical(mask) {
  let m = mask & (N | E | S | W);
  if (mask & NE && mask & N && mask & E) m |= NE;
  if (mask & SE && mask & S && mask & E) m |= SE;
  if (mask & SW && mask & S && mask & W) m |= SW;
  if (mask & NW && mask & N && mask & W) m |= NW;
  return m;
}

/** Las 47 combinaciones distintas, en orden fijo. La 0 es la pieza suelta. */
export const BLOB_MASKS = (() => {
  const set = new Set();
  for (let m = 0; m < 256; m++) set.add(canonical(m));
  return [...set].sort((a, b) => a - b);
})();

/** Número de casilla (0-47) dentro del bloque de un autotile para una máscara de vecinos. */
export function blobIndex(mask) {
  return BLOB_MASKS.indexOf(canonical(mask));
}

/** Casillas por fotograma en la imagen (47 piezas + 1 hueco = 6 filas de 8). */
export const TILES_PER_FRAME = 48;

/**
 * Dibuja la pieza `mask` de un autotile RMXP (fotograma de 96×128 en `fx`)
 * sobre `out` en (dx, dy). Cada casilla se compone de 4 cuartos de 16×16.
 */
export function drawBlobTile(src, fx, mask, out, dx, dy) {
  const has = (b) => (mask & b) !== 0;
  const quads = [
    // [cuarto x, cuarto y, lado horizontal, lado vertical, esquina, interior, exterior]
    { qx: 0, qy: 0, h: W, v: N, d: NW, inner: [4, 0], col: [2, 0], row: [4, 2] },
    { qx: 1, qy: 0, h: E, v: N, d: NE, inner: [5, 0], col: [3, 5], row: [4, 2] },
    { qx: 0, qy: 1, h: W, v: S, d: SW, inner: [4, 1], col: [2, 0], row: [5, 7] },
    { qx: 1, qy: 1, h: E, v: S, d: SE, inner: [5, 1], col: [3, 5], row: [5, 7] },
  ];
  for (const q of quads) {
    let mx, my;
    if (has(q.h) && has(q.v) && !has(q.d)) [mx, my] = q.inner;
    else {
      mx = has(q.h) ? q.col[0] : q.col[1];
      my = has(q.v) ? q.row[0] : q.row[1];
    }
    out.blit(src, fx + mx * 16, my * 16, 16, 16, dx + q.qx * 16, dy + q.qy * 16);
  }
}

/** Pasa un autotile (1 o varios fotogramas en horizontal) a una tira de bloques de 48 casillas. */
export function buildBlobFrames(src) {
  const frames = Math.max(1, Math.floor(src.w / 96));
  const out = new Img(8 * 32, frames * 6 * 32);
  for (let f = 0; f < frames; f++) {
    BLOB_MASKS.forEach((mask, i) => {
      const t = f * TILES_PER_FRAME + i;
      drawBlobTile(src, f * 96, mask, out, (t % 8) * 32, Math.floor(t / 8) * 32);
    });
  }
  return { img: out, frames };
}

/** wangid de Tiled (arriba, arriba-dcha, dcha, abajo-dcha, abajo, abajo-izq, izq, arriba-izq). */
export function wangIdFor(mask, color = 1) {
  const order = [N, NE, E, SE, S, SW, W, NW];
  return order.map((b) => (mask & b ? color : 0));
}
