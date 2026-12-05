// Prepara los recursos gráficos del mapa 1 ("Los trigales").
//
// Lee los originales de  FERARIA\TILESETS REFERENCIA  (formato RPG Maker XP)
// y deja en  public/assets/mapa1/  solo lo que usa el mapa 1, ya listo:
//   tilesets/pueblo_trigo.png, granja_maz.png  → sin los rellenos de color (huecos y marcas)
//   tilesets/autotiles.png                     → autotiles convertidos a juegos completos de casillas
//   tilesets/tinta.png                         → manchas de tinta (hechas por código, con brillo)
//   tilesets/objetos.png                       → cofres y marcadores (borrones, rival, Orden, Creddie…)
//   tilesets/colision.png                      → casilla roja para pintar las colisiones en Tiled
//   tilesets/*.tsj                             → la descripción de cada tileset para Tiled
//   personajes/jugador_marcador.png            → marcador del jugador 32×48, 4 direcciones
//   combate/battlebgTrigo.png (+ .json)        → fondo de combate animado en tira de fotogramas
//
// Uso:  node tools/preparar-recursos.mjs
// No necesita nada instalado aparte de Node. Se puede repetir sin miedo: sobrescribe lo generado.
import { copyFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Img, readPNG, writePNG } from './lib/png.mjs';
import { readGIF } from './lib/gif.mjs';
import { BLOB_MASKS, TILES_PER_FRAME, buildBlobFrames, wangIdFor } from './lib/autotile.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REFERENCIA = join(ROOT, '..', 'TILESETS REFERENCIA');
// Copia de los originales dentro del repositorio (solo los que usa el mapa 1).
const SRC = join(ROOT, 'recursos', 'originales');
const OUT = join(ROOT, 'public', 'assets', 'mapa1');
const TS_DIR = join(OUT, 'tilesets');
const T = 32;

// Los únicos archivos que se copian de TILESETS REFERENCIA. Nada de Front,
// ni Pokémon, ni personajes del fangame.
const ORIGINALES = [
  'Tilesets/Pueblo Trigo.png',
  'Tilesets/Granja_Maz.png',
  'Autotiles/CaminoPradera.png',
  'Autotiles/Trigo1.png',
  'Autotiles/Trigo2.png',
  'Autotiles/Flor.png',
  'Autotiles/Flor1.png',
  'Autotiles/Flor2.png',
  'Autotiles/AguaGranja.png',
  'Autotiles/Charco.png',
  'Autotiles/HogueraInterior.png',
  'Battlebacks/battlebgTrigo.gif',
  'Characters/CofreAzul.png',
  'Characters/CofreMonedo.png',
  'Characters/CofreMonedoRaro.png',
];

// 0. Copiar los originales (si la carpeta de referencia está en este PC).
if (existsSync(REFERENCIA)) {
  for (const f of ORIGINALES) {
    mkdirSync(dirname(join(SRC, f)), { recursive: true });
    copyFileSync(join(REFERENCIA, f), join(SRC, f));
  }
  console.log(`Copiados ${ORIGINALES.length} originales a recursos/originales`);
} else if (!existsSync(SRC)) {
  console.error(`No encuentro los originales ni en ${REFERENCIA} ni en ${SRC}`);
  process.exit(1);
}
mkdirSync(TS_DIR, { recursive: true });
mkdirSync(join(ROOT, 'tools', 'data'), { recursive: true });

function saveTsj(name, def) {
  writeFileSync(join(TS_DIR, `${name}.tsj`), JSON.stringify(def, null, 1));
}

function tsjBase(name, image, img, tw = T, th = T) {
  const columns = Math.floor(img.w / tw);
  return {
    type: 'tileset',
    version: '1.10',
    tiledversion: '1.11.0',
    name,
    image,
    imagewidth: img.w,
    imageheight: img.h,
    tilewidth: tw,
    tileheight: th,
    columns,
    tilecount: columns * Math.floor(img.h / th),
    margin: 0,
    spacing: 0,
  };
}

// ---------------------------------------------------------------------------
// 1. Tilesets: los rellenos de color plano (huecos y marcas) pasan a transparentes
// ---------------------------------------------------------------------------
// Colores de relleno que se usan en estos tilesets para marcar huecos.
const FILL_COLORS = [
  [0, 229, 255], // cian
  [255, 0, 0], // rojo
];

