// Genera las 10 zonas del mapa 1 ("Los trigales") en formato Tiled (.tmj)
// y el archivo del mapa (public/assets/mapa1/mapa1.json).
//
// Uso:  node tools/generar-zonas.mjs            → crea las zonas que NO existen todavía
//       node tools/generar-zonas.mjs --forzar   → las vuelve a crear TODAS (borra los retoques hechos en Tiled)
//       node tools/generar-zonas.mjs --vista    → además guarda una imagen de cada zona en recursos/vistas/
//
// Antes hay que haber ejecutado  node tools/preparar-recursos.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Img, readPNG, writePNG } from './lib/png.mjs';
import { E, N, NE, NW, S, SE, SW, W, blobIndex } from './lib/autotile.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'assets', 'mapa1');
const TS_DIR = join(OUT, 'tilesets');
const ZONE_DIR = join(OUT, 'zonas');
const FORCE = process.argv.includes('--forzar');
const PREVIEW = process.argv.includes('--vista');

const T = 32;
const W_TILES = 15;
const H_TILES = 10;

// ---------------------------------------------------------------------------
// Tilesets (se incrustan en cada zona; Phaser no lee tilesets externos)
// ---------------------------------------------------------------------------
const TILESET_NAMES = ['pueblo_trigo', 'granja_maz', 'autotiles', 'tinta', 'colision', 'objetos'];
const tilesets = {};
let nextGid = 1;
for (const name of TILESET_NAMES) {
  const def = JSON.parse(readFileSync(join(TS_DIR, `${name}.tsj`), 'utf8'));
  const img = readPNG(join(TS_DIR, def.image));
  tilesets[name] = { def, img, firstgid: nextGid };
  nextGid += def.tilecount;
}
const AT = JSON.parse(readFileSync(join(ROOT, 'tools', 'data', 'autotiles-indice.json'), 'utf8'));
const OBJ = JSON.parse(readFileSync(join(ROOT, 'tools', 'data', 'objetos-indice.json'), 'utf8'));

const gidOf = (ts, id) => tilesets[ts].firstgid + id;
const PT = (id) => gidOf('pueblo_trigo', id);
const GM = (id) => gidOf('granja_maz', id);
const INK = (i) => gidOf('tinta', i);
const COL = gidOf('colision', 0);
const OBJGID = (name) => {
  const i = OBJ.indexOf(name);
  if (i < 0) throw new Error(`Objeto desconocido: ${name}`);
  return gidOf('objetos', i);
};
const atTile = (key, k = 0) => gidOf('autotiles', AT[key].first + k);

/** ¿La casilla `id` del tileset está vacía (toda transparente)? */
function tileEmpty(ts, id) {
  const { img, def } = tilesets[ts];
  const cols = def.columns;
  const x0 = (id % cols) * def.tilewidth;
  const y0 = Math.floor(id / cols) * def.tileheight;
  for (let y = 0; y < def.tileheight; y++) {
    for (let x = 0; x < def.tilewidth; x++) if (img.px[img.idx(x0 + x, y0 + y) + 3] > 8) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const DOOR_CELLS = {
  oeste: [[0, 4], [0, 5]],
  este: [[14, 4], [14, 5]],
  norte: [[6, 0], [7, 0], [8, 0]],
  sur: [[6, 9], [7, 9], [8, 9]],
};

// Piezas de varias casillas: [columna, fila] de inicio en el tileset, ancho, alto.
const PIECES = {
  arbol: { ts: 'pueblo_trigo', rows: [[312, 313, 314], [320, 321, 322], [328, 329, 330], [352, 353, 354], [360, 361, 362]] },
  arbolAzul: { ts: 'pueblo_trigo', rows: [[315, 316, 317], [323, 324, 325], [331, 332, 333], [355, 356, 357], [363, 364, 365]] },
  arbusto: { ts: 'pueblo_trigo', rows: [[43, 44], [51, 52], [59, 60]] },
  silo: { ts: 'pueblo_trigo', rect: [0, 52, 6, 8] },
  casa: { ts: 'pueblo_trigo', rect: [0, 64, 7, 4] },
  carroFlores: { ts: 'pueblo_trigo', rect: [0, 8, 3, 2] },
  farola: { ts: 'pueblo_trigo', rows: [[160, 161], [168, 169], [176, 177]] },
  girasol: { ts: 'pueblo_trigo', rows: [[40], [48]] },
  enredadera: { ts: 'pueblo_trigo', rows: [[41, 42], [49, 50]] },
  roca: { ts: 'pueblo_trigo', rows: [[272, 273, 274], [280, 281, 282]] },
  rocaAlta: { ts: 'pueblo_trigo', rows: [[285], [293]] },
  rocaPlana: { ts: 'pueblo_trigo', rows: [[288, 289]] },
  piedra: { ts: 'pueblo_trigo', rows: [[119]] },
  piedra2: { ts: 'pueblo_trigo', rows: [[290]] },
  piedra3: { ts: 'pueblo_trigo', rows: [[291]] },
  matojo: { ts: 'pueblo_trigo', rows: [[118]] },
  barril: { ts: 'pueblo_trigo', rows: [[408], [416]] },
  caja: { ts: 'pueblo_trigo', rows: [[256, 257], [264, 265]] },
  gavilla: { ts: 'pueblo_trigo', rows: [[0, 137], [144, 145]] },
  gavilla2: { ts: 'granja_maz', rows: [[0, 97], [104, 105]] },
  gavilla3: { ts: 'granja_maz', rows: [[0, 113], [120, 121]] },
  montones: { ts: 'granja_maz', rect: [0, 69, 3, 4] },
  saco: { ts: 'granja_maz', rows: [[557], [565]] },
  carromato: { ts: 'granja_maz', rect: [0, 61, 8, 8] },
  loma: { ts: 'pueblo_trigo', rect: [2, 32, 6, 3] },
  surcos: { ts: 'pueblo_trigo', rect: [3, 12, 3, 3] },
  tierraArada: { ts: 'pueblo_trigo', rect: [0, 12, 3, 3] },
  flores: { ts: 'pueblo_trigo', rows: [[7]] },
  floresAzules: { ts: 'pueblo_trigo', rows: [[22]] },
  florRoja: { ts: 'pueblo_trigo', rows: [[5], [13]] },
  florBlanca: { ts: 'pueblo_trigo', rows: [[6], [14]] },
  florMorada: { ts: 'pueblo_trigo', rows: [[21], [29]] },
  lona: { ts: 'granja_maz', rect: [3, 71, 3, 3] },
};

function pieceRows(p) {
  if (p.rows) return p.rows;
  const [c0, r0, w, h] = p.rect;
  const cols = tilesets[p.ts].def.columns;
  return Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, c) => (r0 + r) * cols + c0 + c));
}

