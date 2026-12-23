import { finishTurn, growth, readyToEvolve, reward, type Profile } from '../src/world/partida';
import type { Battle, BattleEvent } from '../src/battle/Battle';
import { LEARN_RULES } from '../src/data/learnsets';

// Solo los simuladores eligen automáticamente al primer suplente y los últimos cuatro ataques.
export function simulateTurn(p: Profile, battle: Battle, events: BattleEvent[]) {
  const { team, active } = p.run!;
  const gains = battle.winner === 'player' ? growth(team, active, reward(battle.enemy, p.run!.fight!.kind)) : undefined;
  for (const g of gains ?? []) g.moves = [...g.moves, ...g.learned].slice(-LEARN_RULES.maxKnown);
  const replacement = team.findIndex((m,i) => i !== active && m.fighter.hp > 0);
  return finishTurn(p, battle, events, { gains, replacement, evolve: gains && readyToEvolve(p.run!, gains) });
}
