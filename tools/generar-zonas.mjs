// Genera las 16 zonas del mapa 1 ("Los trigales") en formato Tiled (.tmj)
// y el archivo del mapa (public/assets/mapa1/mapa1.json).
//
// Uso:  node tools/generar-zonas.mjs            → crea las zonas que NO existen todavía
//       node tools/generar-zonas.mjs --forzar   → las vuelve a crear TODAS (borra los retoques hechos en Tiled)
//       node tools/generar-zonas.mjs --vista    → además guarda una imagen de cada zona en recursos/vistas/
//                                                 (zN.png tal cual y zN_rejilla.png al doble con cuadrícula)
//
// Antes hay que haber ejecutado  node tools/preparar-recursos.mjs
//
// Reglas (ver CLAUDE.md, sección de mapas):
//  - Las piezas salen solo del catálogo comprobado (tools/data/piezas.mjs).
//  - Cada cosa que se pone aparta sus casillas. Si algo cae encima de otra cosa o de una
//    puerta, el generador PARA con un error que dice zona, pieza y casilla.
//  - Trigo = Trigo1 en la casilla + Trigo2 (espigas) en la casilla de encima. En el borde de abajo
//    de un campo, Trigo1 se cambia por "trigo borde" (sin la franja de tierra; ver preparar-extras.mjs).
//  - Ningún objeto se puede pisar: su base es sólida y lo de encima se pinta por encima del jugador.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Img, writePNG } from './lib/png.mjs';
import { E, N, NE, NW, S, SE, SW, W, blobIndex } from './lib/autotile.mjs';
import { checkPiece, grassPalette, loadTileset, pieceRows as rowsOf, tileEmpty as emptyIn } from './lib/piezas.mjs';
import { PIECES } from './data/piezas.mjs';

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
const ORIGINAL = ['pueblo_trigo', 'granja_maz', 'autotiles', 'tinta', 'colision', 'objetos', 'extras'];
const TILESET_NAMES = [...ORIGINAL, 'sendero'];
const tilesets = {};
let nextGid = 1;
for (const name of TILESET_NAMES) {
  const ts = loadTileset(TS_DIR, name);
  tilesets[name] = { ...ts, firstgid: nextGid };
  nextGid += ts.def.tilecount;
}
const AT = JSON.parse(readFileSync(join(ROOT, 'tools', 'data', 'autotiles-indice.json'), 'utf8'));
const OBJ = JSON.parse(readFileSync(join(ROOT, 'tools', 'data', 'objetos-indice.json'), 'utf8'));

// Solo se usan piezas que pasan la comprobación del catálogo.
{
  const grass = grassPalette(tilesets.pueblo_trigo);
  const bad = Object.entries(PIECES).filter(([, p]) => checkPiece(p, tilesets[p.ts], grass).length);
  if (bad.length) {
    throw new Error(`Piezas cortadas en el catálogo: ${bad.map(([n]) => n).join(', ')}. Ejecuta node tools/catalogo-piezas.mjs`);
  }
}

const gidOf = (ts, id) => tilesets[ts].firstgid + id;
const PT = (id) => gidOf('pueblo_trigo', id);
const INK = (i) => gidOf('tinta', i);
const COL = gidOf('colision', 0);
const OBJGID = (name) => {
  const i = OBJ.indexOf(name);
  if (i < 0) throw new Error(`Objeto desconocido: ${name}`);
  return gidOf('objetos', i);
};
const atTile = (key, k = 0) => gidOf('autotiles', AT[key].first + k);
const pieceRows = (p) => rowsOf(p, tilesets[p.ts].def.columns);
const tileEmpty = (ts, id) => emptyIn(tilesets[ts], id);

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

// Valla (casillas de Pueblo Trigo)
const FENCE = { h: 188, v: 195, vR: 198, tl: 187, tr: 190, bl: 203, br: 206, post: 196 };

// Terrenos (autotiles) que se dibujan en la capa de decoración y por tanto apartan casillas.
const DECO_TERRAINS = ['charco', 'flor1', 'flor2', 'agua'];