// Valla (casillas de Pueblo Trigo)
const FENCE = { h: 188, v: 195, vR: 198, tl: 187, tr: 190, bl: 203, br: 206, post: 196 };

// ---------------------------------------------------------------------------
// Zona
// ---------------------------------------------------------------------------
class Zone {
  constructor(id, cfg) {
    this.id = id;
    this.cfg = cfg;
    this.r = rng(cfg.seed ?? id.charCodeAt(1) * 977 + (id[2] ? 31 : 0));
    const n = W_TILES * H_TILES;
    this.suelo = new Array(n).fill(0);
    this.deco = new Array(n).fill(0);
    this.deco2 = new Array(n).fill(0);
    this.encima = new Array(n).fill(0);
    this.col = new Array(n).fill(0);
    this.terrains = {}; // clave autotile → Set de "x,y"
    this.objects = [];
    this.free = new Set(); // casillas que se dejan libres a propósito (caminos, puertas)
  }
  in(x, y) {
    return x >= 0 && y >= 0 && x < W_TILES && y < H_TILES;
  }
  i(x, y) {
    return y * W_TILES + x;
  }
  set(layer, x, y, gid) {
    if (this.in(x, y)) this[layer][this.i(x, y)] = gid;
  }
  solid(x, y, on = true) {
    if (this.in(x, y)) this.col[this.i(x, y)] = on ? COL : 0;
  }

  /** Hierba de base con variaciones. */
  grass(opts = {}) {
    const tufts = [2, 3, 4, 10, 11, 12];
    const clover = [9, 15, 17, 25];
    for (let y = 0; y < H_TILES; y++) {
      for (let x = 0; x < W_TILES; x++) {
        const v = this.r();
        let id = 1;
        if (v < (opts.tufts ?? 0.22)) id = tufts[Math.floor(this.r() * tufts.length)];
        else if (v < (opts.tufts ?? 0.22) + (opts.clover ?? 0.04)) id = clover[Math.floor(this.r() * clover.length)];
        this.set('suelo', x, y, PT(id));
      }
    }
  }