function isFill(img, i, fills) {
  return fills.some(([r, g, b]) => img.px[i] === r && img.px[i + 1] === g && img.px[i + 2] === b);
}

/**
 * Quita los rellenos. Si una casilla es casi toda relleno, se vacía entera:
 * así desaparecen también las flechas y notas pintadas encima del relleno.
 */
function cleanFills(img, fills) {
  let cleared = 0;
  for (let ty = 0; ty < img.h / T; ty++) {
    for (let tx = 0; tx < img.w / T; tx++) {
      let n = 0;
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) if (isFill(img, img.idx(tx * T + x, ty * T + y), fills)) n++;
      if (n === 0) continue;
      const wipeAll = n >= T * T * 0.5;
      for (let y = 0; y < T; y++) {
        for (let x = 0; x < T; x++) {
          const i = img.idx(tx * T + x, ty * T + y);
          if (wipeAll || isFill(img, i, fills)) img.px.fill(0, i, i + 4);
        }
      }
      cleared++;
    }
  }
  return cleared;
}

for (const [file, name] of [
  ['Pueblo Trigo.png', 'pueblo_trigo'],
  ['Granja_Maz.png', 'granja_maz'],
]) {
  const img = readPNG(join(SRC, 'Tilesets', file));
  const n = cleanFills(img, FILL_COLORS);
  writePNG(join(TS_DIR, `${name}.png`), img);
  saveTsj(name, tsjBase(name, `${name}.png`, img));
  console.log(`Tileset ${file}: ${n} casillas con relleno limpiadas`);
}

// ---------------------------------------------------------------------------
// 2. Autotiles → un solo tileset con todos, cada uno como juego completo de casillas
// ---------------------------------------------------------------------------
// tipo 'blob': autotile RMXP normal (96×128 por fotograma).
// tipo 'tira': una casilla animada con los fotogramas en horizontal (32×32 cada uno).
// tipo 'hoguera': chimenea de 2 casillas de ancho dentro de un autotile (fila 2, columnas 0-1).
const AUTOTILES = [
  { key: 'camino', file: 'CaminoPradera.png', kind: 'blob', ms: 0, color: '#e8c07e' },
  { key: 'charco', file: 'Charco.png', kind: 'blob', ms: 0, color: '#4fa3ff' },
  { key: 'agua', file: 'AguaGranja.png', kind: 'blob', ms: 400, color: '#7de2ff' },
  { key: 'flor', file: 'Flor.png', kind: 'blob', ms: 400, color: '#d93d4d' },
  { key: 'flor1', file: 'Flor1.png', kind: 'blob', ms: 400, color: '#ff6fa0' },
  { key: 'flor2', file: 'Flor2.png', kind: 'blob', ms: 400, color: '#c08cff' },
  { key: 'trigo1', file: 'Trigo1.png', kind: 'tira', ms: 220 },
  { key: 'trigo2', file: 'Trigo2.png', kind: 'tira', ms: 220 },
  { key: 'hoguera', file: 'HogueraInterior.png', kind: 'hoguera', ms: 140, bg: [0, 96, 27] },
];

const pieces = []; // { key, img (8 columnas), tiles, frames, kind, ms }
for (const a of AUTOTILES) {
  const src = readPNG(join(SRC, 'Autotiles', a.file));
  if (a.bg) cleanFills(src, [a.bg]);
  if (a.kind === 'blob') {
    const { img, frames } = buildBlobFrames(src);
    pieces.push({ ...a, img, frames, perFrame: TILES_PER_FRAME });
  } else if (a.kind === 'tira') {
    const frames = Math.floor(src.w / T);
    const img = new Img(8 * T, Math.ceil(frames / 8) * T);
    for (let f = 0; f < frames; f++) img.blit(src, f * T, 0, T, T, (f % 8) * T, Math.floor(f / 8) * T);
    pieces.push({ ...a, img, frames, perFrame: 1 });
  } else {
    const frames = Math.floor(src.w / 96);
    const img = new Img(8 * T, T);
    for (let f = 0; f < frames; f++) img.blit(src, f * 96, 2 * T, 2 * T, T, f * 2 * T, 0);
    pieces.push({ ...a, img, frames, perFrame: 2 });
  }
}