// ---------------------------------------------------------------------------
// Zona
// ---------------------------------------------------------------------------
class Zone {
  constructor(id, cfg, doors) {
    this.id = id;
    this.cfg = cfg;
    this.doors = doors;
    this.r = rng(cfg.seed ?? id.charCodeAt(1) * 977 + (id[2] ? 31 : 0));
    const n = W_TILES * H_TILES;
    this.suelo = new Array(n).fill(0);
    this.deco = new Array(n).fill(0);
    this.deco2 = new Array(n).fill(0);
    this.encima = new Array(n).fill(0);
    this.col = new Array(n).fill(0);
    this.terrains = {}; // clave autotile → Set de "x,y"
    this.objects = [];
    this.free = new Set(); // casillas que se dejan libres a propósito (caminos)
    this.occ = new Map(); // mapa de ocupación: "x,y" → quién ocupa la casilla
    this.wheatCells = new Set();
    this.pieceCells = []; // casillas de piezas, para comprobar que ningún objeto se puede pisar
    // Las casillas de puerta quedan apartadas desde el principio: nada puede caer encima.
    for (const side of Object.keys(doors)) for (const [x, y] of DOOR_CELLS[side]) this.occ.set(`${x},${y}`, `puerta ${side}`);
  }
  in(x, y) {
    return x >= 0 && y >= 0 && x < W_TILES && y < H_TILES;
  }
  i(x, y) {
    return y * W_TILES + x;
  }
  /** Aparta una casilla para `who`. Si ya era de otro, para con un error. */
  reserve(x, y, who) {
    if (!this.in(x, y)) return;
    const k = `${x},${y}`;
    const prev = this.occ.get(k);
    if (prev !== undefined && prev !== who) throw new Error(`${this.id}: «${who}» cae encima de «${prev}» en la casilla (${x}, ${y})`);
    this.occ.set(k, who);
  }
  isFree(x, y) {
    return this.in(x, y) && !this.occ.has(`${x},${y}`);
  }
  /** Pone una casilla de dibujo. Fuera del suelo, nunca sobrescribe en silencio. */
  set(layer, x, y, gid) {
    if (!this.in(x, y)) return;
    const i = this.i(x, y);
    if (layer !== 'suelo' && this[layer][i] && this[layer][i] !== gid) {
      throw new Error(`${this.id}: la capa ${layer} ya tiene algo en la casilla (${x}, ${y})`);
    }
    this[layer][i] = gid;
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

  /** Marca casillas de un terreno (autotile). `cells` = [[x, y], ...]. */
  terrain(key, cells) {
    const set = (this.terrains[key] ??= new Set());
    const who = `${key} (${cells[0]?.join(',')})`;
    for (const [x, y] of cells) {
      if (DECO_TERRAINS.includes(key)) this.reserve(x, y, who);
      set.add(`${x},${y}`);
    }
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

  /**
   * Pone una pieza del catálogo. Las filas de su base (ver piezas.mjs) son sólidas; las de
   * encima de la base van en la capa "encima" (el jugador pasa por detrás, nunca por encima).
   * Las piezas planas (plano: true) se pueden pisar y van en `opts.layer` (decoración o suelo).
   * `borde: true` deja que la pieza se salga del mapa (árboles del borde); si no, debe caber entera.
   * `macizo: true` hace sólida la pieza entera (árboles del borde de abajo, que no se pueden rodear).
   */
  piece(name, dx, dy, opts = {}) {
    const p = PIECES[name];
    if (!p) throw new Error(`${this.id}: la pieza «${name}» no está en el catálogo`);
    const rows = pieceRows(p);
    const base = p.base ?? 1;
    const who = opts.who ?? `${name} (${dx},${dy})`;
    const cells = [];
    rows.forEach((row, ry) => {
      row.forEach((id, rx) => {
        if (!id || tileEmpty(p.ts, id)) return;
        const x = dx + rx;
        const y = dy + ry;
        if (!this.in(x, y)) {
          if (!opts.borde) throw new Error(`${this.id}: «${who}» se sale del mapa en (${x}, ${y})`);
          return;
        }
        cells.push({ x, y, ry, gid: gidOf(p.ts, id) });
      });
    });
    for (const c of cells) this.reserve(c.x, c.y, who);
    for (const { x, y, ry, gid } of cells) {
      let layer;
      if (p.plano) layer = opts.layer ?? 'deco';
      else if (opts.macizo || ry >= rows.length - base) {
        layer = 'deco';
        this.solid(x, y);
      } else layer = 'encima';
      if (layer === 'suelo' && this.inTerrain(x,y)) throw Error(`${this.id}: ${who} sobre camino en ${x},${y}`);
      this.set(layer, x, y, gid);
      this.pieceCells.push({ x, y, layer, plano: !!p.plano, who });
    }
  }

  tree(dx, dy, variant = 'arbol', opts = {}) {
    // 5 filas: 3 de copa por encima del jugador; la copa baja y el tronco no se pueden pisar.
    this.piece(variant, dx, dy, opts);
  }
  /** Abeto pequeño: las dos filas de arriba por encima del jugador, las dos de abajo sólidas. */
  bush(dx, dy) {
    this.piece('arbusto', dx, dy);
  }
  /** Fila de árboles en el borde de arriba (se ve solo la parte baja). */
  forestTop(x0 = -1, x1 = 15, dy = -2) {
    let k = 0;
    for (let x = x0; x <= x1; x += 3) {
      this.tree(x, dy - (k % 2 === 1 ? 1 : 0), k % 3 === 2 ? 'arbolAzul' : 'arbol', { borde: true });
      k++;
    }
  }
  /** Fila de árboles en el borde de abajo (se ve la copa). */
  forestBottom(x0 = -1, x1 = 15, dy = 7) {
    let k = 0;
    for (let x = x0; x <= x1; x += 3) {
      const v = k % 3 === 1 ? 'arbolAzul' : 'arbol';
      this.piece(v, x, dy + (k % 2), { borde: true, macizo: true });
      k++;
    }
  }

  /**
   * Campo de trigo (no se puede atravesar). En cada casilla: Trigo1 (cuerpo de la planta)
   * y Trigo2 (espigas) en la casilla de encima: en "encima" si esa casilla no es trigo
   * (el jugador pasa por detrás de las espigas) y en "decoracion2" si lo es.
   */
  wheat(cells, arte) {
    const who = `trigo (${cells[0].join(',')})`;
    for (const [x, y] of cells) this.wheatCells.add(`${x},${y}`);
    for (const [x, y] of cells) {
      // Si otro campo de trigo ya había puesto aquí sus espigas, pasan a "decoracion2" de esta casilla.
      const k = `${x},${y}`;
      if (String(this.occ.get(k)).startsWith('espigas de trigo')) {
        this.encima[this.i(x, y)] = 0;
        this.occ.delete(k);
        this.set('deco2', x, y, atTile('trigo2'));
      }
      this.reserve(x, y, who);
      this.set('deco', x, y, arte ? arte.cuerpo(x) : atTile('trigo1'));
      this.solid(x, y);
    }
    for (const [x, y] of cells) {
      if (y === 0) continue;
      if (this.wheatCells.has(`${x},${y - 1}`)) this.set('deco2', x, y - 1, atTile('trigo2'));
      else {
        this.reserve(x, y - 1, `espigas de ${who}`);
        this.set('encima', x, y - 1, arte ? arte.espigas(x) : atTile('trigo2'));
      }
    }
  }

  /** Valla rectangular. `gaps` = casillas sin valla. */
  fenceRect(x0, y0, x1, y1, gaps = []) {
    const g = new Set(gaps.map(([x, y]) => `${x},${y}`));
    const who = `valla (${x0},${y0})`;
    const put = (x, y, id) => {
      if (g.has(`${x},${y}`)) return;
      this.reserve(x, y, who);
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
    const who = `valla (${x0},${y})`;
    for (let x = x0; x <= x1; x++) {
      this.reserve(x, y, who);
      this.set('deco', x, y, PT(FENCE.h));
      this.solid(x, y);
    }
  }

  /** Mancha de tinta pequeña (0-3) o charco grande ('grande', ocupa 2×2). Va sobre el suelo libre. */
  ink(x, y, v = 0) {
    const who = `tinta (${x},${y})`;
    if (v === 'grande') {
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([ox, oy], k) => {
        this.reserve(x + ox, y + oy, who);
        this.set('deco', x + ox, y + oy, INK(4 + k));
      });
      return;
    }
    this.reserve(x, y, who);
    this.set('deco', x, y, INK(v));
  }

  /** Decoración pequeña al azar, solo en casillas sin ninguna reserva y fuera del camino. */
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
        if (!this.isFree(x, yy) || this.col[this.i(x, yy)] || this.free.has(`${x},${yy}`) || this.inTerrain(x, yy)) ok = false;
      }
      if (!ok) continue;
      this.piece(name, x, y);
      placed++;
    }
  }
  inTerrain(x, y) {
    return Object.values(this.terrains).some((s) => s.has(`${x},${y}`));
  }

  // ---- objetos ----------------------------------------------------------
  /** Objeto con dibujo (cofre, borrón, rival…) en la casilla (x, y). */
  thing(name, x, y, sprite, props, opts = {}) {
    const scale = opts.scale ?? 1;
    const size = 48 * scale;
    this.reserve(x, y, name);
    this.objects.push({
      name,
      type: props.tipo,
      gid: OBJGID(sprite),
      x: x * T + T / 2 - size / 2,
      y: (y + 1) * T,
      width: size,
      height: size,
      tile: [x, y],
      properties: props,
    });
    this.free.add(`${x},${y}`);
  }
  /** Zona rectangular sin dibujo (hoguera…). */
  area(name, type, x, y, w, h, props = {}) {
    for (const [cx, cy] of this.rect(x, y, w, h)) this.reserve(cx, cy, name);
    this.objects.push({ name, type, x: x * T, y: y * T, width: w * T, height: h * T, properties: { tipo: type, ...props } });
  }
  point(name, x, y) {
    this.reserve(x, y, name);
    this.objects.push({ name, type: 'punto', x: x * T + T / 2, y: y * T + T / 2, point: true, properties: { tipo: 'punto' } });
  }

  // ---- montaje final ----------------------------------------------------
  build() {
    const doors = this.doors;
    // Puertas: se apuntan como objeto. Sus casillas ya estaban apartadas, así que no hay nada encima.
    for (const [side, info] of Object.entries(doors)) {
      const cells = DOOR_CELLS[side];
      for (const [x, y] of cells) {
        const i = this.i(x, y);
        if (this.col[i] || this.deco[i] || this.deco2[i] || this.encima[i]) throw new Error(`${this.id}: hay algo encima de la puerta ${side} en (${x}, ${y})`);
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
    // Trigo: en el borde de abajo de un campo (con hierba debajo) va el "trigo borde", sin franja de tierra.
    for (const k of this.wheatCells) {
      const [x, y] = k.split(',').map(Number);
      if (!this.in(x, y) || y + 1 >= H_TILES || this.wheatCells.has(`${x},${y + 1}`)) continue;
      this.deco[this.i(x, y)] = gidOf('extras', 0);
    }
    // Comprobación: ningún objeto se puede pisar. Lo que no es sólido tiene que ir por encima del jugador.
    for (const c of this.pieceCells) {
      if (c.plano) continue;
      const solid = !!this.col[this.i(c.x, c.y)];
      if (c.layer !== 'encima' && !solid) throw new Error(`${this.id}: «${c.who}» se puede pisar en (${c.x}, ${c.y})`);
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
      const cells = o.tile ? [o.tile] : ['hoguera','cartel'].includes(o.type) ? this.rect(Math.floor(o.x / T), Math.floor(o.y / T), o.width / T, o.height / T) : [];
      if (!cells.length) continue;
      const ok = cells.some(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(x + dx + ',' + (y + dy))));
      if (!ok) throw new Error(this.id + ': no se puede llegar al objeto ' + o.name);
    }
    // Un trayecto con cero o un giro cabe en una de las dos L entre los extremos.
    const clear = ([x,y],[a,b]) => {
      while (true) {
        if (this.col[this.i(x,y)]) return false;
        if (x === a && y === b) return true;
        x += Math.sign(a-x);
        y += Math.sign(b-y);
      }
    };
    const sides = Object.keys(doors);
    for (const [i,side] of sides.entries()) for (const other of sides.slice(i+1)) {
      for (const p of DOOR_CELLS[side]) for (const q of DOOR_CELLS[other]) {
        for (const bend of [[p[0],q[1]],[q[0],p[1]]]) {
          if (clear(p,bend) && clear(bend,q)) throw Error(this.id + ': atajo entre ' + p + ' y ' + q);
        }
      }
    }
    // Comprobación: ninguna casilla de puerta bloqueada.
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
      tilesets: (this.id === 'Z1' ? ['sendero'] : ORIGINAL).map((name) => {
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
    { id: 'Z3a', nombre: 'Pozo', clase: 'opcional', col: 2, fila: 0 },
    { id: 'Z3b', nombre: 'Huerto abandonado', clase: 'opcional', col: 2, fila: 2 },
    { id: 'Z4', nombre: 'Cruce de la granja', clase: 'obligatoria', col: 3, fila: 1 },
    { id: 'Z4b', nombre: 'Granero', clase: 'opcional', col: 3, fila: 2, icono: 'hoguera' },
    { id: 'Z5', nombre: 'Corral manchado', clase: 'cruce', col: 4, fila: 1 },
    { id: 'Z5b', nombre: 'Pastizal del alfa', clase: 'minijefe', col: 4, fila: 0, icono: 'minijefe' },
    { id: 'Z5c', nombre: 'Espantapájaros', clase: 'paso', col: 5, fila: 1 },
    { id: 'Z5d', nombre: 'Trigal cerrado', clase: 'opcional', col: 5, fila: 0 },
    { id: 'Z5e', nombre: 'Charca', clase: 'opcional', col: 4, fila: 2 },
    { id: 'Z5f', nombre: 'Acequia', clase: 'paso', col: 5, fila: 2 },
    { id: 'Z6b', nombre: 'Pajar', clase: 'opcional', col: 6, fila: 2, icono: 'hoguera' },
    { id: 'Z6', nombre: 'Puerta de la Orden', clase: 'obligatoria', col: 6, fila: 1 },
    { id: 'Z7', nombre: 'Corazón del trigal', clase: 'final', col: 6, fila: 0, icono: 'jefe' },
  ],
  // En la parte C cada cierre dependerá de la condición de su zona.
  puertas: [
    { a: 'Z1', b: 'Z2' },
    { a: 'Z2', b: 'Z3', cerrada: 'Z2' },
    { a: 'Z3', b: 'Z3a', cerrada: 'Z3' },
    { a: 'Z3', b: 'Z4', cerrada: 'Z3' },
    { a: 'Z3', b: 'Z3b', cerrada: 'Z3' },
    { a: 'Z3b', b: 'Z4b' },
    { a: 'Z4b', b: 'Z4' },
    { a: 'Z4', b: 'Z5', cerrada: 'Z4' },
    { a: 'Z5', b: 'Z5b', aviso: 'Fera alfa · nivel 14. Combate opcional. Si ganas, eliges una de dos cartas.' },
    { a: 'Z5', b: 'Z5c' },
    { a: 'Z5', b: 'Z5e' },
    { a: 'Z5c', b: 'Z5d' },
    { a: 'Z5c', b: 'Z6' },
    { a: 'Z5e', b: 'Z5f' },
    { a: 'Z5f', b: 'Z5c' },
    { a: 'Z5f', b: 'Z6b' },
    { a: 'Z6b', b: 'Z6' },
    { a: 'Z6', b: 'Z7', cerrada: 'Z6' },
  ],
};

const LOCK_RULE = { Z2: 'vencer_todos', Z3: 'abrir_sobre', Z4: 'vencer_todos', Z6: 'vencer_todos' };

// Recorrer en ambos sentidos, dejando una sola condición sin cumplir cada vez.
for (const lock of [null, ...Object.keys(LOCK_RULE)]) {
  const reached = new Set([MAP.inicial]);
  for (const id of reached) {
    for (const door of Object.values(doorsOf(id))) {
      if (id !== lock || !door.locked) reached.add(door.to);
    }
  }
  if (!lock && reached.size !== MAP.zonas.length) throw Error('Hay zonas aisladas');
  if (lock && (!reached.has(lock) || reached.has('Z7'))) throw Error('Revisar el bloqueo de ' + lock);
  console.log('Cierre', lock ?? 'ninguno', '· zonas accesibles:', reached.size);
}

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
    if (Math.abs(dx) + Math.abs(dy) !== 1 || doors[side]) throw Error('Puerta incorrecta en ' + zoneId);
    doors[side] = { to: otherId, aviso: p.a === zoneId ? p.aviso : undefined, locked: p.cerrada === zoneId ? LOCK_RULE[zoneId] : null };
  }
  return doors;
}

