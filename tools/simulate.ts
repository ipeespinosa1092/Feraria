// Simulador de equilibrio: juega muchos combates automáticos y muestra
// cuántos turnos duran y quién gana. Uso: node tools/run-sim.mjs
import { Battle } from '../src/battle/Battle';
import { CREATURES, getCreature } from '../src/data/creatures';
import { typeEffect } from '../src/data/types';

const N = 5000;

function run(aId: string, bId: string) {
  let aWins = 0;
  let turnsTotal = 0;
  const hist: Record<number, number> = {};
  for (let i = 0; i < N; i++) {
    const b = new Battle(getCreature(aId), getCreature(bId));
    let turns = 0;
    while (!b.isOver) {
      b.playTurn(Math.floor(Math.random() * 2));
      turns++;
    }
    turnsTotal += turns;
    hist[turns] = (hist[turns] ?? 0) + 1;
    if (b.winner === 'player') aWins++;
  }
  return { aWins: aWins / N, avgTurns: turnsTotal / N, hist };
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

console.log('PS a nivel 5:', CREATURES.map((c) => `${c.name} ${new Battle(c, c).player.maxHp}`).join(', '));
console.log('\nCombates SIN ventaja de tipo (ataques al azar):');
for (const a of CREATURES) {
  for (const b of CREATURES) {
    if (a.id >= b.id) continue;
    const neutral = typeEffect(a.type, b.type) === 'neutral' && typeEffect(b.type, a.type) === 'neutral';
    if (!neutral) continue;
    const r = run(a.id, b.id);
    const within = Object.entries(r.hist).filter(([t]) => +t >= 3 && +t <= 6).reduce((s, [, n]) => s + n, 0) / N;
    console.log(`  ${a.name.padEnd(9)} vs ${b.name.padEnd(9)} turnos medios ${r.avgTurns.toFixed(1)}  entre 3 y 6: ${pct(within)}  gana ${a.name}: ${pct(r.aWins)}`);
  }
}
console.log('\nCon ventaja de tipo:');
for (const [a, b] of [['axozap', 'bouldrino'], ['bouldrino', 'axozap'], ['falkryo', 'bouldrino'], ['falkryo', 'cuprynx'], ['bouldrino', 'cuprynx']]) {
  const r = run(a, b);
  console.log(`  ${a} vs ${b}: gana ${a} ${pct(r.aWins)}, turnos medios ${r.avgTurns.toFixed(1)}`);
}