const atHeight = pieces.reduce((s, p) => s + p.img.h, 0);
const atlas = new Img(8 * T, atHeight);
const atDef = tsjBase('autotiles', 'autotiles.png', atlas);
atDef.tiles = [];
atDef.wangsets = [];
const autotileIndex = {}; // para generar-zonas: dónde empieza cada autotile
let y = 0;
for (const p of pieces) {
  atlas.blit(p.img, 0, 0, p.img.w, p.img.h, 0, y);
  const first = (y / T) * 8;
  autotileIndex[p.key] = { first, kind: p.kind, frames: p.frames, perFrame: p.perFrame };
  // Animaciones: cada casilla del primer fotograma apunta a las mismas casillas de los siguientes.
  if (p.frames > 1) {
    for (let k = 0; k < p.perFrame; k++) {
      if (p.kind === 'blob' && k >= BLOB_MASKS.length) continue;
      atDef.tiles.push({
        id: first + k,
        animation: Array.from({ length: p.frames }, (_, f) => ({ tileid: first + f * p.perFrame + k, duration: p.ms })),
      });
    }
  }
  // Terreno para Tiled: así se puede pintar con la brocha de terrenos.
  if (p.kind === 'blob') {
    atDef.wangsets.push({
      name: p.key,
      type: 'mixed',
      tile: first + BLOB_MASKS.indexOf(255),
      colors: [{ name: p.key, color: p.color, tile: first + BLOB_MASKS.indexOf(255), probability: 1 }],
      wangtiles: BLOB_MASKS.map((m, i) => ({ tileid: first + i, wangid: wangIdFor(m) })),
    });
  }
  y += p.img.h;
}
writePNG(join(TS_DIR, 'autotiles.png'), atlas);
saveTsj('autotiles', atDef);
writeFileSync(join(ROOT, 'tools', 'data', 'autotiles-indice.json'), JSON.stringify(autotileIndex, null, 1));
console.log(`Autotiles: ${pieces.map((p) => p.key).join(', ')} → autotiles.png (${atlas.w}×${atlas.h})`);

// ---------------------------------------------------------------------------
// Utilidades de dibujo por código
// ---------------------------------------------------------------------------
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Máscara de forma (array w×h de 0/1) hecha con círculos. */
function blobMask(w, h, circles) {
  const m = new Uint8Array(w * h);
  for (const [cx, cy, r] of circles) {
    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) {
        const dx = xx + 0.5 - cx;
        const dy = (yy + 0.5 - cy) * 1.0;
        if (dx * dx + dy * dy <= r * r) m[yy * w + xx] = 1;
      }
    }
  }
  return m;
}

function maskAt(m, w, h, x, yy) {
  return x >= 0 && yy >= 0 && x < w && yy < h && m[yy * w + x] === 1;
}

/** Distancia (en píxeles, aproximada) al borde de la máscara, desde fuera. */
function outsideDist(m, w, h, x, yy, max) {
  for (let d = 1; d <= max; d++) {
    for (let oy = -d; oy <= d; oy++) for (let ox = -d; ox <= d; ox++) {
      if (Math.max(Math.abs(ox), Math.abs(oy)) !== d) continue;
      if (maskAt(m, w, h, x + ox, yy + oy)) return d;
    }
  }
  return Infinity;
}

// ---------------------------------------------------------------------------
// 3. Manchas de tinta (con brillo tenue animado): tinta.png
// ---------------------------------------------------------------------------
const INK = [22, 17, 34];
const INK_RIM = [48, 33, 74];
const INK_SHINE = [132, 98, 190];
const GLOW = [150, 90, 230];
const INK_FRAMES = 4;

