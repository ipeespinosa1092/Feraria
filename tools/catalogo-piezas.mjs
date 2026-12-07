// Catálogo de piezas comprobado.
// Dibuja cada pieza de tools/data/piezas.mjs en recursos/piezas/<nombre>.png
// (la pieza en color, las casillas de alrededor del tileset en gris, cortes en rojo)
// y comprueba que ninguna esté cortada. Si alguna lo está, termina con error.
//
// Uso:  node tools/catalogo-piezas.mjs
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writePNG } from './lib/png.mjs';
import { checkPiece, grassPalette, loadTileset, renderPiece } from './lib/piezas.mjs';
import { PIECES } from './data/piezas.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TS_DIR = join(ROOT, 'public', 'assets', 'mapa1', 'tilesets');
const OUT = join(ROOT, 'recursos', 'piezas');

const ts = {};
const tsOf = (name) => (ts[name] ??= loadTileset(TS_DIR, name));
const grass = grassPalette(tsOf('pueblo_trigo'));

let bad = 0;
for (const [name, p] of Object.entries(PIECES)) {
  const t = tsOf(p.ts);
  const cuts = checkPiece(p, t, grass);
  writePNG(join(OUT, `${name}.png`), renderPiece(p, t, cuts));
  if (cuts.length) {
    bad++;
    console.log(`✗ ${name}: cortada`);
    for (const c of cuts) console.log(`    fila ${c.fila}, columna ${c.col}, lado ${c.lado} → sigue en la casilla ${c.vecina} (${c.pixeles} píxeles)`);
  } else console.log(`✓ ${name}${p.suelo ? ' (suelo, sin comprobar)' : ''}`);
}
console.log(bad ? `\n${bad} pieza(s) cortada(s).` : '\nTodas las piezas están completas.');
if (bad) process.exit(1);