  /** Marca casillas de un terreno (autotile). `cells` = [[x, y], ...] o rectángulos. */
  terrain(key, cells) {
    const set = (this.terrains[key] ??= new Set());
    for (const [x, y] of cells) set.add(`${x},${y}`);
  }
  rect(x0, y0, w, h) {
    const out = [];
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) out.push([x, y]);
    return out;
  }
  /** Camino de tierra: lista de rectángulos [x, y, w, h]. */
  path(...rects) {
    for (const r of rects) {
      const cells = this.rect(...r);
      this.terrain('camino', cells);
      for (const [x, y] of cells) this.free.add(`${x},${y}`);
    }
  }

  /** Pone una pieza de varias casillas. `top` filas superiores van por encima del jugador. */
  piece(name, dx, dy, opts = {}) {
    const p = PIECES[name];
    const rows = pieceRows(p);
    const top = opts.top ?? 0;
    const layer = opts.layer ?? 'deco';
    rows.forEach((row, ry) => {
      row.forEach((id, rx) => {
        if (id === 0 && p.rows) return;
        if (tileEmpty(p.ts, id)) return;
        const x = dx + rx;
        const y = dy + ry;
        if (!this.in(x, y)) return;
        const gid = gidOf(p.ts, id);
        const l = ry < top ? 'encima' : layer === 'deco' && this.deco[this.i(x, y)] ? 'deco2' : layer;
        this.set(l, x, y, gid);
        const solid = opts.solid === 'none' ? false : opts.solid === 'bottom' ? ry >= rows.length - (opts.solidRows ?? 1) : ry >= top;
        if (solid) this.solid(x, y);
      });
    });
  }

  tree(dx, dy, variant = 'arbol') {
    // 5 filas: 3 de copa por encima del jugador; la copa baja y el tronco no se pueden pisar.
    this.piece(variant, dx, dy, { top: 3 });
  }
  /** Fila de árboles en el borde de arriba (se ven solo la parte baja). */
  forestTop(x0 = -1, x1 = 15, dy = -2) {
    let k = 0;
    for (let x = x0; x <= x1; x += 3) {
      this.tree(x, dy - (k % 2 === 1 ? 1 : 0), k % 3 === 2 ? 'arbolAzul' : 'arbol');
      k++;
    }
  }
  /** Fila de árboles en el borde de abajo (se ve la copa). */
  forestBottom(x0 = -1, x1 = 15, dy = 7) {
    let k = 0;
    for (let x = x0; x <= x1; x += 3) {
      const v = k % 3 === 1 ? 'arbolAzul' : 'arbol';
      this.piece(v, x, dy + (k % 2), { top: 0 });
      k++;
    }
  }

  /** Campo de trigo (no se puede atravesar). */
  wheat(cells, tall = true) {
    const set = new Set(cells.map(([x, y]) => `${x},${y}`));
    for (const [x, y] of cells) {
      const topEdge = !set.has(`${x},${y - 1}`) && y > 0;
      this.set('deco', x, y, atTile(topEdge && tall ? 'trigo2' : 'trigo1'));
      this.solid(x, y);
    }
  }

  /** Valla rectangular. `gaps` = casillas sin valla. */
  fenceRect(x0, y0, x1, y1, gaps = []) {
    const g = new Set(gaps.map(([x, y]) => `${x},${y}`));
    const put = (x, y, id) => {
      if (g.has(`${x},${y}`)) return;
      this.set('deco', x, y, PT(id));
      this.solid(x, y);
    };
    for (let x = x0; x <= x1; x++) {
      put(x, y0, x === x0 ? FENCE.tl : x === x1 ? FENCE.tr : FENCE.h);
      put(x, y1, x === x0 ? FENCE.bl : x === x1 ? FENCE.br : FENCE.h);
    }
    for (let y = y0 + 1; y < y1; y++) {
      put(x0, y, FENCE.v);
      put(x1, y, FENCE.vR);
    }
  }
  fenceH(x0, x1, y) {
    for (let x = x0; x <= x1; x++) {
      this.set('deco', x, y, PT(FENCE.h));
      this.solid(x, y);
    }
  }

  /** Mancha de tinta pequeña (0-3) o charco grande ('grande', ocupa 2×2). */
  ink(x, y, v = 0) {
    if (v === 'grande') {
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([ox, oy], k) => this.set(this.deco[this.i(x + ox, y + oy)] ? 'deco2' : 'deco', x + ox, y + oy, INK(4 + k)));
      return;
    }
    this.set(this.deco[this.i(x, y)] ? 'deco2' : 'deco', x, y, INK(v));
  }

  /** Decoración pequeña al azar en casillas libres de hierba. */
  sprinkle(names, count, area = [0, 0, W_TILES, H_TILES]) {
    let placed = 0;
    for (let tries = 0; tries < count * 30 && placed < count; tries++) {
      const x = area[0] + Math.floor(this.r() * area[2]);
      const y = area[1] + Math.floor(this.r() * area[3]);
      const name = names[Math.floor(this.r() * names.length)];
      const h = pieceRows(PIECES[name]).length;
      let ok = true;
      for (let k = 0; k < h; k++) {
        const yy = y + k;
        if (!this.in(x, yy) || this.deco[this.i(x, yy)] || this.col[this.i(x, yy)] || this.free.has(`${x},${yy}`) || this.inTerrain(x, yy) || this.objectAt(x, yy)) ok = false;
      }
      if (!ok) continue;
      this.piece(name, x, y, { solid: 'none' });
      placed++;
    }
  }
  inTerrain(x, y) {
    return Object.values(this.terrains).some((s) => s.has(`${x},${y}`));
  }
  objectAt(x, y) {
    return this.objects.some((o) => o.tile && o.tile[0] === x && o.tile[1] === y);
  }

  // ---- objetos ----------------------------------------------------------
  /** Objeto con dibujo (cofre, borrón, rival…) en la casilla (x, y). */
  thing(name, x, y, sprite, props, opts = {}) {
    const scale = opts.scale ?? 1;
    const size = 48 * scale;
    this.objects.push({
      name,
      type: props.tipo,
      gid: OBJGID(sprite),
      x: x * T + T / 2 - size / 2,
      y: (y + 1) * T + (scale > 1 ? 0 : 0),
      width: size,
      height: size,
      tile: [x, y],
      properties: props,
    });
    this.free.add(`${x},${y}`);
  }
  /** Zona rectangular sin dibujo (hoguera, inicio…). */
  area(name, type, x, y, w, h, props = {}) {
    this.objects.push({ name, type, x: x * T, y: y * T, width: w * T, height: h * T, properties: { tipo: type, ...props } });
  }
  point(name, x, y) {
    this.objects.push({ name, type: 'punto', x: x * T + T / 2, y: y * T + T / 2, point: true, properties: { tipo: 'punto' } });
  }

  // ---- montaje final ----------------------------------------------------
  build(doors) {
    // Puertas: las casillas del borde quedan libres y se apuntan como objeto.
    for (const [side, info] of Object.entries(doors)) {
      const cells = DOOR_CELLS[side];
      for (const [x, y] of cells) {
        this.solid(x, y, false);
        this.set('deco', x, y, 0);
        this.set('deco2', x, y, 0);
      }
      const xs = cells.map((c) => c[0]);
      const ys = cells.map((c) => c[1]);
      const x0 = Math.min(...xs);
      const y0 = Math.min(...ys);
      const props = { tipo: 'puerta', lado: side, destino: info.to, cerrada: info.locked ? true : false };
      if (info.locked) props.se_abre_al = info.locked;
      if (info.aviso) props.aviso = info.aviso;
      this.objects.push({
        name: `puerta_${side}`,
        type: 'puerta',
        x: x0 * T,
        y: y0 * T,
        width: (Math.max(...xs) - x0 + 1) * T,
        height: (Math.max(...ys) - y0 + 1) * T,
        properties: props,
      });
    }
    // Autotiles: cada casilla mira a sus 8 vecinos para elegir la pieza.
    for (const [key, set] of Object.entries(this.terrains)) {
      const has = (x, y) => (!this.in(x, y) ? set.has(`${Math.min(14, Math.max(0, x))},${Math.min(9, Math.max(0, y))}`) : set.has(`${x},${y}`));
      const layer = key === 'charco' || key === 'flor1' || key === 'flor2' ? 'deco' : 'suelo';
      for (const k of set) {
        const [x, y] = k.split(',').map(Number);
        if (!this.in(x, y)) continue;
        let m = 0;
        if (has(x, y - 1)) m |= N;
        if (has(x + 1, y - 1)) m |= NE;
        if (has(x + 1, y)) m |= E;
        if (has(x + 1, y + 1)) m |= SE;
        if (has(x, y + 1)) m |= S;
        if (has(x - 1, y + 1)) m |= SW;
        if (has(x - 1, y)) m |= W;
        if (has(x - 1, y - 1)) m |= NW;
        this.set(layer, x, y, atTile(key, blobIndex(m)));
        if (key === 'agua') this.solid(x, y);
      }
    }
    // Los objetos con dibujo tampoco se pueden atravesar.
    for (const o of this.objects) if (o.tile) this.solid(o.tile[0], o.tile[1]);
    // Comprobación: desde la primera puerta (o el inicio) se llega a todas las puertas
    // y se puede uno poner al lado de cada objeto.
    const startCell = (() => {
      const p = this.objects.find((o) => o.name === 'inicio');
      if (p) return [Math.floor(p.x / T), Math.floor(p.y / T)];
      return DOOR_CELLS[Object.keys(doors)[0]][0];
    })();
    const seen = new Set([startCell.join(',')]);
    const queue = [startCell];
    while (queue.length) {
      const [x, y] = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        const k = nx + ',' + ny;
        if (!this.in(nx, ny) || seen.has(k) || this.col[this.i(nx, ny)]) continue;
        seen.add(k);
        queue.push([nx, ny]);
      }
    }
    for (const side of Object.keys(doors)) {
      if (!DOOR_CELLS[side].some(([x, y]) => seen.has(x + ',' + y))) throw new Error(this.id + ': no se puede llegar a la puerta ' + side);
    }
    for (const o of this.objects) {
      const cells = o.tile ? [o.tile] : o.type === 'hoguera' ? this.rect(Math.floor(o.x / T), Math.floor(o.y / T), o.width / T, o.height / T) : [];
      if (!cells.length) continue;
      const ok = cells.some(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(x + dx + ',' + (y + dy))));
      if (!ok) throw new Error(this.id + ': no se puede llegar al objeto ' + o.name);
    }
    // Comprobación: ninguna casilla de puerta ni de camino bloqueada.
    for (const side of Object.keys(doors)) {
      for (const [x, y] of DOOR_CELLS[side]) if (this.col[this.i(x, y)]) throw new Error(`${this.id}: puerta ${side} bloqueada en ${x},${y}`);
    }
  }

  toTiled(meta) {
    const layer = (id, name, data, extra = {}) => ({
      id,
      name,
      type: 'tilelayer',
      width: W_TILES,
      height: H_TILES,
      x: 0,
      y: 0,
      opacity: 1,
      visible: true,
      data,
      ...extra,
    });
    const props = (obj) =>
      Object.entries(obj).map(([name, value]) => ({
        name,
        type: typeof value === 'boolean' ? 'bool' : typeof value === 'number' ? (Number.isInteger(value) ? 'int' : 'float') : 'string',
        value,
      }));
    let oid = 1;
    const objects = this.objects.map((o) => {
      const out = { id: oid++, name: o.name, type: o.type, x: o.x, y: o.y, width: o.width ?? 0, height: o.height ?? 0, rotation: 0, visible: true };
      if (o.gid) out.gid = o.gid;
      if (o.point) {
        out.point = true;
        out.width = 0;
        out.height = 0;
      }
      out.properties = props(o.properties);
      return out;
    });
    return {
      type: 'map',
      version: '1.10',
      tiledversion: '1.11.0',
      orientation: 'orthogonal',
      renderorder: 'right-down',
      width: W_TILES,
      height: H_TILES,
      tilewidth: T,
      tileheight: T,
      infinite: false,
      backgroundcolor: '#4fc657',
      nextlayerid: 7,
      nextobjectid: oid,
      properties: props(meta),
      layers: [
        layer(1, 'suelo', this.suelo),
        layer(2, 'decoracion', this.deco),
        layer(3, 'decoracion2', this.deco2),
        layer(4, 'encima', this.encima),
        layer(5, 'colisiones', this.col, { opacity: 0.6 }),
        { id: 6, name: 'objetos', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects },
      ],
      tilesets: TILESET_NAMES.map((name) => {
        const { def, firstgid } = tilesets[name];
        const { type, version, tiledversion, ...rest } = def;
        return { firstgid, ...rest, image: `../tilesets/${def.image}` };
      }),
    };
  }
}

