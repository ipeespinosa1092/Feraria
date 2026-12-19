// Herramientas para las piezas del catálogo (tools/data/piezas.mjs):
// montar sus casillas, comprobar que no estén cortadas y dibujarlas.
// Las usan catalogo-piezas.mjs y generar-zonas.mjs.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Img, readPNG } from './png.mjs';



/** Carga un tileset (.tsj + imagen) de la carpeta `dir`. */
export function loadTileset(dir, name) {
  const def = JSON.parse(readFileSync(join(dir, `${name}.tsj`), 'utf8'));
  const img = readPNG(join(dir, def.image));
  return { name, def, img };
}

/** Filas de casillas de la pieza (0 = hueco). */
export function pieceRows(p, cols) {
  let rows = p.rows;
  if (!rows) {
    const [c0, r0, w, h] = p.rect;
    rows = Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, c) => (r0 + r) * cols + c0 + c));
  }
  const quitar = new Set(p.quitar ?? []);
  return rows.map((row) => row.map((id) => (quitar.has(id) ? 0 : id)));
}

const alphaAt = (ts, id, x, y) => {
  const c = ts.def.columns;
  return ts.img.px[ts.img.idx((id % c) * ts.def.tilewidth + x, Math.floor(id / c) * ts.def.tilewidth + y) + 3];
};
const rgbAt = (ts, id, x, y) => {
  const c = ts.def.columns;
  const i = ts.img.idx((id % c) * ts.def.tilewidth + x, Math.floor(id / c) * ts.def.tilewidth + y);
  return (ts.img.px[i] << 16) | (ts.img.px[i + 1] << 8) | ts.img.px[i + 2];
};

/** ¿La casilla está vacía (toda transparente)? */
export function tileEmpty(ts, id) {
  const T = ts.def.tilewidth;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) if (alphaAt(ts, id, x, y) > 8) return false;
  return true;
}

/** Colores de la hierba lisa: los píxeles de hierba en un borde no cuentan como "dibujo cortado". */
export function grassPalette(pueblo) {
  const T = pueblo.def.tilewidth;
  const set = new Set();
  for (const id of [1, 2, 3, 4, 10, 11, 12]) for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) set.add(rgbAt(pueblo, id, x, y));
  return set;
}

const directions = T => ({
  arriba: { dx: 0, dy: -1, edge: (k) => [k, 0], other: (k) => [k, T - 1] },
  abajo: { dx: 0, dy: 1, edge: (k) => [k, T - 1], other: (k) => [k, 0] },
  izquierda: { dx: -1, dy: 0, edge: (k) => [0, k], other: (k) => [T - 1, k] },
  derecha: { dx: 1, dy: 0, edge: (k) => [T - 1, k], other: (k) => [0, k] },
});

/** Casilla vecina en el tileset (o null si se sale). */
function tilesetNeighbour(ts, id, d) {
  const c = ts.def.columns;
  const col = id % c;
  const row = Math.floor(id / c);
  const nc = col + d.dx;
  const nr = row + d.dy;
  if (nc < 0 || nc >= c || nr < 0 || nr * c + nc >= ts.def.tilecount) return null;
  return nr * c + nc;
}

/**
 * Comprueba que la pieza no esté cortada: por cada borde exterior, si su dibujo toca el
 * borde y la casilla vecina del tileset también tiene dibujo pegado a ese borde → cortada.
 * Devuelve la lista de cortes [{ fila, col, lado, vecina, pixeles }].
 */
