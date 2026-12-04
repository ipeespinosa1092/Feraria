// Lógica del combate, sin nada de pantallas: calcula y devuelve lo que ha pasado
// en cada turno como una lista de "sucesos" que la pantalla luego anima.
import { BATTLE } from '../data/battleConfig';
import type { CreatureData } from '../data/creatures';
import { movesForType, type MoveData } from '../data/moves';
import { typeEffect, type Effect } from '../data/types';

export type Side = 'player' | 'enemy';
export type Rng = () => number; // número al azar entre 0 y 1

export interface Fighter {
  data: CreatureData;
  level: number;
  maxHp: number;
  hp: number;
  moves: MoveData[];
}

export type BattleEvent =
  | { kind: 'use'; side: Side; move: MoveData }
  | { kind: 'miss'; side: Side }
  | { kind: 'damage'; side: Side; amount: number; hpAfter: number; effect: Effect }
  | { kind: 'faint'; side: Side };

export function maxHpFor(baseHp: number, level: number): number {
  const { hpMul, hpDiv, hpAdd } = BATTLE.hp;
  return Math.floor((baseHp * hpMul * level) / hpDiv + level + hpAdd);
}

export function createFighter(data: CreatureData, level = BATTLE.level): Fighter {
  const maxHp = maxHpFor(data.stats.hp, level);
  return { data, level, maxHp, hp: maxHp, moves: movesForType(data.type) };
}

export function calcDamage(
  attacker: Fighter,
  defender: Fighter,
  move: MoveData,
  rng: Rng,
): { amount: number; effect: Effect } {
  const d = BATTLE.damage;
  const base =
    (((d.levelMul * attacker.level) / d.levelDiv + d.levelAdd) *
      move.power *
      attacker.data.stats.attack) /
      defender.data.stats.defense /
      d.powerDiv +
    d.flatAdd;
  const stab = move.type === attacker.data.type ? d.sameTypeBonus : 1;
  const effect = typeEffect(move.type, defender.data.type);
  const effMul = effect === 'strong' ? d.strongMul : effect === 'weak' ? d.weakMul : 1;
  const random = d.randomMin + rng() * (d.randomMax - d.randomMin);
  const amount = Math.max(d.minimum, Math.floor(base * stab * effMul * random));
  return { amount, effect };
}

export class Battle {
  readonly player: Fighter;
  readonly enemy: Fighter;
  private rng: Rng;

  constructor(player: CreatureData, enemy: CreatureData, rng: Rng = Math.random) {
    this.player = createFighter(player);
    this.enemy = createFighter(enemy);
    this.rng = rng;
  }

  fighter(side: Side): Fighter {
    return side === 'player' ? this.player : this.enemy;
  }

  get isOver(): boolean {
    return this.player.hp <= 0 || this.enemy.hp <= 0;
  }

  get winner(): Side | null {
    if (this.enemy.hp <= 0) return 'player';
    if (this.player.hp <= 0) return 'enemy';
    return null;
  }

  /** La rival elige uno de sus ataques al azar. */
  enemyMoveIndex(): number {
    return Math.floor(this.rng() * this.enemy.moves.length);
  }

  /** Juega un turno completo: actúa primero la más rápida (empate: al azar). */
  playTurn(playerMoveIndex: number, enemyMoveIndex = this.enemyMoveIndex()): BattleEvent[] {
    const ps = this.player.data.stats.speed;
    const es = this.enemy.data.stats.speed;
    const playerFirst = ps > es || (ps === es && this.rng() < 0.5);
    const order: [Side, number][] = playerFirst
      ? [['player', playerMoveIndex], ['enemy', enemyMoveIndex]]
      : [['enemy', enemyMoveIndex], ['player', playerMoveIndex]];

    const events: BattleEvent[] = [];
    for (const [side, moveIndex] of order) {
      if (this.isOver) break; // si la primera deja KO, la segunda ya no ataca
      this.act(side, moveIndex, events);
    }
    return events;
  }

  private act(side: Side, moveIndex: number, events: BattleEvent[]): void {
    const attacker = this.fighter(side);
    const targetSide: Side = side === 'player' ? 'enemy' : 'player';
    const defender = this.fighter(targetSide);
    const move = attacker.moves[moveIndex];

    events.push({ kind: 'use', side, move });
    if (this.rng() * 100 >= move.accuracy) {
      events.push({ kind: 'miss', side });
      return;
    }
    const { amount, effect } = calcDamage(attacker, defender, move, this.rng);
    defender.hp = Math.max(0, defender.hp - amount);
    events.push({ kind: 'damage', side: targetSide, amount, hpAfter: defender.hp, effect });
    if (defender.hp <= 0) events.push({ kind: 'faint', side: targetSide });
  }
}