// ---------------------------------------------------------------------------
// Mapa 1: cuadrícula, puertas y contenido (los números se pueden cambiar en Tiled)
// ---------------------------------------------------------------------------
const MAP = {
  id: 'mapa1',
  nombre: 'Los trigales',
  tipo: 'Fera',
  inicial: 'Z1',
  zonas: [
    { id: 'Z1', nombre: 'Sendero de las afueras', clase: 'inicio', col: 0, fila: 1 },
    { id: 'Z2', nombre: 'Linde del trigal', clase: 'obligatoria', col: 1, fila: 1 },
    { id: 'Z3', nombre: 'Era del granero', clase: 'obligatoria', col: 2, fila: 1 },
    { id: 'Z3b', nombre: 'Huerto abandonado', clase: 'opcional', col: 2, fila: 0 },
    { id: 'Z4', nombre: 'Cruce de la granja', clase: 'obligatoria', col: 3, fila: 1 },
    { id: 'Z4b', nombre: 'Hoguera del pajar', clase: 'opcional', col: 3, fila: 2, icono: 'hoguera' },
    { id: 'Z5', nombre: 'Corral manchado', clase: 'obligatoria', col: 4, fila: 1 },
    { id: 'Z5b', nombre: 'Pastizal del alfa', clase: 'minijefe', col: 4, fila: 0, icono: 'minijefe' },
    { id: 'Z6', nombre: 'Puerta de la Orden', clase: 'obligatoria', col: 5, fila: 1 },
    { id: 'Z7', nombre: 'Corazón del trigal', clase: 'final', col: 5, fila: 0, icono: 'jefe' },
  ],
  // Puertas entre zonas. "cerrada" = puerta de salida de una zona obligatoria:
  // se ve la barrera de tinta y (en la parte B) se abre al cumplir la condición.
  puertas: [
    { a: 'Z1', b: 'Z2' },
    { a: 'Z2', b: 'Z3', cerrada: 'Z2' },
    { a: 'Z3', b: 'Z3b' },
    { a: 'Z3', b: 'Z4', cerrada: 'Z3' },
    { a: 'Z4', b: 'Z4b' },
    { a: 'Z4', b: 'Z5', cerrada: 'Z4' },
    { a: 'Z5', b: 'Z5b' },
    { a: 'Z5', b: 'Z6', cerrada: 'Z5' },
    { a: 'Z6', b: 'Z7', cerrada: 'Z6' },
  ],
};