/** Dibuja una mancha de w×h en `out` (dx, dy) para el fotograma f. */
function drawInk(out, dx, dy, w, h, circles, f, seed) {
  const m = blobMask(w, h, circles);
  const r = rng(seed);
  const shines = Array.from({ length: Math.max(2, Math.round((w * h) / 300)) }, () => {
    // elegir un punto dentro de la mancha
    for (let k = 0; k < 50; k++) {
      const x = Math.floor(r() * w);
      const yy = Math.floor(r() * h);
      if (maskAt(m, w, h, x, yy) && maskAt(m, w, h, x, yy - 2) && maskAt(m, w, h, x + 2, yy)) return [x, yy];
    }
    return null;
  }).filter(Boolean);
  const pulse = [0.55, 0.8, 1, 0.8][f]; // el brillo sube y baja
  for (let yy = 0; yy < h; yy++) {
    for (let x = 0; x < w; x++) {
      if (maskAt(m, w, h, x, yy)) {
        const edge = !maskAt(m, w, h, x - 1, yy) || !maskAt(m, w, h, x + 1, yy) || !maskAt(m, w, h, x, yy - 1) || !maskAt(m, w, h, x, yy + 1);
        out.set(dx + x, dy + yy, edge ? [...INK_RIM, 255] : [...INK, 255]);
      } else {
        const d = outsideDist(m, w, h, x, yy, 2);
        if (d <= 2) out.set(dx + x, dy + yy, [...GLOW, Math.round((d === 1 ? 70 : 32) * pulse)]);
      }
    }
  }
  // reflejos: un píxel claro que se desliza un poco en cada fotograma
  shines.forEach(([sx, sy], i) => {
    const ox = (f + i) % INK_FRAMES === 3 ? 1 : 0;
    out.set(dx + sx + ox, dy + sy, [...INK_SHINE, Math.round(200 * pulse)]);
    out.set(dx + sx + ox + 1, dy + sy, [...INK_SHINE, Math.round(110 * pulse)]);
  });
}

// Variantes (dentro de una casilla de 32×32, salvo el charco grande de 2×2).
const INK_SMALL = [
  { seed: 11, circles: [[16, 18, 7], [21, 15, 4], [11, 21, 3], [25, 23, 1.6]] },
  { seed: 12, circles: [[15, 16, 9], [22, 21, 5], [8, 12, 2.5], [26, 9, 1.8]] },
  { seed: 13, circles: [[10, 12, 3], [19, 20, 4], [24, 11, 2], [7, 25, 2]] }, // salpicaduras
  { seed: 14, circles: [[16, 16, 11], [8, 22, 5], [24, 9, 5], [26, 24, 3]] },
];
const INK_BIG = { seed: 21, circles: [[30, 32, 18], [44, 26, 12], [18, 44, 10], [46, 46, 8], [12, 18, 4], [56, 14, 3]] };

const inkCols = 8;
const inkPerFrame = INK_SMALL.length + 4; // 4 pequeñas + charco grande (4 casillas)
const ink = new Img(inkCols * T, Math.ceil((inkPerFrame * INK_FRAMES) / inkCols) * T);
const inkDef = tsjBase('tinta', 'tinta.png', ink);
inkDef.tiles = [];
for (let f = 0; f < INK_FRAMES; f++) {
  const base = f * inkPerFrame;
  INK_SMALL.forEach((v, i) => {
    const t = base + i;
    drawInk(ink, (t % inkCols) * T, Math.floor(t / inkCols) * T, T, T, v.circles, f, v.seed);
  });
  // charco grande: se dibuja en 64×64 y se reparte en 4 casillas
  const big = new Img(64, 64);
  drawInk(big, 0, 0, 64, 64, INK_BIG.circles, f, INK_BIG.seed);
  for (let k = 0; k < 4; k++) {
    const t = base + INK_SMALL.length + k;
    ink.blit(big, (k % 2) * T, Math.floor(k / 2) * T, T, T, (t % inkCols) * T, Math.floor(t / inkCols) * T);
  }
}
for (let k = 0; k < inkPerFrame; k++) {
  inkDef.tiles.push({
    id: k,
    animation: Array.from({ length: INK_FRAMES }, (_, f) => ({ tileid: f * inkPerFrame + k, duration: 450 })),
  });
}
writePNG(join(TS_DIR, 'tinta.png'), ink);
saveTsj('tinta', inkDef);
console.log('Tinta: 4 manchas + charco grande, 4 fotogramas de brillo');

// ---------------------------------------------------------------------------
// 4. Casilla de colisión (solo se ve en Tiled y en el modo desarrollo)
// ---------------------------------------------------------------------------
const col = new Img(T, T);
for (let yy = 0; yy < T; yy++) {
  for (let x = 0; x < T; x++) {
    const border = x < 2 || yy < 2 || x > T - 3 || yy > T - 3;
    const diag = (x + yy) % 8 < 2;
    col.set(x, yy, [230, 40, 60, border ? 200 : diag ? 120 : 70]);
  }
}
writePNG(join(TS_DIR, 'colision.png'), col);
saveTsj('colision', tsjBase('colision', 'colision.png', col));