export function checkPiece(p, ts, grass) {
  const T = ts.def.tilewidth;
  const DIRS = directions(T);
  const rows = pieceRows(p, ts.def.columns);
  if (p.suelo) return [];
  const has = (rx, ry) => ry >= 0 && ry < rows.length && rx >= 0 && rx < rows[ry].length && rows[ry][rx] !== 0;
  const content = (id, x, y) => alphaAt(ts, id, x, y) > 8 && !grass.has(rgbAt(ts, id, x, y));
  const ok = new Set(Object.keys(p.revisado ?? {}));
  const cuts = [];
  rows.forEach((row, ry) =>
    row.forEach((id, rx) => {
      if (!id) return;
      for (const [lado, d] of Object.entries(DIRS)) {
        if (has(rx + d.dx, ry + d.dy)) continue;
        const nb = tilesetNeighbour(ts, id, d);
        if (nb === null) continue;
        let n = 0;
        for (let k = 0; k < T; k++) {
          const [ex, ey] = d.edge(k);
          if (!content(id, ex, ey)) continue;
          // vecino justo al otro lado (o un píxel en diagonal)
          for (const s of [-1, 0, 1]) {
            if (k + s < 0 || k + s >= T) continue;
            const [ox, oy] = d.other(k + s);
            if (content(nb, ox, oy)) {
              n++;
              break;
            }
          }
        }
        if (n >= 2 && !ok.has(`${ry},${rx},${lado}`)) cuts.push({ fila: ry, col: rx, lado, vecina: nb, pixeles: n });
      }
    }),
  );
  return cuts;
}

/**
 * Imagen de la pieza montada, ampliada ×`k`, con un anillo de casillas vecinas del tileset
 * en gris alrededor, cuadrícula y en rojo los bordes cortados.
 */
export function renderPiece(p, ts, cuts, k = 3) {
  const T = ts.def.tilewidth;
  const DIRS = directions(T);
  if (T === 96) k = 1;
  const rows = pieceRows(p, ts.def.columns);
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const S = T * k;
  const img = new Img((w + 2) * S, (h + 2) * S);
  // fondo de cuadros
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) img.set(x, y, ((x >> 3) + (y >> 3)) & 1 ? [205, 205, 205, 255] : [240, 240, 240, 255]);
  const draw = (id, gx, gy, gray) => {
    const c = ts.def.columns;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const [r, g, b, a] = ts.img.get((id % c) * ts.def.tilewidth + Math.floor(x / k), Math.floor(id / c) * ts.def.tilewidth + Math.floor(y / k));
        if (!a) continue;
        if (gray) {
          const l = Math.round(0.3 * r + 0.59 * g + 0.11 * b);
          img.set(gx * S + x, gy * S + y, [l, l, l, Math.round(a * 0.55)]);
        } else img.set(gx * S + x, gy * S + y, [r, g, b, a]);
      }
    }
  };
  const has = (rx, ry) => ry >= 0 && ry < h && rx >= 0 && rx < rows[ry].length && rows[ry][rx] !== 0;
  // anillo gris: para cada casilla de la pieza, sus vecinas del tileset donde la pieza no sigue
  rows.forEach((row, ry) =>
    row.forEach((id, rx) => {
      if (!id) return;
      for (const d of Object.values(DIRS)) {
        if (has(rx + d.dx, ry + d.dy)) continue;
        const nb = tilesetNeighbour(ts, id, d);
        if (nb !== null) draw(nb, rx + 1 + d.dx, ry + 1 + d.dy, true);
      }
    }),
  );
  rows.forEach((row, ry) => row.forEach((id, rx) => id && draw(id, rx + 1, ry + 1, false)));
  // cuadrícula
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (x % S === 0 || y % S === 0) img.set(x, y, [60, 60, 200, 160]);
  // cortes en rojo
  for (const c of cuts) {
    const d = DIRS[c.lado];
    const x0 = (c.col + 1) * S;
    const y0 = (c.fila + 1) * S;
    for (let q = 0; q < S; q++) {
      for (let t = 0; t < 4; t++) {
        const [ex, ey] = d.dx ? [d.dx > 0 ? S - 1 - t : t, q] : [q, d.dy > 0 ? S - 1 - t : t];
        img.set(x0 + ex, y0 + ey, [230, 0, 0, 255]);
      }
    }
  }
  return img;
}