const LOCK_RULE = { Z2: 'vencer_todos', Z3: 'abrir_cofre', Z4: 'vencer_todos', Z5: 'vencer_todos', Z6: 'vencer_todos' };

function doorsOf(zoneId) {
  const z = MAP.zonas.find((q) => q.id === zoneId);
  const doors = {};
  for (const p of MAP.puertas) {
    if (p.a !== zoneId && p.b !== zoneId) continue;
    const otherId = p.a === zoneId ? p.b : p.a;
    const o = MAP.zonas.find((q) => q.id === otherId);
    const dx = o.col - z.col;
    const dy = o.fila - z.fila;
    const side = dx === 1 ? 'este' : dx === -1 ? 'oeste' : dy === 1 ? 'sur' : 'norte';
    doors[side] = { to: otherId, locked: p.cerrada === zoneId ? LOCK_RULE[zoneId] : null };
  }
  return doors;
}

const ZONES = {
  Z1(z) {
    z.grass({ tufts: 0.25, clover: 0.08 });
    z.path([2, 4, 13, 2], [2, 3, 2, 1], [5, 6, 2, 1]);
    z.forestTop(-1, 15, -2);
    // izquierda: arbustos y árboles
    z.tree(-2, 2);
    z.tree(-2, 6);
    z.piece('arbusto', 1, 7, { solid: 'bottom', solidRows: 2 });
    // abajo: valla con flores
    z.fenceH(0, 14, 9);
    z.terrain('flor1', z.rect(8, 7, 3, 2));
    z.terrain('flor2', z.rect(11, 6, 2, 2));
    z.piece('carroFlores', 3, 7, { solid: 'bottom' });
    z.piece('girasol', 13, 7, { solid: 'bottom' });
    z.piece('girasol', 7, 7, { solid: 'bottom' });
    z.piece('farola', 9, 1, { top: 1, solid: 'bottom' });
    z.piece('florRoja', 6, 2, { solid: 'none' });
    z.piece('florBlanca', 12, 2, { solid: 'none' });
    z.piece('florMorada', 13, 2, { solid: 'none' });
    z.sprinkle(['flores', 'floresAzules', 'matojo', 'piedra'], 7, [0, 3, 15, 6]);
    z.point('inicio', 3, 4);
    z.thing('cartel', 4, 3, 'cartel', {
      tipo: 'cartel',
      texto:
        'Muévete con la cruceta (en el PC, flechas o WASD). Usa el botón de acción (Espacio o Enter) para leer carteles, abrir cofres y hablar. Sigue el camino hacia el este.',
    });
  },

  Z2(z) {
    z.grass({ tufts: 0.18 });
    z.path([0, 4, 15, 2], [6, 6, 2, 1]);
    const top = [];
    for (let x = 0; x < 15; x++) {
      const depth = [3, 3, 2, 2, 3, 3, 3, 2, 2, 2, 3, 3, 3, 2, 2][x];
      for (let y = 0; y < depth; y++) top.push([x, y]);
    }
    z.wheat(top);
    const bottom = [];
    for (let x = 0; x < 15; x++) {
      const from = [7, 7, 7, 8, 8, 7, 8, 8, 7, 7, 7, 8, 8, 7, 7][x];
      for (let y = from; y < 10; y++) bottom.push([x, y]);
    }
    z.wheat(bottom);
    z.piece('gavilla', 2, 5, { solid: 'bottom' });
    z.piece('gavilla2', 11, 6, { solid: 'bottom' });
    z.piece('piedra', 4, 6, { solid: 'none' });
    z.ink(10, 5, 1);
    z.ink(12, 3, 2);
    z.sprinkle(['matojo', 'flores'], 3, [0, 3, 15, 4]);
    z.thing('borron', 9, 4, 'borron', { tipo: 'borron', nivel: 5, tipo_criatura: 'Fera', obligatorio: true, tutorial: true });
  },

  Z3(z) {
    z.grass({ tufts: 0.18 });
    // la era: suelo de tierra apisonada
    z.path([5, 2, 7, 6], [6, 0, 3, 2], [0, 4, 1, 3], [0, 6, 5, 2], [12, 4, 3, 2]);
    z.piece('silo', 0, -2, { top: 4 });
    z.piece('gavilla', 12, 1, { solid: 'bottom' });
    z.piece('gavilla2', 3, 8, { solid: 'bottom' });
    z.piece('gavilla3', 11, 8, { solid: 'bottom' });
    z.piece('montones', 12, 6, { solid: 'bottom', solidRows: 3 });
    z.piece('saco', 9, 1, { solid: 'bottom' });
    z.piece('barril', 10, 1, { solid: 'bottom' });
    z.fenceH(5, 10, 9);
    z.forestTop(9, 15, -3);
    z.sprinkle(['matojo', 'piedra', 'flores'], 4, [0, 6, 15, 4]);
    z.thing('cofre_captura', 8, 4, 'cofre_captura', {
      tipo: 'cofre',
      cofre: 'captura',
      cartas_a_elegir: 2,
      obligatorio: true,
      tutorial: true,
    });
  },

  Z3b(z) {
    z.grass({ tufts: 0.35, clover: 0.02 });
    z.path([6, 6, 3, 4], [5, 5, 5, 1]);
    z.fenceRect(0, 0, 14, 9, [[6, 9], [7, 9], [8, 9]]);
    z.piece('surcos', 1, 1, { layer: 'suelo', solid: 'none' });
    z.piece('surcos', 4, 1, { layer: 'suelo', solid: 'none' });
    z.piece('tierraArada', 10, 1, { layer: 'suelo', solid: 'none' });
    z.piece('surcos', 10, 4, { layer: 'suelo', solid: 'none' });
    z.piece('enredadera', 2, 2, { solid: 'none' });
    z.piece('enredadera', 11, 2, { solid: 'none' });
    z.terrain('charco', z.rect(2, 6, 2, 2));
    z.piece('barril', 13, 6, { solid: 'bottom' });
    z.piece('rocaAlta', 1, 4, { solid: 'bottom' });
    z.ink(5, 3, 0);
    z.ink(9, 7, 2);
    z.sprinkle(['matojo', 'matojo', 'piedra2', 'flores'], 9, [1, 1, 13, 8]);
    z.thing('borron_1', 4, 4, 'borron', { tipo: 'borron', nivel: 7, tipo_criatura: 'Fera', obligatorio: false });
    z.thing('borron_2', 10, 7, 'borron_largo', { tipo: 'borron', nivel: 8, tipo_criatura: 'Fera', obligatorio: false });
    z.thing('cofre_objetos', 7, 2, 'cofre_objetos', {
      tipo: 'cofre',
      cofre: 'objetos',
      recompensa: 'pocion',
      cantidad: 1,
      aparece: 'tras_vencer_todos',
    });
  },

  Z4(z) {
    z.grass({ tufts: 0.2 });
    z.path([0, 4, 15, 2], [6, 6, 3, 4]);
    z.piece('casa', 0, 0, {});
    z.piece('farola', 7, 1, { top: 1, solid: 'bottom' });
    z.piece('carromato', 9, -4, {});
    z.fenceRect(0, 6, 4, 9, []);
    z.piece('gavilla', 1, 7, { solid: 'bottom' });
    const wheat = [];
    for (let x = 10; x < 15; x++) for (let y = x < 12 ? 8 : 7; y < 10; y++) wheat.push([x, y]);
    z.wheat(wheat);
    z.piece('caja', 9, 7, { solid: 'bottom' });
    z.sprinkle(['matojo', 'flores', 'floresAzules'], 4, [0, 3, 15, 7]);
    z.thing('rival', 11, 5, 'rival', { tipo: 'rival', nombre_rival: 'Rival', criaturas: 2, nivel: 8, obligatorio: true });
  },

  Z4b(z) {
    z.grass({ tufts: 0.12 });
    z.path([6, 0, 3, 3], [3, 3, 9, 5]);
    // pajar: muchas gavillas alrededor
    z.piece('gavilla', 0, 1, { solid: 'bottom' });
    z.piece('gavilla2', 2, 0, { solid: 'bottom' });
    z.piece('gavilla3', 10, 0, { solid: 'bottom' });
    z.piece('gavilla', 12, 1, { solid: 'bottom' });
    z.piece('gavilla2', 0, 4, { solid: 'bottom' });
    z.piece('gavilla3', 13, 4, { solid: 'bottom' });
    z.piece('gavilla', 1, 7, { solid: 'bottom' });
    z.piece('gavilla2', 12, 7, { solid: 'bottom' });
    z.piece('montones', 4, 7, { solid: 'bottom', solidRows: 3 });
    z.piece('saco', 10, 8, { solid: 'bottom' });
    z.piece('barril', 9, 8, { solid: 'bottom' });
    z.piece('lona', 6, 6, { layer: 'deco', solid: 'none' });
    z.fenceH(0, 14, 9);
    // la hoguera: dos casillas animadas
    z.set('deco', 7, 4, atTile('hoguera', 0));
    z.set('deco', 8, 4, atTile('hoguera', 1));
    z.solid(7, 4);
    z.solid(8, 4);
    z.area('hoguera', 'hoguera', 7, 4, 2, 1, { usos: 1, cura: true, revive: true, asegura_cartas: true });
  },

  Z5(z) {
    z.grass({ tufts: 0.2 });
    z.path([0, 4, 15, 2], [6, 0, 3, 4]);
    z.fenceRect(3, 2, 11, 7, [[3, 4], [3, 5], [11, 4], [11, 5], [6, 2], [7, 2], [8, 2]]);
    z.terrain('agua', z.rect(9, 6, 2, 1));
    z.piece('gavilla2', 0, 1, { solid: 'bottom' });
    z.piece('gavilla', 13, 1, { solid: 'bottom' });
    z.forestBottom(-1, 15, 8);
    z.ink(5, 3, 3);
    z.ink(9, 3, 0);
    z.ink(4, 6, 1);
    z.ink(6, 6, 'grande');
    z.ink(10, 4, 2);
    z.ink(1, 6, 2);
    z.ink(13, 6, 0);
    z.sprinkle(['matojo', 'piedra'], 3, [0, 0, 15, 8]);
    z.thing('borron_1', 5, 4, 'borron', { tipo: 'borron', nivel: 9, tipo_criatura: 'Fera', obligatorio: true });
    z.thing('borron_2', 9, 5, 'borron_largo', { tipo: 'borron', nivel: 10, tipo_criatura: 'Fera', obligatorio: true });
  },

  Z5b(z) {
    z.grass({ tufts: 0.3, clover: 0.1 });
    z.path([6, 7, 3, 3]);
    z.piece('loma', -1, 0, {});
    z.piece('loma', 10, -1, {});
    z.forestBottom(-2, -2, 6);
    z.forestBottom(13, 13, 6);
    z.piece('roca', 3, 6, { solid: 'bottom' });
    z.piece('rocaAlta', 11, 5, { solid: 'bottom' });
    z.piece('rocaPlana', 9, 8, { solid: 'none' });
    z.ink(6, 4, 'grande');
    z.ink(9, 3, 1);
    z.ink(4, 4, 3);
    z.ink(10, 6, 2);
    z.ink(5, 2, 0);
    z.sprinkle(['flores', 'floresAzules', 'matojo'], 6, [0, 2, 15, 7]);
    z.thing('alfa', 7, 3, 'alfa', {
      tipo: 'alfa',
      nivel: 14,
      tipo_criatura: 'Fera',
      rango_extra: 1,
      escala: 1.5,
      solo_si_interactuas: true,
    }, { scale: 1.5 });
    z.thing('cofre_raro', 7, 1, 'cofre_raro', {
      tipo: 'cofre',
      cofre: 'captura',
      rareza_minima: 'rara',
      aparece: 'tras_vencer_alfa',
    });
  },

  Z6(z) {
    z.grass({ tufts: 0.15 });
    z.path([0, 4, 9, 2], [6, 0, 3, 4]);
    z.piece('carromato', 9, 2, {});
    const wheatTop = [];
    for (let x = 0; x < 6; x++) for (let y = 0; y < (x < 3 ? 3 : 2); y++) wheatTop.push([x, y]);
    z.wheat(wheatTop);
    const wheatBottom = [];
    for (let x = 0; x < 15; x++) for (let y = x < 9 ? 7 : 8; y < 10; y++) wheatBottom.push([x, y]);
    z.wheat(wheatBottom);
    z.piece('montones', 10, 0, { solid: 'bottom', solidRows: 3 });
    z.piece('farola', 9, 0, { top: 1, solid: 'bottom' });
    z.ink(1, 5, 'grande');
    z.ink(4, 3, 0);
    z.ink(5, 6, 3);
    z.ink(8, 3, 1);
    z.ink(10, 7, 'grande');
    z.ink(12, 5, 2);
    z.ink(3, 7, 0);
    z.ink(7, 8, 2);
    z.ink(2, 1, 1);
    z.ink(13, 8, 3);
    z.thing('soldado_orden', 7, 2, 'soldado_orden', {
      tipo: 'orden',
      nombre_rival: 'Soldado de la Orden del Borrón',
      criaturas: 2,
      niveles: '11,12',
      obligatorio: true,
    });
  },

  Z7(z) {
    z.grass({ tufts: 0.1 });
    z.path([6, 6, 3, 4], [4, 2, 7, 5]);
    const wheat = [];
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 15; x++) {
        const inside = x >= 3 && x <= 11 && y >= 1 && y <= 7;
        const corridor = x >= 5 && x <= 9 && y >= 7;
        const round = (x === 3 || x === 11) && (y === 1 || y === 7);
        if ((!inside && !corridor) || round) wheat.push([x, y]);
      }
    }
    z.wheat(wheat);
    z.terrain('charco', z.rect(9, 5, 2, 1));
    z.ink(4, 3, 'grande');
    z.ink(9, 2, 'grande');
    z.ink(6, 6, 3);
    z.ink(8, 6, 1);
    z.ink(10, 4, 0);
    z.ink(3, 5, 2);
    z.ink(11, 3, 1);
    z.ink(5, 1, 0);
    z.ink(1, 8, 3);
    z.ink(13, 2, 2);
    z.thing('creddie', 7, 3, 'creddie_corrupto', {
      tipo: 'jefe',
      criatura: 'creddie',
      etapa: 1,
      niveles: '13,14',
      obligatorio: true,
      recompensa: 'carta_creddie',
    });
  },
};