// ---------------------------------------------------------------------------
// 5. Objetos (casillas de 48×48): cofres reales + marcadores provisionales
// ---------------------------------------------------------------------------
const O = 48;
const OBJ_NAMES = [
  'cofre_captura', 'cofre_captura_abierto',
  'cofre_objetos', 'cofre_objetos_abierto',
  'cofre_raro', 'cofre_raro_abierto',
  'borron', 'borron_largo',
  'alfa', 'rival',
  'soldado_orden', 'creddie_corrupto',
  'cartel', 'hoguera_marca',
];
const objCols = 8;
const objImg = new Img(objCols * O, Math.ceil(OBJ_NAMES.length / objCols) * O);
const objAt = (name) => {
  const i = OBJ_NAMES.indexOf(name);
  return [(i % objCols) * O, Math.floor(i / objCols) * O];
};

// Cofres: hoja de personaje RMXP (4×4 fotogramas de 32×64). Fila 0 = abrirse.
for (const [file, key] of [
  ['CofreAzul.png', 'cofre_captura'],
  ['CofreMonedo.png', 'cofre_objetos'],
  ['CofreMonedoRaro.png', 'cofre_raro'],
]) {
  const sheet = readPNG(join(SRC, 'Characters', file));
  const fw = sheet.w / 4;
  const fh = sheet.h / 4;
  const [cx, cy] = objAt(key);
  objImg.blit(sheet, 0, fh - O, fw, O, cx + (O - fw) / 2, cy);
  const [ox, oy] = objAt(`${key}_abierto`);
  objImg.blit(sheet, 3 * fw, fh - O, fw, O, ox + (O - fw) / 2, oy);
}

/** Rellena una máscara con color y le pone un contorno oscuro. */
function paintMask(out, dx, dy, w, h, m, fill, outline, shade) {
  for (let yy = 0; yy < h; yy++) {
    for (let x = 0; x < w; x++) {
      if (maskAt(m, w, h, x, yy)) {
        const lower = shade && !maskAt(m, w, h, x, yy + 2);
        out.set(dx + x, dy + yy, lower ? shade : fill);
      } else if (outline && (maskAt(m, w, h, x - 1, yy) || maskAt(m, w, h, x + 1, yy) || maskAt(m, w, h, x, yy - 1) || maskAt(m, w, h, x, yy + 1))) {
        out.set(dx + x, dy + yy, outline);
      }
    }
  }
}

function shadowAt(out, cx, cy, rx, ry) {
  for (let yy = -ry; yy <= ry; yy++) for (let x = -rx; x <= rx; x++) {
    if ((x * x) / (rx * rx) + (yy * yy) / (ry * ry) <= 1) out.set(cx + x, cy + yy, [0, 0, 0, 70]);
  }
}

const FERA = [217, 197, 160];

function drawBorron(name, circles, eyes, aura) {
  const [ox, oy] = objAt(name);
  shadowAt(objImg, ox + 24, oy + 43, 12, 3);
  const m = blobMask(O, O, circles);
  // aura de tinta (más marcada en el alfa)
  for (let yy = 0; yy < O; yy++) for (let x = 0; x < O; x++) {
    if (maskAt(m, O, O, x, yy)) continue;
    const d = outsideDist(m, O, O, x, yy, aura);
    if (d <= aura) objImg.set(ox + x, oy + yy, [...GLOW, Math.round(110 / d)]);
  }
  paintMask(objImg, ox, oy, O, O, m, [...INK, 255], [10, 8, 16, 255], [...INK_RIM, 255]);
  // vetas del color de su tipo (Fera)
  const r = rng(circles.length * 7 + aura);
  for (let k = 0; k < 14; k++) {
    const x = Math.floor(r() * O);
    const yy = Math.floor(r() * O);
    if (maskAt(m, O, O, x, yy) && maskAt(m, O, O, x + 1, yy)) {
      objImg.set(ox + x, oy + yy, [...FERA, 150]);
      objImg.set(ox + x + 1, oy + yy, [...FERA, 90]);
    }
  }
  for (const [ex, ey] of eyes) {
    for (let yy = 0; yy < 4; yy++) for (let x = 0; x < 3; x++) objImg.set(ox + ex + x, oy + ey + yy, [245, 240, 230, 255]);
    objImg.set(ox + ex + 1, oy + ey + 2, [20, 20, 30, 255]);
    objImg.set(ox + ex + 1, oy + ey + 3, [20, 20, 30, 255]);
  }
}

