// Simulador de equilibrio: juega muchos combates automáticos y muestra
// cuántos turnos duran y quién gana. Uso: node tools/run-sim.mjs
// Las dos criaturas eligen ataque como la rival del juego (al azar entre los que sirven).
// Para ampliarlo (niveles, otras formas de elegir ataque…) reutiliza simulate() y Strategy.
import '../src/data/edits'; // aplica datos/cambios.json (y revisa las habilidades)
import { Battle, type Side } from '../src/battle/Battle';
import { CREATURES, getCreature, type CreatureData } from '../src/data/creatures';
import { typeEffect } from '../src/data/types';

export type Strategy = (b: Battle, side: Side) => number;
export const smartRandom: Strategy = (b, side) => b.chooseMove(side);

export interface SimResult {
  aWins: number; // fracción de combates que gana A
  avgTurns: number;
  within3to6: number; // fracción de combates que duran entre 3 y 6 turnos
  moveUse: Record<string, number>; // veces que A usa cada ataque
}

export function simulate(a: CreatureData, b: CreatureData, n = 4000, sa: Strategy = smartRandom, sb: Strategy = smartRandom): SimResult {
  let aWins = 0;
  let turnsTotal = 0;
  let within = 0;
  const moveUse: Record<string, number> = {};
  for (let i = 0; i < n; i++) {
    const battle = new Battle(a, b);
    let turns = 0;
    while (!battle.isOver && turns < 100) {
      const pi = sa(battle, 'player');
      const ei = sb(battle, 'enemy');
      const name = battle.player.moves[pi].name;
      moveUse[name] = (moveUse[name] ?? 0) + 1;
      battle.playTurn(pi, ei);
      turns++;
    }
    turnsTotal += turns;
    if (turns >= 3 && turns <= 6) within++;
    if (battle.winner === 'player') aWins++;
  }
  return { aWins: aWins / n, avgTurns: turnsTotal / n, within3to6: within / n, moveUse };
}

const pct = (x: number) => `${Math.round(x * 100)}%`.padStart(4);

function main(): void {
  console.log('PS a nivel 5:', CREATURES.map((c) => `${c.name} ${new Battle(c, c).player.maxHp}`).join(', '));

  // Todas contra todas (cada pareja dos veces, cambiando de lado).
  const wins: Record<string, number> = {};
  const games: Record<string, number> = {};
  const neutral: string[] = [];
  const typed: string[] = [];
  let turnsSum = 0;
  let withinSum = 0;
  let pairs = 0;
  for (const a of CREATURES) {
    for (const b of CREATURES) {
      if (a.id === b.id) continue;
      const r = simulate(a, b);
      wins[a.id] = (wins[a.id] ?? 0) + r.aWins;
      wins[b.id] = (wins[b.id] ?? 0) + (1 - r.aWins);
      games[a.id] = (games[a.id] ?? 0) + 1;
      games[b.id] = (games[b.id] ?? 0) + 1;
      turnsSum += r.avgTurns;
      withinSum += r.within3to6;
      pairs++;
      const ea = typeEffect(a.type, b.type);
      const eb = typeEffect(b.type, a.type);
      const line = `  ${a.name.padEnd(9)} vs ${b.name.padEnd(9)} gana ${a.name.padEnd(9)} ${pct(r.aWins)}  turnos ${r.avgTurns.toFixed(1)}  entre 3 y 6: ${pct(r.within3to6)}`;
      if (ea === 'neutral' && eb === 'neutral') neutral.push(line);
      else typed.push(`${line}  (${a.type}→${b.type}: ${ea}, ${b.type}→${a.type}: ${eb})`);
    }
  }
  console.log(`\nTurnos medios de todos los combates: ${(turnsSum / pairs).toFixed(1)}  (entre 3 y 6: ${pct(withinSum / pairs)})`);
  console.log('\nVictorias de cada criatura contra todas las demás:');
  for (const c of [...CREATURES].sort((x, y) => wins[y.id] / games[y.id] - wins[x.id] / games[x.id])) {
    console.log(`  ${c.name.padEnd(9)} ${pct(wins[c.id] / games[c.id])}`);
  }
  console.log('\nSin ventaja de tipo:');
  neutral.forEach((l) => console.log(l));
  console.log('\nCon ventaja de tipo:');
  typed.forEach((l) => console.log(l));

  console.log('\nAtaques usados por cada criatura (contra todas):');
  for (const a of CREATURES) {
    const use: Record<string, number> = {};
    for (const b of CREATURES) {
      if (a.id === b.id) continue;
      for (const [k, v] of Object.entries(simulate(a, getCreature(b.id), 500).moveUse)) use[k] = (use[k] ?? 0) + v;
    }
    const total = Object.values(use).reduce((s, v) => s + v, 0);
    console.log(`  ${a.name.padEnd(9)} ${Object.entries(use).map(([k, v]) => `${k} ${pct(v / total)}`).join(' · ')}`);
  }
}

main();
