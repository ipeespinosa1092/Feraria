// Prepara las animaciones de combate.
//
// Lee  src/data/moveAnims.ts , copia las hojas usadas de  FERARIA\TILESETS REFERENCIA\Animations
// a  recursos/originales/Animaciones/  (copia dentro del repositorio), recorta solo los cuadros
// usados, los reduce a la mitad (192 → 96 px), quita el fondo negro de las hojas marcadas con
// key: 'black', y los junta en  public/assets/animaciones/anim_N.png  +  anim.json  (qué cuadro es cada uno).
//
// Uso:  node tools/run-sim.mjs preparar-animaciones
// Para con un error si un cuadro está vacío o no existe, y avisa de las animaciones muy cortas o largas.
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Img, readPNG, writePNG } from './lib/png.mjs';
import { ALL_MOVES } from '../src/data/moves';
import { ANIM_DEFAULTS, EFFECT_ANIMS, MOVE_ANIMS, SHEETS, type AnimStep, type SheetId } from '../src/data/moveAnims';

const ROOT = process.cwd();
const REFERENCIA = join(ROOT, '..', 'TILESETS REFERENCIA', 'Animations');
const SRC = join(ROOT, 'recursos', 'originales', 'Animaciones');
const OUT = join(ROOT, 'public', 'assets', 'animaciones');
const ORIG = 192;
const CELL = ANIM_DEFAULTS.cellPx;
const PER_ROW = Math.floor(ANIM_DEFAULTS.pagePx / CELL);
const PER_PAGE = PER_ROW * PER_ROW;

const errors: string[] = [];
const warnings: string[] = [];

// 1. Comprobar que cada ataque tiene animación y medir cuánto dura cada una.
const all: [string, AnimStep[]][] = [
  ...Object.entries(MOVE_ANIMS),
  ...Object.entries(EFFECT_ANIMS).map(([k, v]) => [`efecto ${k}`, v as AnimStep[]] as [string, AnimStep[]]),
];
for (const m of ALL_MOVES) if (!MOVE_ANIMS[m.id]) errors.push(`El ataque "${m.name}" (${m.id}) no tiene animación.`);
for (const id of Object.keys(MOVE_ANIMS)) if (!ALL_MOVES.some((m) => m.id === id)) errors.push(`Animación de un ataque que no existe: ${id}`);
for (const [name, steps] of all) {
  const total = steps.reduce((s, st) => s + st.frames.length * (st.ms ?? ANIM_DEFAULTS.frameMs), 0);
  if (!name.startsWith('efecto') && (total < ANIM_DEFAULTS.minTotalMs || total > ANIM_DEFAULTS.maxTotalMs)) {
    warnings.push(`${name}: dura ${total} ms (límites ${ANIM_DEFAULTS.minTotalMs}–${ANIM_DEFAULTS.maxTotalMs})`);
  }
}

// 2. Cuadros usados, sin repetir, en orden.
const used: string[] = [];
const seen = new Set<string>();
for (const [, steps] of all) {
  for (const st of steps) {
    for (const f of st.frames) {
      const k = `${st.sheet}:${f}`;
      if (!seen.has(k)) {
        seen.add(k);
        used.push(k);
      }
    }
  }
}

// 3. Copiar las hojas usadas dentro del repositorio y leerlas.
mkdirSync(SRC, { recursive: true });
const sheets = new Map<SheetId, Img>();
for (const id of new Set(used.map((k) => k.split(':')[0] as SheetId))) {
  const { file } = SHEETS[id];
  const local = join(SRC, file);
  const orig = join(REFERENCIA, file);
  if (existsSync(orig)) copyFileSync(orig, local);
  if (!existsSync(local)) {
    errors.push(`No encuentro la hoja ${file}`);
    continue;
  }
  sheets.set(id, readPNG(local));
}

/** Cuadro reducido a la mitad (media de 2×2 con la transparencia bien mezclada). */
function cell(id: SheetId, frame: number): Img | null {
  const s = sheets.get(id);
  if (!s) return null;
  const cols = Math.floor(s.w / ORIG);
  const rows = Math.floor(s.h / ORIG);
  if (frame >= cols * rows) {
    errors.push(`${SHEETS[id].file}: el cuadro ${frame} no existe (la hoja tiene ${cols * rows})`);
    return null;
  }
  const ox = (frame % cols) * ORIG;
  const oy = Math.floor(frame / cols) * ORIG;
  const key = (SHEETS[id] as { key?: string }).key;
  const k = ORIG / CELL;
  const out = new Img(CELL, CELL);
  let visible = 0;
  for (let y = 0; y < CELL; y++) {
    for (let x = 0; x < CELL; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let dy = 0; dy < k; dy++) {
        for (let dx = 0; dx < k; dx++) {
          let [pr, pg, pb, pa] = s.get(ox + x * k + dx, oy + y * k + dy);
          if (key === 'black') {
            // El negro pasa a ser transparente: la opacidad es el canal más brillante.
            const m = Math.max(pr, pg, pb);
            pa = Math.round((pa * m) / 255);
            if (m > 0) [pr, pg, pb] = [(pr * 255) / m, (pg * 255) / m, (pb * 255) / m];
          }
          r += pr * pa; g += pg * pa; b += pb * pa; a += pa;
        }
      }
      if (a > 0) {
        out.px.set([Math.round(r / a), Math.round(g / a), Math.round(b / a), Math.round(a / (k * k))], out.idx(x, y));
        if (a / (k * k) > 8) visible++;
      }
    }
  }
  if (visible === 0) errors.push(`${SHEETS[id].file}: el cuadro ${frame} está vacío`);
  if (visible > CELL * CELL * 0.97) warnings.push(`${SHEETS[id].file}: el cuadro ${frame} no tiene fondo transparente`);
  return out;
}

// 4. Juntar los cuadros en páginas.
const pages: Img[] = [];
const index: Record<string, number> = {};
used.forEach((k, i) => {
  const [id, f] = k.split(':');
  const c = cell(id as SheetId, Number(f));
  const p = Math.floor(i / PER_PAGE);
  if (!pages[p]) pages[p] = new Img(ANIM_DEFAULTS.pagePx, ANIM_DEFAULTS.pagePx);
  const j = i % PER_PAGE;
  if (c) pages[p].blit(c, 0, 0, CELL, CELL, (j % PER_ROW) * CELL, Math.floor(j / PER_ROW) * CELL);
  index[k] = i;
});

if (errors.length) {
  console.error('ERRORES:\n  ' + errors.join('\n  '));
  process.exitCode = 1;
} else {
  mkdirSync(OUT, { recursive: true });
  pages.forEach((p, i) => {
    // La última página se recorta a las filas usadas, para que pese menos.
    const n = i === pages.length - 1 ? used.length - i * PER_PAGE : PER_PAGE;
    const h = Math.ceil(n / PER_ROW) * CELL;
    writePNG(join(OUT, `anim_${i}.png`), h < p.h ? p.crop(0, 0, p.w, h) : p);
  });
  writeFileSync(join(OUT, 'anim.json'), JSON.stringify({ cell: CELL, perRow: PER_ROW, perPage: PER_PAGE, pages: pages.length, index }));
  console.log(`Listo: ${used.length} cuadros de ${sheets.size} hojas en ${pages.length} imágenes (public/assets/animaciones).`);
}
if (warnings.length) console.log('Avisos:\n  ' + warnings.join('\n  '));