drawBorron('borron', [[24, 32, 11], [17, 36, 6], [31, 36, 6], [24, 24, 6]], [[19, 27], [27, 27]], 2);
drawBorron('borron_largo', [[16, 35, 7], [24, 33, 8], [33, 35, 7], [38, 38, 3], [10, 38, 3]], [[20, 29], [27, 29]], 2);
drawBorron('alfa', [[24, 30, 12], [15, 35, 7], [33, 35, 7], [24, 20, 7], [17, 18, 3], [31, 18, 3], [12, 26, 3], [36, 26, 3]], [[18, 25], [27, 25]], 4);

/** Persona sencilla (rival y soldado de la Orden), mirando abajo. */
function drawPerson(name, body, bodyShade, head, hair, hood) {
  const [ox, oy] = objAt(name);
  shadowAt(objImg, ox + 24, oy + 44, 9, 3);
  const bodyM = blobMask(O, O, [[24, 33, 7], [24, 38, 7], [20, 40, 4], [28, 40, 4]]);
  paintMask(objImg, ox, oy, O, O, bodyM, body, [20, 20, 28, 255], bodyShade);
  const headM = blobMask(O, O, [[24, 20, 7]]);
  paintMask(objImg, ox, oy, O, O, headM, head, [20, 20, 28, 255], null);
  const hairM = blobMask(O, O, hood ? [[24, 18, 8.5]] : [[24, 16, 7]]);
  for (let yy = 0; yy < O; yy++) for (let x = 0; x < O; x++) {
    if (!maskAt(hairM, O, O, x, yy)) continue;
    const face = hood ? yy >= 17 && Math.abs(x + 0.5 - 24) < 5 : yy >= 18;
    if (!face) objImg.set(ox + x, oy + yy, hair);
  }
  for (const ex of [21, 26]) {
    objImg.set(ox + ex, oy + 21, [20, 20, 28, 255]);
    objImg.set(ox + ex, oy + 22, [20, 20, 28, 255]);
  }
  // pies
  for (const fx of [20, 26]) for (let yy = 44; yy < 46; yy++) for (let x = 0; x < 3; x++) objImg.set(ox + fx + x, oy + yy, [30, 30, 40, 255]);
}
drawPerson('rival', [228, 87, 46, 255], [176, 60, 30, 255], [242, 205, 170, 255], [70, 45, 35, 255], false);
drawPerson('soldado_orden', [52, 36, 82, 255], [32, 22, 52, 255], [230, 200, 170, 255], [28, 20, 44, 255], true);
// Emblema de la Orden del Borrón: una gota de tinta en el pecho
{
  const [ox, oy] = objAt('soldado_orden');
  for (const [x, yy] of [[24, 31], [23, 32], [24, 32], [25, 32], [23, 33], [24, 33], [25, 33], [24, 34]]) objImg.set(ox + x, oy + yy, [150, 90, 230, 255]);
}

// Creddie corrompido: su sprite de combate reducido a la mitad, oscurecido y con manchas de tinta.
{
  const cre = readPNG(join(ROOT, 'public', 'assets', 'criaturas', 'creddie.png'));
  const [ox, oy] = objAt('creddie_corrupto');
  shadowAt(objImg, ox + 24, oy + 44, 13, 3);
  const r = rng(99);
  for (let yy = 0; yy < 48; yy++) {
    for (let x = 0; x < 48; x++) {
      const [cr, cg, cb, ca] = cre.get(x * 2, yy * 2);
      if (ca < 128) continue;
      const k = 0.62; // más oscuro y algo morado
      objImg.set(ox + x, oy + yy, [Math.round(cr * k + 14), Math.round(cg * k * 0.9), Math.round(cb * k + 30), 255]);
      if (r() < 0.06) objImg.set(ox + x, oy + yy, [...INK, 255]);
    }
  }
  // contorno de tinta morada
  const m = new Uint8Array(O * O);
  for (let yy = 0; yy < O; yy++) for (let x = 0; x < O; x++) m[yy * O + x] = cre.get(x * 2, yy * 2)[3] >= 128 ? 1 : 0;
  for (let yy = 0; yy < O; yy++) for (let x = 0; x < O; x++) {
    if (m[yy * O + x]) continue;
    const d = outsideDist(m, O, O, x, yy, 2);
    if (d <= 2) objImg.set(ox + x, oy + yy, [...GLOW, d === 1 ? 170 : 70]);
  }
}

