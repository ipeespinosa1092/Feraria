// Genera el arte provisional y el mapa de prueba del paso 3:
//   public/assets/mapas/tileset_provisional.png   (casillas de 16×16)
//   public/assets/mapas/mapa1.json                (mapa en formato Tiled)
//   public/assets/personajes/protagonista_provisional.png (16×32, 4 direcciones)
// Uso: node tools/generate-map.mjs
// No necesita nada instalado aparte de Node.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const T = 16; // tamaño de casilla

// ---------------------------------------------------------------------------
// Imagen sencilla en memoria + guardado como PNG
// ---------------------------------------------------------------------------
class Img {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.px = new Uint8Array(w * h * 4);
  }
  set(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b, a = 255] = c;
    const i = (y * this.w + x) * 4;
    if (a === 255) {
      this.px.set([r, g, b, 255], i);
      return;
    }
    // mezcla con lo que haya debajo (para sombras semitransparentes)
    const da = this.px[i + 3] / 255;
    const sa = a / 255;
    const oa = sa + da * (1 - sa);
    for (let k = 0; k < 3; k++) {
      const s = [r, g, b][k];
      this.px[i + k] = Math.round((s * sa + this.px[i + k] * da * (1 - sa)) / (oa || 1));
    }
    this.px[i + 3] = Math.round(oa * 255);
  }
  get(x, y) {
    const i = (y * this.w + x) * 4;
    return [...this.px.slice(i, i + 4)];
  }
  rect(x, y, w, h, c) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c);
  }
  /** Copia otra imagen encima, opcionalmente en espejo horizontal. */
  blit(src, ox, oy, flip = false) {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const c = src.get(flip ? src.w - 1 - x : x, y);
        if (c[3] > 0) this.set(ox + x, oy + y, c);
      }
  }
  toPNG() {
    const raw = Buffer.alloc((this.w * 4 + 1) * this.h);
    for (let y = 0; y < this.h; y++) {
      raw[y * (this.w * 4 + 1)] = 0;
      Buffer.from(this.px.buffer, y * this.w * 4, this.w * 4).copy(raw, y * (this.w * 4 + 1) + 1);
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(this.w, 0);
    ihdr.writeUInt32BE(this.h, 4);
    ihdr.set([8, 6, 0, 0, 0], 8);
    return Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr),
      chunk('IDAT', deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]);
  }
}

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

const hex = (h, a = 255) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), a];

// Número pseudoaleatorio fijo (el mapa sale igual cada vez que se genera)
let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

// ---------------------------------------------------------------------------
// Tileset provisional: 8 columnas × 2 filas de casillas de 16×16
// ---------------------------------------------------------------------------
const P = {
  grass: hex('#8fc486'),
  grassDark: hex('#78b070'),
  grassLight: hex('#a8d59d'),
  flower: hex('#f4efe2'),
  flowerC: hex('#f2c94c'),
  path: hex('#e6d3a6'),
  pathDark: hex('#d4bd8c'),
  pathLight: hex('#efe1bf'),
  water: hex('#72b4d8'),
  waterLight: hex('#a4d3ec'),
  waterDark: hex('#5fa2c8'),
  tallBase: hex('#7fb977'),
  tall: hex('#5c9c57'),
  tallLight: hex('#94cc8a'),
  trunk: hex('#8a6142'),
  trunkDark: hex('#6e4c34'),
  leaf: hex('#4f9a5a'),
  leafLight: hex('#6cb874'),
  leafDark: hex('#3d7c47'),
  rock: hex('#a9a8a1'),
  rockLight: hex('#c9c8c1'),
  rockDark: hex('#83827c'),
  shadow: [31, 36, 48, 50],
  exit: hex('#1f2430'),
  exitRing: hex('#ffffff'),
  coll: hex('#e4572e', 140),
  collX: hex('#ffffff', 200),
};

