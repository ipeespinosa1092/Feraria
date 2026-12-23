// Lógica del combate, sin nada de pantallas: calcula y devuelve lo que ha pasado
// en cada turno como una lista de "sucesos" que la pantalla luego anima.
import { BATTLE } from '../data/battleConfig';
import type { CreatureData } from '../data/creatures';
import { EMERGENCY, getMove, isDamaging, type MoveData, type StatId, type StatusId } from '../data/moves';
import { knownMovesAt } from '../data/learnsets';
import { ivMultiplier, rollIVs, type IVs } from '../data/individuals';
import { typeEffect, type Effect } from '../data/types';

export type Side = 'player' | 'enemy';
export type Rng = () => number; // número al azar entre 0 y 1

export interface Fighter {
  data: CreatureData;
  level: number;
  ivs: IVs; // valores individuales (1 a 10), fijos de esta criatura concreta
  maxHp: number;
  hp: number;
  moves: MoveData[];
  stages: Record<StatId, number>; // escalones de −3 a +3 (vuelven a 0 en cada combate)
  status: StatusId | null; // solo un estado a la vez
  sleepTurns: number; // turnos que le quedan dormida
  used?: Record<string, number>; // veces que ha usado cada ataque en este combate
}

/** Por qué cambia la vida fuera de un golpe normal. */
export type HpReason = 'heal' | 'drain' | 'recoil' | 'burn' | 'poison';

export type BattleEvent =
  | { kind: 'use'; side: Side; move: MoveData }
  | { kind: 'miss'; side: Side }
  | { kind: 'fail'; side: Side } // el ataque no ha servido de nada
  | { kind: 'damage'; side: Side; amount: number; hpAfter: number; effect: Effect; crit: boolean; last: boolean }
  | { kind: 'hits'; count: number }
  | { kind: 'hp'; side: Side; amount: number; hpAfter: number; reason: HpReason } // amount > 0 cura, < 0 quita
  | { kind: 'stat'; side: Side; stat: StatId; change: number; blocked: boolean }
  | { kind: 'status'; side: Side; status: StatusId }
  | { kind: 'cant'; side: Side; reason: 'sleep' | 'paralysis' }
  | { kind: 'wake'; side: Side }
  | { kind: 'faint'; side: Side };

const FX = BATTLE.effects;

export function maxHpFor(baseHp: number, level: number): number {
  const { hpMul, hpDiv, hpAdd } = BATTLE.hp;
  return Math.floor((baseHp * hpMul * level) / hpDiv + level + hpAdd);
}

export function createFighter(data: CreatureData, level = BATTLE.level, ivs: IVs = rollIVs()): Fighter {
  const maxHp = maxHpFor(data.stats.hp * ivMultiplier(ivs.hp), level);
  return {
    data,
    level,
    ivs,
    maxHp,
    hp: maxHp,
    moves: knownMovesAt(data.id, level).map(getMove), // los últimos 4 aprendidos hasta su nivel
    stages: { attack: 0, defense: 0, speed: 0 },
    status: null,
    sleepTurns: 0,
  };
}

export const usesLeft = (f: Fighter, m: MoveData): number => Math.max(0, m.uses - (f.used?.[m.id] ?? 0));

/** Sin usos en ningún ataque: solo queda el golpe de emergencia. */
export const isSpent = (f: Fighter): boolean => f.moves.every((m) => usesLeft(f, m) === 0);

export function stageMul(stage: number): number {
  return FX.stageMul[stage - FX.stageMin];
}

/** Estadística con los escalones y el estado aplicados. */
export function effectiveStat(f: Fighter, stat: StatId): number {
  let v = f.data.stats[stat] * ivMultiplier(f.ivs[stat]) * stageMul(f.stages[stat]);
  if (stat === 'attack' && f.status === 'burn') v *= FX.burnAttackMul;
  if (stat === 'speed' && f.status === 'paralysis') v *= FX.paralysisSpeedMul;
  return v;
}

export function calcDamage(
  attacker: Fighter,
  defender: Fighter,
  move: MoveData,
  rng: Rng,
  crit = false,
): { amount: number; effect: Effect } {
  const d = BATTLE.damage;
  const base =
    (((d.levelMul * attacker.level) / d.levelDiv + d.levelAdd) * move.power * effectiveStat(attacker, 'attack')) /
      effectiveStat(defender, 'defense') /
      d.powerDiv +
    d.flatAdd;
  const stab = !move.typeless && move.type === attacker.data.type ? d.sameTypeBonus : 1;
  const effect = move.typeless ? 'neutral' : typeEffect(move.type, defender.data.type);
  const effMul = effect === 'strong' ? d.strongMul : effect === 'weak' ? d.weakMul : 1;
  const critMul = crit ? FX.critMul : 1;
  const random = d.randomMin + rng() * (d.randomMax - d.randomMin);
  const amount = Math.max(d.minimum, Math.floor(base * stab * effMul * critMul * random));
  return { amount, effect };
}

export class Battle {
  readonly player: Fighter;
  readonly enemy: Fighter;
  private rng: Rng;
  private firstFainted: Side | null = null;