// ---------------------------------------------------------------------------
// Vista previa (imagen) de una zona, para revisar sin abrir el juego
// ---------------------------------------------------------------------------
function tileImage(gid) {
  for (const name of [...TILESET_NAMES].reverse()) {
    const ts = tilesets[name];
    if (gid >= ts.firstgid) return { ts, id: gid - ts.firstgid };
  }
  return null;
}
function renderPreview(zone, tiled) {
  const img = new Img(W_TILES * T, H_TILES * T);
  const drawLayer = (data) =>
    data.forEach((gid, i) => {
      if (!gid) return;
      const { ts, id } = tileImage(gid);
      const c = ts.def.columns;
      img.blit(ts.img, (id % c) * T, Math.floor(id / c) * T, T, T, (i % W_TILES) * T, Math.floor(i / W_TILES) * T, true);
    });
  drawLayer(zone.suelo);
  drawLayer(zone.deco);
  drawLayer(zone.deco2);
  for (const o of tiled.layers[5].objects) {
    if (!o.gid) continue;
    const { ts, id } = tileImage(o.gid);
    const c = ts.def.columns;
    const s = o.width / 48;
    for (let y = 0; y < o.height; y++) {
      for (let x = 0; x < o.width; x++) {
        const sx = (id % c) * 48 + Math.floor(x / s);
        const sy = Math.floor(id / c) * 48 + Math.floor(y / s);
        img.set(Math.round(o.x) + x, Math.round(o.y - o.height) + y, ts.img.get(sx, sy));
      }
    }
  }
  drawLayer(zone.encima);
  return img;
}