// Qué hay en cada casilla del tileset (el número es su posición, empezando en 0).
// El tileset real debe seguir este mismo orden para poder sustituirlo sin tocar el mapa.
const TILES = [
  'hierba', // 0
  'hierba_flores', // 1
  'camino', // 2
  'agua', // 3
  'hierba_alta', // 4
  'arbol', // 5
  'roca', // 6
  'salida', // 7
  'colision', // 8 (solo para la capa de colisiones, no se ve en el juego)
];

function circle(img, cx, cy, r, c) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) img.set(x, y, c);
}
function ellipse(img, cx, cy, rx, ry, c) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
      if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) img.set(x, y, c);
}

const drawTile = {
  hierba(t) {
    t.rect(0, 0, T, T, P.grass);
    for (const [x, y] of [[3, 3], [11, 2], [7, 8], [2, 12], [13, 11], [9, 14]]) {
      t.set(x, y, P.grassDark);
      t.set(x + 1, y - 1, P.grassDark);
    }
    for (const [x, y] of [[6, 4], [12, 7], [4, 9]]) t.set(x, y, P.grassLight);
  },
  hierba_flores(t) {
    drawTile.hierba(t);
    for (const [x, y] of [[4, 5], [11, 11]]) {
      t.set(x, y - 1, P.flower);
      t.set(x - 1, y, P.flower);
      t.set(x + 1, y, P.flower);
      t.set(x, y + 1, P.flower);
      t.set(x, y, P.flowerC);
    }
  },
  camino(t) {
    t.rect(0, 0, T, T, P.path);
    for (const [x, y] of [[2, 3], [9, 2], [13, 6], [5, 10], [11, 13], [1, 14]]) {
      t.set(x, y, P.pathDark);
      t.set(x + 1, y, P.pathDark);
    }
    for (const [x, y] of [[6, 5], [12, 10], [3, 7]]) t.set(x, y, P.pathLight);
  },
  agua(t) {
    t.rect(0, 0, T, T, P.water);
    // dos ondas suaves
    for (const [ox, oy] of [[2, 4], [8, 11]]) {
      t.set(ox, oy + 1, P.waterLight);
      t.set(ox + 1, oy, P.waterLight);
      t.set(ox + 2, oy, P.waterLight);
      t.set(ox + 3, oy + 1, P.waterLight);
      t.set(ox + 4, oy + 1, P.waterLight);
      t.set(ox + 5, oy, P.waterLight);
    }
    t.set(12, 3, P.waterDark);
    t.set(4, 13, P.waterDark);
  },
  hierba_alta(t) {
    t.rect(0, 0, T, T, P.tallBase);
    // matas en forma de "w" en dos filas
    for (const [ox, oy] of [[1, 6], [9, 6], [5, 14], [13, 14]]) {
      for (let i = 0; i < 5; i++) {
        const h = i % 2 === 0 ? 4 : 2;
        for (let k = 0; k < h; k++) t.set(ox + i - 1, oy - k, i % 2 === 0 ? P.tall : P.tallLight);
      }
    }
  },
  arbol(t) {
    ellipse(t, 8, 14.5, 6, 1.6, P.shadow);
    t.rect(7, 10, 2, 5, P.trunk);
    t.set(7, 14, P.trunkDark);
    circle(t, 8, 7, 6.5, P.leafDark);
    circle(t, 8, 6.6, 5.6, P.leaf);
    circle(t, 6.5, 5, 2.4, P.leafLight);
    t.set(10, 9, P.leafDark);
    t.set(4, 8, P.leafDark);
  },
  roca(t) {
    ellipse(t, 8, 13, 6.5, 2, P.shadow);
    ellipse(t, 8, 9.5, 6, 4.5, P.rockDark);
    ellipse(t, 8, 9, 5.3, 3.8, P.rock);
    ellipse(t, 6.5, 7.5, 2.2, 1.4, P.rockLight);
    t.set(10, 11, P.rockDark);
  },
  salida(t) {
    drawTile.camino(t);
    circle(t, 8, 8, 6.5, P.exitRing);
    circle(t, 8, 8, 5, P.exit);
    // flecha hacia arriba
    t.set(8, 4, P.exitRing);
    t.set(7, 5, P.exitRing);
    t.set(8, 5, P.exitRing);
    t.set(9, 5, P.exitRing);
    t.set(6, 6, P.exitRing);
    t.set(10, 6, P.exitRing);
    t.rect(8, 6, 1, 6, P.exitRing);
    t.rect(7, 6, 1, 6, P.exitRing);
  },
  colision(t) {
    t.rect(0, 0, T, T, P.coll);
    for (let i = 2; i < 14; i++) {
      t.set(i, i, P.collX);
      t.set(15 - i, i, P.collX);
    }
  },
};