// Cartel de madera
{
  const [ox, oy] = objAt('cartel');
  shadowAt(objImg, ox + 24, oy + 44, 8, 2);
  for (let yy = 30; yy < 45; yy++) for (let x = 22; x < 26; x++) objImg.set(ox + x, oy + yy, x === 22 ? [90, 60, 35, 255] : [130, 90, 52, 255]);
  for (let yy = 18; yy < 33; yy++) {
    for (let x = 11; x < 37; x++) {
      const border = yy === 18 || yy === 32 || x === 11 || x === 36;
      objImg.set(ox + x, oy + yy, border ? [80, 52, 30, 255] : (yy % 5 === 0 ? [168, 120, 70, 255] : [192, 142, 86, 255]));
    }
  }
  for (const yy of [22, 25, 28]) for (let x = 15; x < 33; x++) if ((x + yy) % 7 !== 0) objImg.set(ox + x, oy + yy, [96, 64, 38, 255]);
}

// Marca de la hoguera (por si se quiere poner como objeto suelto): un aro de piedras con fuego.
{
  const [ox, oy] = objAt('hoguera_marca');
  shadowAt(objImg, ox + 24, oy + 40, 13, 4);
  for (let a = 0; a < 10; a++) {
    const ang = (a / 10) * Math.PI * 2;
    const sx = Math.round(24 + Math.cos(ang) * 11);
    const sy = Math.round(38 + Math.sin(ang) * 5);
    for (let yy = -2; yy <= 1; yy++) for (let x = -2; x <= 2; x++) objImg.set(ox + sx + x, oy + sy + yy, yy === -2 ? [170, 168, 160, 255] : [120, 118, 112, 255]);
  }
  const fire = blobMask(O, O, [[24, 33, 6], [22, 28, 4], [26, 25, 3], [24, 21, 2]]);
  paintMask(objImg, ox, oy, O, O, fire, [255, 160, 40, 255], [200, 70, 20, 255], [255, 220, 90, 255]);
}

writePNG(join(TS_DIR, 'objetos.png'), objImg);
const objDef = tsjBase('objetos', 'objetos.png', objImg, O, O);
objDef.tilecount = OBJ_NAMES.length;
objDef.tiles = OBJ_NAMES.map((n, id) => ({ id, type: n, properties: [{ name: 'nombre', type: 'string', value: n }] }));
saveTsj('objetos', objDef);
writeFileSync(join(ROOT, 'tools', 'data', 'objetos-indice.json'), JSON.stringify(OBJ_NAMES));
console.log(`Objetos: ${OBJ_NAMES.length} (cofres reales + marcadores provisionales)`);

