// Importa los sprites del álbum del Criadero (artefacto FERARIA → «Exportar álbum para el juego»).
//   node tools/importar-album.mjs "C:\Users\...\Downloads\album-criaturas.json"
// Escribe public/assets/criaturas/<id>.png (128×128, pixel art).
// Las ilustraciones no van dentro del JSON: se preparan con tools/importar-ilustraciones.ps1.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const file = process.argv[2];
if (!file) {
  console.error('Uso: node tools/importar-album.mjs <album-criaturas.json>');
  process.exit(1);
}
const album = JSON.parse(fs.readFileSync(file, 'utf8'));
if (album.formato !== 'album-v3') throw new Error(`Formato desconocido: ${album.formato} (se esperaba album-v3)`);

const out = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', 'public', 'assets', 'criaturas');
fs.mkdirSync(out, { recursive: true });

// ----- PNG mínimo (RGBA, sin librerías) -----
const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// La rejilla: una fila de texto por línea; «.» = transparente, 0-9 y a-z = número de color de la paleta.
function render(grid, palette, who) {
  const h = grid.length;
  const w = grid[0].length;
  const rgba = Buffer.alloc(w * h * 4);
  grid.forEach((row, y) => {
    if (row.length !== w) throw new Error(`${who}: la fila ${y} mide ${row.length}, no ${w}`);
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const hex = palette[parseInt(ch, 36)];
      if (!hex) throw new Error(`${who}: el color «${ch}» (fila ${y}) no está en la paleta`);
      const i = (y * w + x) * 4;
      rgba[i] = parseInt(hex.slice(1, 3), 16);
      rgba[i + 1] = parseInt(hex.slice(3, 5), 16);
      rgba[i + 2] = parseInt(hex.slice(5, 7), 16);
      rgba[i + 3] = 255;
    });
  });
  return png(w, h, rgba);
}

// Fondo blanco que quedó encerrado dentro del dibujo: un punto [x, y] de cada mancha que hay que vaciar.
const HOLES = {
  hopkit: [[62, 95], [61, 100], [60, 101]],
  harrowhare: [[58, 59], [55, 61], [51, 64], [70, 74], [74, 104]] };
function clearHoles(grid, seeds) {
  const cells = grid.map((row) => [...row]);
  for (const [sx, sy] of seeds) {
    const color = cells[sy][sx];
    if (color === '.') throw new Error(`El punto ${sx},${sy} ya es transparente: revisa HOLES`);
    const queue = [[sx, sy]];
    while (queue.length) {
      const [x, y] = queue.pop();
      if (cells[y]?.[x] !== color) continue;
      cells[y][x] = '.';
      queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  }
  return cells.map((row) => row.join(''));
}

for (const c of album.criaturas) {
  const s = c.sprite;
  if (!s?.rejilla) {
    console.log(`${c.nombre}: sin sprite, se salta`);
    continue;
  }
  const id = c.id;
  fs.writeFileSync(path.join(out, `${id}.png`), render(clearHoles(s.rejilla, HOLES[id] ?? []), s.paleta, c.nombre));
  console.log(`${id}.png  ${s.rejilla[0].length}×${s.rejilla.length}  (mira a la ${s.mira}, tamaño ${s.tamano})`);
}