  /** ivs: los de cada criatura concreta; si no se dan, se sortean (combates de prueba). */
  constructor(player: CreatureData, enemy: CreatureData, rng: Rng = Math.random, ivs: { player?: IVs; enemy?: IVs } = {}) {
    this.player = createFighter(player, BATTLE.level, ivs.player ?? rollIVs(rng));
    this.enemy = createFighter(enemy, BATTLE.level, ivs.enemy ?? rollIVs(rng));
    this.rng = rng;
  }

  fighter(side: Side): Fighter {
    return side === 'player' ? this.player : this.enemy;
  }

  get isOver(): boolean {
    return this.player.hp <= 0 || this.enemy.hp <= 0;
  }

  /** Gana quien no se debilitó primero (importa si las dos caen en el mismo ataque, por el rebote). */
  get winner(): Side | null {
    if (!this.isOver) return null;
    if (this.firstFainted) return other(this.firstFainted);
    return this.enemy.hp <= 0 ? 'player' : 'enemy';
  }

  /** El ataque de esa casilla o, si ya no queda ninguno, el golpe de emergencia. */
  private moveAt(side: Side, index: number): MoveData {
    const f = this.fighter(side);
    if (isSpent(f)) return EMERGENCY;
    const move = f.moves[index];
    if (!move || !usesLeft(f, move)) throw new Error(`${f.data.name} no puede usar el ataque ${index}`);
    return move;
  }

  /** Elige un ataque al azar, pero sin los que ahora no servirían de nada. */
  chooseMove(side: Side): number {
    const me = this.fighter(side);
    const foe = this.fighter(other(side));
    if (isSpent(me)) return 0;
    const left = me.moves.map((m, i) => ({ m, i })).filter(({ m }) => usesLeft(me, m) > 0);
    const useful = left.filter(({ m }) => {
        if (isDamaging(m)) return true;
        if (m.heal && me.hp >= me.maxHp) return false;
        if (m.status && foe.status) return false;
        if (m.stats && !m.heal && !m.status) {
          return m.stats.some((s) => canChange(s.target === 'self' ? me : foe, s.stat, s.stages));
        }
        return true;
      });
    const pool = useful.length > 0 ? useful : left;
    return pool[Math.floor(this.rng() * pool.length)].i;
  }

  /** La rival elige su ataque. */
  enemyMoveIndex(): number {
    return this.chooseMove('enemy');
  }

  /**
   * Juega un turno completo: primero los ataques que "atacan primero", después la más rápida
   * (empate: al azar). Al final, el daño de quemado y envenenado.
   */
  playTurn(playerMoveIndex: number, enemyMoveIndex = this.enemyMoveIndex()): BattleEvent[] {
    const pm = this.moveAt('player', playerMoveIndex);
    const em = this.moveAt('enemy', enemyMoveIndex);
    const pp = pm.priority ? 1 : 0;
    const ep = em.priority ? 1 : 0;
    const ps = effectiveStat(this.player, 'speed');
    const es = effectiveStat(this.enemy, 'speed');
    const playerFirst = pp !== ep ? pp > ep : ps > es || (ps === es && this.rng() < 0.5);
    const order: [Side, number][] = playerFirst
      ? [['player', playerMoveIndex], ['enemy', enemyMoveIndex]]
      : [['enemy', enemyMoveIndex], ['player', playerMoveIndex]];

    const events: BattleEvent[] = [];
    for (const [side, moveIndex] of order) {
      if (this.isOver) break; // si la primera deja KO, la segunda ya no ataca
      this.act(side, moveIndex, events);
    }
    for (const [side] of order) {
      if (this.isOver) break;
      this.endOfTurn(side, events);
    }
    return events;
  }

  /** El relevo ya ha entrado. Solo el oponente ataca en este turno. */
  afterSwitch(): BattleEvent[] {
    const events: BattleEvent[] = [];
    this.act('enemy', this.enemyMoveIndex(), events);
    if (!this.isOver) this.endOfTurn('enemy', events);
    if (!this.isOver) this.endOfTurn('player', events);
    return events;
  }