// ---------------------------------------------------------------------------
mkdirSync(ZONE_DIR, { recursive: true });
const zonesOut = [];
for (const zinfo of MAP.zonas) {
  const file = `zonas/${zinfo.id.toLowerCase()}.tmj`;
  zonesOut.push({ ...zinfo, archivo: file });
  const path = join(OUT, file);
  if (existsSync(path) && !FORCE && !PREVIEW) {
    console.log(`${zinfo.id}: ya existe, no se toca (usa --forzar para rehacerla)`);
    continue;
  }
  const z = new Zone(zinfo.id, {});
  ZONES[zinfo.id](z);
  const doors = doorsOf(zinfo.id);
  // Aviso del minijefe en la puerta que lleva a su zona
  for (const d of Object.values(doors)) {
    if (d.to === 'Z5b') d.aviso = 'Minijefe: Fera alfa (nv 14). Recompensa: cofre de captura con rareza mínima rara.';
  }
  z.build(doors);
  const tiled = z.toTiled({ zona: zinfo.id, nombre: zinfo.nombre, clase: zinfo.clase });
  if (!existsSync(path) || FORCE) {
    writeFileSync(path, JSON.stringify(tiled));
    console.log(`${zinfo.id}: ${zinfo.nombre} → ${file}`);
  }
  if (PREVIEW) {
    const prev = renderPreview(z, tiled);
    writePNG(join(ROOT, 'recursos', 'vistas', `${zinfo.id.toLowerCase()}.png`), prev);
  }
}

writeFileSync(
  join(OUT, 'mapa1.json'),
  JSON.stringify(
    {
      id: MAP.id,
      nombre: MAP.nombre,
      tipo: MAP.tipo,
      inicial: MAP.inicial,
      tamZona: { ancho: W_TILES, alto: H_TILES, casilla: T },
      zonas: zonesOut,
      puertas: MAP.puertas,
    },
    null,
    2,
  ),
);
console.log('mapa1.json listo');