const COLS = 8;
const ROWS = 2;
const tileset = new Img(COLS * T, ROWS * T);
TILES.forEach((name, i) => {
  const t = new Img(T, T);
  drawTile[name](t);
  tileset.blit(t, (i % COLS) * T, Math.floor(i / COLS) * T);
});

// ---------------------------------------------------------------------------
// Mapa de prueba (30×28). Leyenda:
//   .  hierba        ,  hierba con flores   =  camino     ~  agua
//   "  hierba alta   T  árbol               R  roca
//   S  inicio (sobre camino)   E  salida
// ---------------------------------------------------------------------------
const MAP = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'T....,.....TT.....,......==E.T',
  'T.R.....""""..T....~~~...=...T',
  'T......"""""".....~~~~~..=..RT',
  'T..T...""""""....~~~~~~..=...T',
  'T......."""".....~~~~~~..=..,T',
  'T.....T.........~~~~~~~..=...T',
  'T..,.........R...~~~~~...=..TT',
  'T....TT..........~~~.....=...T',
  'T...TTT....,.............=.R.T',
  'T..,....TT...............=...T',
  'T.......TT....R..........=.,.T',
  'T~~~.........."""""""....=...T',
  'T~~~~~......."""""""""...=..RT',
  'T~~~~........"""""""""...=...T',
  'T~~..T........"""""".....=...T',
  'T.....TT.R...............=..TT',
  'T..,.................,...=...T',
  'T....T...RR..............=...T',
  'T~~~.........""""".......=...T',
  'T~~~~......."""""""......=..TT',
  'T~~~~~......"""""""......=...T',
  'T~~~~........."""""......=...T',
  'T~~~..TT................,=...T',
  'T.====S===================...T',
  'T....R.......,......TT.....R.T',
  'T..,.......TT.............,..T',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
];
const W = 30;
// 28 de alto para que en un móvil en vertical quepa con aumento ×2 (unas 12 casillas de ancho).
const H = 28;

MAP.forEach((row, y) => {
  if (row.length !== W) throw new Error(`La fila ${y} del mapa mide ${row.length} en vez de ${W}: ${row}`);
});
if (MAP.length !== H) throw new Error(`El mapa tiene ${MAP.length} filas en vez de ${H}`);

const gid = (name) => TILES.indexOf(name) + 1; // en Tiled, 0 = casilla vacía
const ground = [];
const objects = [];
const collision = [];
let start = null;
let exit = null;

for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const ch = MAP[y][x];
    let g = gid(rand() < 0.12 ? 'hierba_flores' : 'hierba');
    let o = 0;
    let blocked = false;
    if (ch === '=') g = gid('camino');
    else if (ch === '~') {
      g = gid('agua');
      blocked = true;
    } else if (ch === '"') g = gid('hierba_alta');
    else if (ch === ',') g = gid('hierba_flores');
    else if (ch === '.') g = gid('hierba');
    else if (ch === 'T') {
      o = gid('arbol');
      blocked = true;
    } else if (ch === 'R') {
      o = gid('roca');
      blocked = true;
    } else if (ch === 'S') {
      // el inicio está sobre el camino, apartado de la cruceta táctil
      g = gid('camino');
      start = { x, y };
    }
    else if (ch === 'E') {
      g = gid('salida');
      exit = { x, y };
    } else throw new Error(`Símbolo desconocido "${ch}" en ${x},${y}`);
    ground.push(g);
    objects.push(o);
    collision.push(blocked ? gid('colision') : 0);
  }

