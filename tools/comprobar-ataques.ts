// Comprueba la tabla de ataques (datos/ataques.csv) antes de publicar.
//   node tools/run-sim.mjs comprobar-ataques
// Si hay algo mal, para con un error que dice qué arreglar (y no se publica).
import '../src/data/edits'; // aplica datos/cambios.json (y revisa las habilidades)
import { BATTLE } from '../src/data/battleConfig';
import { CREATURES, STAT_TOTAL, statTotal } from '../src/data/creatures';
import { DISC_TYPES, DISCS, knownMovesAt, LEARN_RULES, LEARNSETS } from '../src/data/learnsets'; // al cargarla se revisan sus tablas
import { MOVE_ANIMS } from '../src/data/moveAnims';
import { ALL_MOVES, MOVES } from '../src/data/moves'; // al cargarla ya se revisa cada fila
import { TYPES, type TypeId } from '../src/data/types';

const errors: string[] = [];
for (const c of CREATURES) {
  const start = knownMovesAt(c.id, LEARN_RULES.startLevel).map((id) => MOVES[id].name);
  const tipos = DISC_TYPES[c.id].join(', ');
  console.log(`${c.name.padEnd(10)} aprende ${LEARNSETS[c.id].length} · a nivel ${LEARN_RULES.startLevel} sabe: ${start.join(', ')} · discos de: ${tipos}`);
}
console.log(`Discos: ${DISCS.length}`);

const perType = (Object.keys(TYPES) as TypeId[]).map((t) => `${t} ${ALL_MOVES.filter((m) => m.type === t).length}`);
console.log(`Ataques: ${ALL_MOVES.length} (${perType.join(', ')})`);
const noAnim = ALL_MOVES.filter((m) => !MOVE_ANIMS[m.id]).map((m) => m.name);
if (noAnim.length) console.log(`Sin animación propia (usan la de otro ataque de su tipo): ${noAnim.join(', ')}`);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
const off = CREATURES.filter((c) => statTotal(c) !== STAT_TOTAL);
if (off.length) console.warn(`AVISO: estas criaturas no suman ${STAT_TOTAL} en stats: ${off.map((c) => `${c.name} ${statTotal(c)}`).join(', ')}`);
else console.log(`Stats: todas suman ${STAT_TOTAL}.`);
console.log('Tabla de ataques correcta.');