  private act(side: Side, moveIndex: number, events: BattleEvent[]): void {
    const me = this.fighter(side);
    const foeSide = other(side);
    const foe = this.fighter(foeSide);
    const move = this.moveAt(side, moveIndex);

    // ¿Puede moverse?
    if (me.status === 'sleep') {
      if (me.sleepTurns > 0) {
        me.sleepTurns--;
        events.push({ kind: 'cant', side, reason: 'sleep' });
        return;
      }
      me.status = null;
      events.push({ kind: 'wake', side });
    }
    if (me.status === 'paralysis' && this.rng() < FX.paralysisSkipChance) {
      events.push({ kind: 'cant', side, reason: 'paralysis' });
      return;
    }

    events.push({ kind: 'use', side, move });
    if (!move.typeless) me.used = { ...me.used, [move.id]: (me.used?.[move.id] ?? 0) + 1 };
    if (this.rng() * 100 >= move.accuracy) {
      events.push({ kind: 'miss', side });
      return;
    }

    if (isDamaging(move)) {
      const [hMin, hMax] = move.hits ?? [1, 1];
      const hits = hMin + Math.floor(this.rng() * (hMax - hMin + 1));
      let dealt = 0;
      let done = 0;
      for (let h = 0; h < hits && foe.hp > 0; h++) {
        const crit = this.rng() < (move.highCrit ? FX.highCritChance : FX.critChance);
        const { amount, effect } = calcDamage(me, foe, move, this.rng, crit);
        const real = Math.min(amount, foe.hp);
        foe.hp -= real;
        dealt += real;
        done++;
        const last = h === hits - 1 || foe.hp <= 0;
        events.push({ kind: 'damage', side: foeSide, amount: real, hpAfter: foe.hp, effect, crit, last });
      }
      if (hits > 1) events.push({ kind: 'hits', count: done });

      if (move.drain && dealt > 0) this.changeHp(side, Math.max(1, Math.floor(dealt * FX.drainFraction)), 'drain', events);
      if (move.recoil && dealt > 0) this.changeHp(side, -Math.max(1, Math.floor(dealt * FX.recoilFraction)), 'recoil', events);

      // Efectos secundarios (con su probabilidad). Los de la rival, solo si sigue en pie.
      if (foe.hp > 0 && move.status && !foe.status && this.rng() * 100 < move.status.chance) {
        this.applyStatus(foeSide, move.status.id, events);
      }
      for (const s of move.stats ?? []) {
        const target = s.target === 'self' ? side : foeSide;
        if (this.fighter(target).hp <= 0) continue;
        if (this.rng() * 100 < (s.chance ?? 100)) this.changeStat(target, s.stat, s.stages, events, false);
      }
      this.checkFaint(foeSide, events);
      this.checkFaint(side, events);
      return;
    }

    // Ataques de estado (no hacen daño).
    let didSomething = false;
    if (move.heal) {
      if (me.hp < me.maxHp) {
        this.changeHp(side, Math.max(1, Math.floor(me.maxHp * FX.healFraction)), 'heal', events);
        didSomething = true;
      }
    }
    if (move.status) {
      if (!foe.status) {
        this.applyStatus(foeSide, move.status.id, events);
        didSomething = true;
      }
    }
    for (const s of move.stats ?? []) {
      const target = s.target === 'self' ? side : foeSide;
      if (this.changeStat(target, s.stat, s.stages, events, true)) didSomething = true;
    }
    if (!didSomething && !move.stats) events.push({ kind: 'fail', side });
  }

  private endOfTurn(side: Side, events: BattleEvent[]): void {
    const f = this.fighter(side);
    if (f.hp <= 0) return;
    if (f.status === 'burn') this.changeHp(side, -Math.max(1, Math.floor(f.maxHp * FX.burnFraction)), 'burn', events);
    if (f.status === 'poison') this.changeHp(side, -Math.max(1, Math.floor(f.maxHp * FX.poisonFraction)), 'poison', events);
    this.checkFaint(side, events);
  }

  private changeHp(side: Side, amount: number, reason: HpReason, events: BattleEvent[]): void {
    const f = this.fighter(side);
    const before = f.hp;
    f.hp = Math.max(0, Math.min(f.maxHp, f.hp + amount));
    if (f.hp !== before) events.push({ kind: 'hp', side, amount: f.hp - before, hpAfter: f.hp, reason });
  }

  private applyStatus(side: Side, status: StatusId, events: BattleEvent[]): void {
    const f = this.fighter(side);
    f.status = status;
    if (status === 'sleep') {
      f.sleepTurns = FX.sleepTurnsMin + Math.floor(this.rng() * (FX.sleepTurnsMax - FX.sleepTurnsMin + 1));
    }
    events.push({ kind: 'status', side, status });
  }

  /** Cambia una estadística. `report`: avisar también si ya no puede subir/bajar más. */
  private changeStat(side: Side, stat: StatId, stages: number, events: BattleEvent[], report: boolean): boolean {
    const f = this.fighter(side);
    const next = Math.max(FX.stageMin, Math.min(FX.stageMax, f.stages[stat] + stages));
    const change = next - f.stages[stat];
    f.stages[stat] = next;
    if (change !== 0) events.push({ kind: 'stat', side, stat, change, blocked: false });
    else if (report) events.push({ kind: 'stat', side, stat, change: stages, blocked: true });
    return change !== 0;
  }

  private checkFaint(side: Side, events: BattleEvent[]): void {
    const f = this.fighter(side);
    if (f.hp > 0 || events.some((e) => e.kind === 'faint' && e.side === side)) return;
    if (!this.firstFainted) this.firstFainted = side;
    events.push({ kind: 'faint', side });
  }
}

function other(side: Side): Side {
  return side === 'player' ? 'enemy' : 'player';
}

function canChange(f: Fighter, stat: StatId, stages: number): boolean {
  const s = f.stages[stat];
  return stages > 0 ? s < FX.stageMax : s > FX.stageMin;
}