// Comprobación: se puede llegar de la entrada a la salida andando.
{
  const seen = new Set([`${start.x},${start.y}`]);
  const queue = [start];
  while (queue.length) {
    const { x, y } = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(k) || collision[ny * W + nx]) continue;
      seen.add(k);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!seen.has(`${exit.x},${exit.y}`)) throw new Error('¡La salida no se puede alcanzar desde el inicio!');
}

const tileLayer = (id, name, data, visible = true) => ({
  id,
  name,
  type: 'tilelayer',
  width: W,
  height: H,
  x: 0,
  y: 0,
  opacity: 1,
  visible,
  data,
});
const point = (id, name, p) => ({
  id,
  name,
  type: name,
  x: p.x * T,
  y: p.y * T,
  width: T,
  height: T,
  rotation: 0,
  visible: true,
});

const map = {
  type: 'map',
  version: '1.10',
  tiledversion: '1.11.2',
  orientation: 'orthogonal',
  renderorder: 'right-down',
  infinite: false,
  compressionlevel: -1,
  width: W,
  height: H,
  tilewidth: T,
  tileheight: T,
  nextlayerid: 5,
  nextobjectid: 3,
  layers: [
    tileLayer(1, 'suelo', ground),
    tileLayer(2, 'objetos', objects),
    tileLayer(3, 'colisiones', collision, false),
    {
      id: 4,
      name: 'eventos',
      type: 'objectgroup',
      draworder: 'topdown',
      x: 0,
      y: 0,
      opacity: 1,
      visible: true,
      objects: [point(1, 'inicio', start), point(2, 'salida', exit)],
    },
  ],
  tilesets: [
    {
      firstgid: 1,
      name: 'tileset_provisional',
      image: 'tileset_provisional.png',
      imagewidth: COLS * T,
      imageheight: ROWS * T,
      tilewidth: T,
      tileheight: T,
      columns: COLS,
      tilecount: COLS * ROWS,
      margin: 0,
      spacing: 0,
      tiles: TILES.map((name, id) => ({
        id,
        properties: [{ name: 'nombre', type: 'string', value: name }],
      })),
    },
  ],
};

// ---------------------------------------------------------------------------
// Protagonista provisional: 16×32 por fotograma.
// Filas: abajo, izquierda, derecha, arriba. Columnas: quieto, paso A, paso B.
// ---------------------------------------------------------------------------
const C = {
  hair: hex('#4a3a33'),
  hairLight: hex('#5e4a40'),
  skin: hex('#f1c9a5'),
  eye: hex('#2b2b30'),
  shirt: hex('#3f7fd1'),
  shirtDark: hex('#3268b0'),
  pants: hex('#3a3f55'),
  pantsDark: hex('#2c3042'),
  shoe: hex('#2b2b30'),
  outline: hex('#2d2a32'),
  shadow: [31, 36, 48, 60],
};