function enemy(z,x,y,nivel,extra={}) {
  const num = 1 + z.objects.filter(o => o.type === 'borron').length;
  z.thing('borron_' + num,x,y,num === 1 ? 'borron' : 'borron_largo',
    { tipo:'borron', nivel, obligatorio:false, ...extra });
}

function fire(z,x,y) {
  z.area('hoguera','hoguera',x,y,2,1,{ usos:1, cura:true, revive:true, asegura_cartas:true });
  for (let i=0;i<2;i++) {
    z.set('deco',x+i,y,atTile('hoguera',i));
    z.solid(x+i,y);
  }
}

const ZONES = {
  Z1(z) {
    const art = (x,y) => gidOf('sendero',16*y+x+1);
    for (let y=0;y<10;y++) for (let x=0;x<15;x++) z.set('suelo',x,y,art(x,y));
    z.piece('lindero',0,0);
    z.reserve(0,9,'borde del bosque');
    z.solid(0,9);
    z.piece('indicador',4,2);
    z.piece('carroJardin',2,6);
    z.piece('farolEspiga',5,5);
    z.piece('malvas',7,7);
    z.piece('girasoles',10,6);
    z.piece('malvas',13,6);
    for (const x of [1,3,5,7]) z.piece('vallaHiedra',x,9);
    z.wheat(z.rect(9,9,6,1), { cuerpo:x=>art(x,20), espigas:x=>art(x,22) });
    z.point('inicio', 3, 4);
    // El punto de lectura pertenece a la base ya reservada por el indicador.
    z.objects.push({name:'cartel', type:'cartel', x:4*T, y:3*T, width:T, height:T, properties:{
      tipo: 'cartel',
      texto:
        'Muévete con la cruceta (en el PC, flechas o WASD). Usa el botón de acción (Espacio o Enter) para leer carteles, abrir cofres y hablar. Sigue el camino hacia el este.',
    }});
  },

  Z2(z) {
    z.grass();
    z.path([0,4,4,2], [3,2,2,4], [5,2,5,1], [9,3,2,3], [11,4,4,2]);
    z.wheat([...z.rect(0,0,15,2), ...z.rect(0,7,15,3), ...z.rect(5,4,4,2)]);
    z.piece('gavilla', 1, 2);
    z.piece('gavilla2', 12, 2);
    z.ink(11,5,1);
    enemy(z, 10, 4, 5, { obligatorio: true, tutorial: true });
  },

  Z3(z) {
    z.grass();
    z.path([0,4,4,2], [3,1,2,8], [5,1,6,2], [5,7,7,2], [10,3,2,4],
      [12,4,3,2], [6,0,3,1], [6,9,3,1]);
    z.fenceRect(5,3,9,6, [[9,4],[9,5]]);
    z.piece('gavilla',6,4);
    z.piece('saco',8,4);
    z.piece('montones',0,0);
    z.fenceH(3,4,0);
    z.piece('barril',12,1);
    z.fenceH(10,14,0);
    z.fenceH(10,14,9);
    z.piece('gavilla3',13,1);
    z.piece('carroFlores',0,7);
    z.piece('caja',12,7);
    z.thing('sobre',10,5,'cofre_captura',{ tipo:'sobre', cartas:1, obligatorio:true, tutorial:true });
  },

  Z3a(z) {
    z.grass({ tufts:0.31 });
    z.path([6,7,3,3],[3,6,6,1],[3,2,2,4],[5,2,7,1]);
    z.tree(0,0);
    z.tree(12,0,'arbolAzul');
    z.terrain('agua',z.rect(6,4,3,2));
    z.piece('roca',6,2);
    z.piece('rocaPlana',6,6);
    z.piece('rocaAlta',9,4);
    z.piece('barril',5,4);
    z.piece('enredadera',1,7);
    z.terrain('flor2',z.rect(11,7,3,2));
    enemy(z,4,4,6);
    z.thing('cofre_objetos',11,2,'cofre_objetos',{ tipo:'cofre', cofre:'objetos', recompensa:'pocion', cantidad:1, aparece:'tras_vencer_todos' });
  },

  Z3b(z) {
    z.grass({ tufts:0.35 });
    z.path([7,0,2,2],[7,2,3,1],[9,3,1,4],[9,7,5,1],[13,4,1,3],[14,4,1,2]);
    z.fenceRect(0,0,14,9,[[6,0],[7,0],[8,0],[14,4],[14,5]]);
    for (const x of [1,4,10]) z.piece('surcos',x,1,{layer:'suelo'});
    z.piece('tierraArada',10,4,{layer:'suelo'});
    z.piece('enredadera',7,4);
    z.piece('barril',6,4,{macizo:true});
    z.piece('rocaAlta',1,4);
    z.terrain('charco',z.rect(2,6,2,2));
    z.ink(5,4,0);
    z.ink(9,8,2);
    enemy(z,4,5,7);
    enemy(z,10,7,8);
    z.sprinkle(['matojo','flores'],9,[1,1,13,8]);
  },

  Z4(z) {
    z.grass();
    z.path([0,4,5,2],[4,2,2,6],[6,2,5,1],[10,3,2,5],[12,4,3,2],[6,7,4,2],[6,9,3,1]);
    z.forestTop(-1,2,-2);
    z.forestTop(12,15,-2);
    z.piece('farola',6,3,{macizo:true});
    z.piece('barril',8,4,{macizo:true});
    z.fenceH(0,3,6);
    z.piece('gavilla',1,7);
    z.wheat(z.rect(12,7,3,3));
    z.thing('rival',11,5,'rival',{ tipo:'rival', nombre_rival:'Rival', criaturas:2, nivel:8, obligatorio:true });
  },

  Z4b(z) {
    z.grass();
    z.path([0,4,4,2],[3,2,2,2],[5,1,5,2],[6,0,3,1],[3,6,7,2]);
    z.piece('silo',9,2);
    z.piece('montones',0,0);
    z.fenceH(3,4,0);
    z.piece('gavilla2',5,4,{macizo:true});
    z.piece('gavilla',1,7);
    fire(z,7,5);
    z.fenceH(3,8,9);
  },

  Z5(z) {
    z.grass();
    z.path([0,4,4,2],[3,2,2,6],[5,2,7,1],[5,7,7,1],[10,3,2,4],[12,4,3,2],[6,0,3,2],[6,8,3,2]);
    z.fenceRect(5,3,9,6);
    z.terrain('charco',z.rect(6,4,3,2));
    z.fenceH(0,4,0);
    z.fenceH(10,14,0);
    z.fenceH(10,11,9);
    z.piece('gavilla',0,1);
    z.piece('gavilla2',13,1);
    z.forestBottom(-1,2,7);
    z.ink(11,4,0);
    z.ink(4,6,1);
    z.ink(12,8,'grande');
    enemy(z,13,7,9);
  },

  Z5b(z) {
    z.grass({ tufts: 0.3, clover: 0.1 });
    z.path([6, 7, 3, 3]);
    // árboles en las esquinas de arriba (la «loma» se quitó: en el tileset no hay una entera)
    z.tree(0, 0);
    z.tree(12, 0, 'arbolAzul');
    z.forestBottom(-2, -2, 6);
    z.forestBottom(13, 13, 6);
    z.piece('roca', 3, 6);
    z.piece('rocaAlta', 11, 5);
    z.piece('rocaPlana', 9, 8);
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
    z.thing('sobre_eleccion',7,1,'cofre_raro',{ tipo:'sobre', cartas:1, opciones:2, aparece:'tras_vencer_alfa' });
  },

  Z5c(z) {
    z.grass();
    z.path([0,4,4,2],[3,2,2,6],[5,2,6,1],[5,7,6,1],[10,3,2,4],[12,4,3,2],[6,0,3,2],[6,8,3,2]);
    z.wheat([...z.rect(5,4,5,2),...z.rect(7,6,3,1),...z.rect(0,0,5,2),...z.rect(10,0,5,2),
      ...z.rect(0,8,5,2),...z.rect(10,8,5,2)]);
    z.piece('gavilla3',1,2);
    z.fenceH(0,2,6);
    z.fenceH(10,12,3);
    z.ink(5,6,2);
    z.piece('gavilla2',13,2);
    z.ink(4,4,1);
    z.ink(10,6,3);
    z.ink(8,2,0);
    enemy(z,3,5,10,{ obligatorio:true, corta_paso:true });
    enemy(z,11,4,10,{ obligatorio:true, corta_paso:true });
  },

  Z5d(z) {
    z.grass();
    z.path([6,8,3,2],[2,7,1,1],[2,8,4,1],[2,2,1,5],[3,2,4,1],[6,3,1,3],[7,5,4,1],[10,2,1,3]);
    z.wheat([...z.rect(0,0,15,2),...z.rect(0,2,2,8),...z.rect(13,2,2,8),
      ...z.rect(4,4,2,4),...z.rect(8,2,2,3),...z.rect(6,7,7,1),
      ...z.rect(2,9,4,1),...z.rect(9,9,4,1)]);
    z.ink(3,5,1);
    z.ink(7,4,3);
    enemy(z,6,5,11);
    z.thing('cofre_objetos',11,3,'cofre_objetos',{ tipo:'cofre', cofre:'objetos', recompensa:'revivir', cantidad:1 });
  },

  Z5e(z) {
    z.grass({tufts:0.28});
    z.path([6,0,3,2],[4,2,3,1],[3,3,2,5],[5,7,8,2],[12,4,2,3],[14,4,1,2]);
    z.terrain('agua',[...z.rect(5,3,6,4),...z.rect(11,4,1,2),[7,2],[8,2]]);
    z.tree(0,0,'arbolAzul');
    z.piece('rocaAlta',1,6);
    z.piece('rocaPlana',9,2);
    z.terrain('flor1',z.rect(12,0,3,2));
    z.fenceH(9,11,0);
    z.ink(4,4,1);
    z.ink(10,8,2);
    enemy(z,6,8,9);
    z.thing('sobre',12,2,'cofre_captura',{tipo:'sobre',cartas:1});
  },

  Z5f(z) {
    z.grass();
    z.path([0,4,4,2],[3,2,2,2],[5,1,6,2],[6,0,3,1],[10,3,2,3],[12,4,3,2],[2,7,10,1],[2,6,2,1],[11,6,1,1]);
    z.terrain('agua',[...z.rect(5,3,4,3),...z.rect(0,6,2,1),...z.rect(4,6,5,1),...z.rect(12,6,3,1),...z.rect(7,8,2,2)]);
    z.fenceH(0,2,3);
    z.fenceH(3,4,0);
    z.fenceH(10,14,0);
    z.fenceH(12,14,3);
    z.piece('enredadera',1,0);
    z.piece('roca',11,8);
    z.ink(9,4,'grande');
    z.ink(11,2,0);
    z.ink(2,5,2);
    enemy(z,9,2,10);
  },

  Z6b(z) {
    z.grass();
    z.path([0,4,4,2],[3,2,2,6],[5,2,5,1],[6,0,3,2],[5,7,5,1]);
    z.piece('montones',6,3);
    z.piece('gavilla',0,1);
    z.piece('gavilla2',2,0);
    z.fenceH(3,4,0);
    z.piece('gavilla3',10,0);
    z.piece('gavilla',12,1);
    z.piece('gavilla3',13,4);
    z.piece('gavilla',1,7);
    z.piece('lona',10,6);
    z.piece('barril',13,7);
    z.fenceH(0,14,9);
    fire(z,10,4);
    z.ink(4,5,3);
    z.ink(8,1,1);
  },

  Z6(z) {
    z.grass({tufts:0.12});
    z.path([0,4,4,2],[3,2,2,6],[5,1,4,2],[6,0,3,1],[5,7,4,2],[6,9,3,1]);
    z.piece('carromato',9,3);
    z.wheat([...z.rect(0,0,4,2),...z.rect(0,8,3,2)]);
    z.fenceH(5,8,4);
    z.piece('barril',6,5);
    z.piece('saco',7,5);
    z.piece('gavilla3',8,5,{macizo:true});
    z.piece('farola',10,0);
    z.ink(1,4,'grande');
    z.ink(4,3,0);
    z.ink(5,5,3);
    z.ink(8,3,1);
    z.ink(13,0,'grande');
    z.ink(3,3,0);
    z.ink(3,2,1);
    z.ink(4,7,'grande');
    z.ink(8,7,2);
    z.ink(14,9,3);
    z.thing('soldado_orden',7,2,'soldado_orden',{
      tipo:'orden', nombre_rival:'Soldado de la Orden', criaturas:3, niveles:'11,11,12', obligatorio:true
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
    z.ink(4, 6, 3);
    z.ink(10, 6, 2);
    z.thing('creddie', 7, 3, 'creddie_corrupto', {
      tipo: 'jefe',
      criatura: 'creddie',
      etapa: 1,
      nivel: 14,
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
  const T = tiled.tilewidth;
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

/** La vista ampliada al doble, con la cuadrícula y el número de columna/fila en el borde. */
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
function gridPreview(src) {
  const T = src.w / W_TILES;
  const K = T > 32 ? 1 : 2;
  const S = T * K;
  const M = 16; // margen para los números
  const img = new Img(src.w * K + M, src.h * K + M);
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) img.set(x, y, [30, 30, 40, 255]);
  for (let y = 0; y < src.h * K; y++) for (let x = 0; x < src.w * K; x++) img.set(M + x, M + y, src.get(Math.floor(x / K), Math.floor(y / K)));
  for (let y = 0; y < src.h * K; y++) for (let x = 0; x < src.w * K; x++) if (x % S === 0 || y % S === 0) img.set(M + x, M + y, [255, 255, 255, 110]);
  const text = (str, x0, y0) =>
    [...str].forEach((ch, k) => {
      const p = DIGITS[+ch];
      for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 3; xx++) if (p[yy * 3 + xx] === '1') for (let q = 0; q < 4; q++) img.set(x0 + k * 8 + xx * 2 + (q & 1), y0 + yy * 2 + (q >> 1), [255, 230, 0, 255]);
    });
  for (let c = 0; c < W_TILES; c++) text(String(c), M + c * S + 4, 3);
  for (let r = 0; r < H_TILES; r++) text(String(r), 1, M + r * S + 4);
  return img;
}

// ---------------------------------------------------------------------------
mkdirSync(ZONE_DIR, { recursive: true });
const zonesOut = [];
for (const zinfo of MAP.zonas) {
  const file = `zonas/${zinfo.id.toLowerCase()}.tmj`;
  zonesOut.push({ ...zinfo, archivo: file });
  if (process.argv.includes('--sendero') && zinfo.id !== 'Z1') continue;
  const path = join(OUT, file);
  if (existsSync(path) && !FORCE && !PREVIEW) {
    console.log(`${zinfo.id}: ya existe, no se toca (usa --forzar para rehacerla)`);
    continue;
  }
  const doors = doorsOf(zinfo.id);
  const z = new Zone(zinfo.id, {}, doors);
  ZONES[zinfo.id](z);
  z.build();
  if (zinfo.id === 'Z1') {
    // La primera casilla del atlas ilustrado es el marcador sólido de Tiled.
    z.col = z.col.map(gid => gid ? gidOf('sendero',0) : 0);
  }
  const tiled = z.toTiled({ zona: zinfo.id, nombre: zinfo.nombre, clase: zinfo.clase });
  if (zinfo.id === 'Z1') {
    const size = tilesets.sendero.def.tilewidth;
    tiled.tilewidth = tiled.tileheight = size;
    for (const obj of tiled.layers[5].objects) {
      for (const key of ['x','y','width','height']) obj[key] *= size/T;
    }
  }
  if (!existsSync(path) || FORCE) {
    writeFileSync(path, JSON.stringify(tiled));
    console.log(`${zinfo.id}: ${zinfo.nombre} → ${file}`);
  }
  if (PREVIEW) {
    const prev = renderPreview(z, tiled);
    writePNG(join(ROOT, 'recursos', 'vistas', `${zinfo.id.toLowerCase()}.png`), prev);
    writePNG(join(ROOT, 'recursos', 'vistas', `${zinfo.id.toLowerCase()}_rejilla.png`), gridPreview(prev));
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
