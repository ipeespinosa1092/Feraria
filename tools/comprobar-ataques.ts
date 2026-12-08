// Comprueba la tabla de ataques (datos/ataques.csv) antes de publicar.
//   node tools/run-sim.mjs comprobar-ataques
// Si hay algo mal, para con un error que dice qué arreglar (y no se publica).
import { BATTLE } from '../src/data/battleConfig';
import { CREATURES } from '../src/data/creatures';
import { MOVE_ANIMS } from '../src/data/moveAnims';
import { ALL_MOVES, MOVES } from '../src/data/moves'; // al cargarla ya se revisa cada fila
import { TYPES, type TypeId } from '../src/data/types';

const errors: string[] = [];
for (const c of CREATURES) {
  if (c.moves.length !== BATTLE.movesPerCreature) {
    errors.push(`${c.name} tiene ${c.moves.length} ataques y debería tener ${BATTLE.movesPerCreature}.`);
  }
  for (const id of c.moves) {
    if (!MOVES[id]) errors.push(`${c.name} usa el ataque «${id}», que no está en la tabla (¿se cambió su clave?).`);
  }
}

const perType = (Object.keys(TYPES) as TypeId[]).map((t) => `${t} ${ALL_MOVES.filter((m) => m.type === t).length}`);
console.log(`Ataques: ${ALL_MOVES.length} (${perType.join(', ')})`);
const noAnim = ALL_MOVES.filter((m) => !MOVE_ANIMS[m.id]).map((m) => m.name);
if (noAnim.length) console.log(`Sin animación propia (usan la de otro ataque de su tipo): ${noAnim.join(', ')}`);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Tabla de ataques correcta.');