// ---------------------------------------------------------------------------
// 6. Marcador del jugador: 32×48, 3 fotogramas (quieto, pie izq., pie dcho.) × 4 direcciones
// ---------------------------------------------------------------------------
{
  const PW = 32;
  const PH = 48;
  const dirs = ['down', 'left', 'right', 'up'];
  const hero = new Img(PW * 3, PH * 4);
  const OUTL = [24, 28, 40, 255];
  dirs.forEach((dir, row) => {
    for (let f = 0; f < 3; f++) {
      const ox = f * PW;
      const oy = row * PH;
      const bob = f === 0 ? 0 : 1; // al andar baja un píxel
      shadowAt(hero, ox + 16, oy + 44, 9, 3);
      // pies
      const step = f === 1 ? -2 : f === 2 ? 2 : 0;
      const feet = dir === 'left' || dir === 'right' ? [[13 + step, 0], [17 - step, 0]] : [[11, step < 0 ? -1 : 0], [18, step > 0 ? -1 : 0]];
      for (const [fx, fy] of feet) for (let yy = 41; yy < 44; yy++) for (let x = 0; x < 4; x++) hero.set(ox + fx + x, oy + yy + fy, [40, 44, 60, 255]);
      // cuerpo (chaqueta verde azulada, el color del jugador)
      const bodyM = blobMask(PW, PH, [[16, 31 + bob, 7], [16, 36 + bob, 6.5]]);
      paintMask(hero, ox, oy, PW, PH, bodyM, [38, 150, 140, 255], OUTL, [26, 110, 104, 255]);
      // mochila
      if (dir === 'up') for (let yy = 27; yy < 37; yy++) for (let x = 11; x < 21; x++) hero.set(ox + x, oy + yy + bob, yy === 27 || x === 11 || x === 20 ? [120, 70, 40, 255] : [168, 108, 60, 255]);
      if (dir === 'left') for (let yy = 28; yy < 37; yy++) for (let x = 19; x < 23; x++) hero.set(ox + x, oy + yy + bob, [150, 95, 52, 255]);
      if (dir === 'right') for (let yy = 28; yy < 37; yy++) for (let x = 9; x < 13; x++) hero.set(ox + x, oy + yy + bob, [150, 95, 52, 255]);
      // cabeza
      const headM = blobMask(PW, PH, [[16, 17 + bob, 8]]);
      paintMask(hero, ox, oy, PW, PH, headM, [244, 208, 172, 255], OUTL, null);
      // pelo / gorra
      for (let yy = 0; yy < PH; yy++) for (let x = 0; x < PW; x++) {
        if (!maskAt(headM, PW, PH, x, yy)) continue;
        const ry = yy - bob;
        let hairPx = ry <= 13;
        if (dir === 'up') hairPx = ry <= 22;
        if (dir === 'left') hairPx = ry <= 13 || (x >= 19 && ry <= 20);
        if (dir === 'right') hairPx = ry <= 13 || (x <= 12 && ry <= 20);
        if (hairPx) hero.set(ox + x, oy + yy, ry <= 10 ? [232, 186, 60, 255] : [92, 58, 40, 255]);
      }
      // visera de la gorra
      if (dir === 'down') for (let x = 10; x < 22; x++) hero.set(ox + x, oy + 11 + bob, [200, 150, 40, 255]);
      if (dir === 'left') for (let x = 6; x < 14; x++) hero.set(ox + x, oy + 11 + bob, [200, 150, 40, 255]);
      if (dir === 'right') for (let x = 18; x < 26; x++) hero.set(ox + x, oy + 11 + bob, [200, 150, 40, 255]);
      // ojos
      const eyes = dir === 'down' ? [12, 19] : dir === 'left' ? [11] : dir === 'right' ? [20] : [];
      for (const ex of eyes) for (let yy = 16; yy < 19; yy++) hero.set(ox + ex, oy + yy + bob, [30, 30, 40, 255]);
    }
  });
  writePNG(join(OUT, 'personajes', 'jugador_marcador.png'), hero);
  console.log('Jugador: marcador 32×48 con 4 direcciones');
}

// ---------------------------------------------------------------------------
// 7. Fondo de combate: GIF → tira de fotogramas (Phaser no reproduce GIF)
// ---------------------------------------------------------------------------
{
  const gif = readGIF(join(SRC, 'Battlebacks', 'battlebgTrigo.gif'));
  const cols = 4;
  const rows = Math.ceil(gif.frames.length / cols);
  const sheet = new Img(gif.w * cols, gif.h * rows);
  gif.frames.forEach((fr, i) => sheet.blit(fr.img, 0, 0, gif.w, gif.h, (i % cols) * gif.w, Math.floor(i / cols) * gif.h));
  writePNG(join(OUT, 'combate', 'battlebgTrigo.png'), sheet);
  writeFileSync(
    join(OUT, 'combate', 'battlebgTrigo.json'),
    JSON.stringify({ frameWidth: gif.w, frameHeight: gif.h, frames: gif.frames.length, delaysMs: gif.frames.map((f) => f.delayMs) }, null, 1),
  );
  console.log(`Fondo de combate: ${gif.frames.length} fotogramas de ${gif.w}×${gif.h}`);
}

console.log('Listo.');