function drawHero(dir, frame) {
  const f = new Img(16, 32);
  const lift = (leg) => (frame === 1 && leg === 'a') || (frame === 2 && leg === 'b') ? 1 : 0;

  if (dir === 'down' || dir === 'up') {
    // piernas (cada una se levanta un píxel en su paso)
    for (const [leg, x] of [['a', 5], ['b', 8]]) {
      const top = 24;
      const bottom = 29 - lift(leg);
      f.rect(x, top, 3, bottom - top, C.pants);
      f.rect(x, bottom, 3, 1, C.shoe);
    }
    // cuerpo
    f.rect(4, 17, 8, 8, C.shirt);
    f.rect(4, 23, 8, 1, C.shirtDark);
    // brazos (se balancean al contrario que las piernas)
    const armL = frame === 2 ? 1 : 0;
    const armR = frame === 1 ? 1 : 0;
    f.rect(3, 18 - armL, 1, 5, C.shirtDark);
    f.set(3, 23 - armL, C.skin);
    f.rect(12, 18 - armR, 1, 5, C.shirtDark);
    f.set(12, 23 - armR, C.skin);
    // cabeza
    if (dir === 'down') {
      f.rect(4, 9, 8, 8, C.skin);
      f.rect(3, 6, 10, 4, C.hair);
      f.rect(3, 10, 1, 4, C.hair);
      f.rect(12, 10, 1, 4, C.hair);
      f.rect(5, 6, 4, 1, C.hairLight);
      f.rect(6, 12, 1, 2, C.eye);
      f.rect(9, 12, 1, 2, C.eye);
    } else {
      f.rect(4, 15, 8, 2, C.skin);
      f.rect(3, 6, 10, 10, C.hair);
      f.rect(5, 7, 4, 1, C.hairLight);
    }
  } else {
    // dibujado mirando a la izquierda; la derecha es su reflejo
    if (frame === 0) {
      f.rect(6, 24, 4, 5, C.pants);
      f.rect(6, 29, 4, 1, C.shoe);
    } else {
      const back = frame === 1 ? C.pantsDark : C.pants;
      const front = frame === 1 ? C.pants : C.pantsDark;
      f.rect(9, 24, 3, 5, back);
      f.rect(9, 29, 3, 1, C.shoe);
      f.rect(4, 24, 3, 5, front);
      f.rect(4, 29, 3, 1, C.shoe);
    }
    f.rect(5, 17, 6, 8, C.shirt);
    f.rect(5, 23, 6, 1, C.shirtDark);
    const swing = frame === 0 ? 0 : frame === 1 ? 1 : -1;
    f.rect(7 + swing, 18, 2, 5, C.shirtDark);
    f.rect(7 + swing, 23, 2, 1, C.skin);
    // cabeza de perfil
    f.rect(4, 9, 7, 8, C.skin);
    f.rect(4, 6, 8, 4, C.hair);
    f.rect(9, 10, 3, 5, C.hair);
    f.rect(5, 6, 4, 1, C.hairLight);
    f.rect(5, 12, 1, 2, C.eye);
  }

  // contorno oscuro alrededor de la figura
  const solid = (x, y) => x >= 0 && y >= 0 && x < 16 && y < 32 && f.get(x, y)[3] === 255;
  const out = [];
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 16; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) out.push([x, y]);
  // sombra en el suelo (debajo de todo)
  const final = new Img(16, 32);
  ellipse(final, 8, 30, 5, 1.6, C.shadow);
  for (const [x, y] of out) final.set(x, y, C.outline);
  final.blit(f, 0, 0);
  return final;
}

const DIRS = ['down', 'left', 'right', 'up'];
const hero = new Img(16 * 3, 32 * 4);
DIRS.forEach((dir, row) => {
  for (let frame = 0; frame < 3; frame++) {
    const flip = dir === 'right';
    hero.blit(drawHero(flip ? 'left' : dir, frame), frame * 16, row * 32, flip);
  }
});

// ---------------------------------------------------------------------------
// Guardar
// ---------------------------------------------------------------------------
function save(rel, data) {
  const file = join(ROOT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
  console.log('Guardado', rel);
}
save('public/assets/mapas/tileset_provisional.png', tileset.toPNG());
save('public/assets/mapas/mapa1.json', JSON.stringify(map, null, 1));
save('public/assets/personajes/protagonista_provisional.png', hero.toPNG());
