// Jugador automático de las simulaciones: recorre el mapa y decide en combate.
// «Prudente» mira los tipos y cambia de criatura; «directo» solo ataca y releva al caer, como tools/vueltas.ts.
import { readFileSync } from 'node:fs';
import { Battle, calcDamage, usesLeft, type Fighter } from '../src/battle/Battle';
import { isDamaging, type MoveData } from '../src/data/moves';
import { LEARN_RULES } from '../src/data/learnsets';
import { tiledProps, doorsOf, type ZoneMapData } from '../src/world/zoneMap';
import { arrive, battleFor, beginFight, camp, chooseCard, finishTurn, growth, readyToEvolve, reward, openPack, restAtAlpha,
  switchTo, useItem, type Profile, type Props, type Run } from '../src/world/partida';

export type Style = 'prudente' | 'directo';
type Rng = () => number;

const read = (file: string) => JSON.parse(readFileSync('public/assets/mapa1/' + file, 'utf8'));
const map: ZoneMapData = read('mapa1.json');
export const zones = new Map<string, { key: string; p: Props }[]>();
for (const z of map.zonas) {
  const objs = read(z.archivo).layers.find((l: { name: string }) => l.name === 'objetos').objects;
  zones.set(z.id, objs.map((o: never) => ({ key: z.id + '/' + (o as { name: string }).name, p: tiledProps(o) })));
}
export const routes: Record<string, string[]> = {
  corta: 'Z1 Z2 Z3 Z4 Z4b Z4 Z5 Z5e Z5f Z6b Z6 Z6b Z6 Z7'.split(' '),
  casi: 'Z1 Z2 Z3 Z3a Z3 Z3b Z4b Z4 Z5 Z5e Z5f Z5c Z5d Z5c Z5f Z6b Z6 Z6b Z6 Z7'.split(' '),
  completa: 'Z1 Z2 Z3 Z3a Z3 Z3b Z4b Z4 Z5 Z5e Z5f Z5c Z5d Z5c Z5 Z5b Z5 Z5e Z5f Z6b Z6 Z6b Z6 Z7'.split(' '),
};
for (const route of Object.values(routes)) {
  for (const [i, z] of route.entries()) if (i && !doorsOf(map, route[i - 1]).some((d) => d.to === z)) throw Error('Puerta inexistente');
}

/** Daño medio por turno de un ataque, contando fallos y golpes múltiples. */
function expected(me: Fighter, foe: Fighter, m: MoveData): number {
  if (!isDamaging(m)) return 0;
  return calcDamage(me, foe, m, () => 0.5).amount * m.accuracy / 100 * (m.hits ? (m.hits[0] + m.hits[1]) / 2 : 1);
}
const best = (me: Fighter, foe: Fighter) => Math.max(0.1, ...me.moves.map((m) => expected(me, foe, m)));
/** Lo que pega de media el rival, que elige al azar. */
function threat(me: Fighter, foe: Fighter): number {
  const hits = foe.moves.filter(isDamaging);
  return hits.reduce((s, m) => s + expected(foe, me, m), 0) / Math.max(1, hits.length) || 0.1;
}
/** Más de 1: aguanta más turnos de los que necesita para ganar. */
function matchup(me: Fighter, foe: Fighter): number {
  return me.hp / threat(me, foe) / (foe.hp / best(me, foe));
}

function pickMove(me: Fighter, foe: Fighter, style: Style): number {
  const turns = foe.hp / best(me, foe);
  const scores = me.moves.map((m) => {
    if (!usesLeft(me, m)) return -1;
    if (m.heal && me.hp < me.maxHp * 0.36) return me.maxHp * 0.35;
    if (style === 'prudente' && m.status?.id === 'paralysis' && !isDamaging(m) && !foe.status && turns > 3 && me.hp / threat(me, foe) > 2) return Infinity;
    return expected(me, foe, m) * (m.priority ? 1.06 : 1);
  });
  return scores.indexOf(Math.max(...scores));
}

const copyOf = (f: Fighter): Fighter => ({ ...f, stages: { ...f.stages } });
const samples = Number(process.env.ENSAYOS ?? 10);

/** Combate entre dos copias ya hechas, sin volver a crear las criaturas (los ensayos hacen miles). */
const duel = (player: Fighter, enemy: Fighter, rng: Rng): Battle =>
  Object.assign(Object.create(Battle.prototype), { player, enemy, rng, firstFainted: null });

/** Ensaya el resto del combate entrando con «who» (gasta turno si «spend») y lo puntúa: ganar y con cuánta vida. */
function rehearse(r: Run, who: number, spend: boolean, rng: Rng): number {
  let total = 0;
  for (let k = 0; k < samples; k++) {
    const team = r.team.map((m) => copyOf(m.fighter));
    const foes = r.fight!.foes.map(copyOf);
    let active = who;
    let entering = spend;
    for (let turn = 0; turn < 80 && active >= 0 && foes.length; turn++) {
      const b = duel(team[active], foes[0], rng);
      if (entering) b.afterSwitch();
      else b.playTurn(pickMove(b.player, b.enemy, 'prudente'));
      entering = false;
      if (b.enemy.hp <= 0) foes.shift();
      if (b.player.hp <= 0) active = team.findIndex((f) => f.hp > 0);
    }
    const alive = team.filter((f) => f.hp > 0).length / team.length;
    const life = team.reduce((sum, f) => sum + f.hp / f.maxHp, 0) / team.length;
    total += active >= 0 && !foes.length ? 1 + 0.25 * alive + 0.25 * life : 0;
  }
  return total / samples;
}

/** La mejor criatura para seguir. Con ventaja mínima para la actual, que ya acumula experiencia. */
function choose(r: Run, stay: boolean, spend: boolean, rng: Rng): number {
  let top = stay ? r.active : -1;
  let score = stay ? rehearse(r, r.active, false, rng) + 0.05 : -1;
  r.team.forEach(({ fighter: f }, i) => {
    if (i === r.active || f.hp <= 0) return;
    const s = rehearse(r, i, spend, rng);
    if (s > score) [top, score] = [i, s];
  });
  return top;
}

export function playFight(p: Profile, rng: Rng, style: Style) {
  const r = p.run!;
  let swapped: Fighter['data'] | undefined;
  let turns = 0;
  while (p.run && r.fight) {
    if (++turns > 400) throw Error('Combate atascado ' + r.fight.key);
    const foe = r.fight.foes[0];
    let entering = false;
    // Un cambio voluntario por rival como mucho, y solo se lo plantea si va perdiendo el duelo.
    if (style === 'prudente' && swapped !== foe.data && r.team.length > 1 && matchup(r.team[r.active].fighter, foe) < 1.2) {
      const next = choose(r, true, true, rng);
      if (next !== r.active) {
        switchTo(r, next);
        entering = true;
        swapped = foe.data;
      }
    }
    const b = battleFor(r, rng);
    arrive(r, b);
    const events = entering ? b.afterSwitch() : b.playTurn(pickMove(b.player, b.enemy, style));
    const gains = b.winner === 'player' ? growth(r.team, r.active, reward(b.enemy, r.fight.kind)) : undefined;
    for (const g of gains ?? []) g.moves = [...g.moves, ...g.learned].slice(-LEARN_RULES.maxKnown);
    let replacement = r.team.findIndex((m, i) => i !== r.active && m.fighter.hp > 0);
    if (style === 'prudente' && b.player.hp <= 0 && b.enemy.hp > 0 && replacement >= 0) {
      r.fight.foes[0] = b.enemy;
      replacement = choose(r, false, false, rng);
    }
    finishTurn(p, b, events, { gains, replacement, evolve: gains && readyToEvolve(r, gains) });
  }
}

function support(r: Run) {
  for (const [i, m] of r.team.entries()) {
    if (!m.fighter.hp) useItem(r, 'revivir', i);
    else if (m.fighter.hp <= m.fighter.maxHp / 2) useItem(r, 'pocion', i);
  }
  const first = r.team.findIndex((m) => m.fighter.hp > 0);
  if (first >= 0) r.active = first;
}

/** Juega la vuelta empezada. Devuelve el combate donde cayó, o undefined si completó el mapa. */
export function playRun(p: Profile, name: string, rng: Rng, style: Style): string | undefined {
  const r = p.run!;
  const route = routes[name];
  for (const [step, z] of route.entries()) {
    if (route.indexOf(z) !== step) {
      if (z === 'Z6b') camp(p, 'Z6b/hoguera');
      continue;
    }
    r.zone = z;
    restAtAlpha(r);
    for (const { key, p: props } of zones.get(z)!) {
      if (props.tipo === 'sobre') {
        openPack(p, key, props.opciones ? 2 : 1, rng);
        chooseCard(p, Math.max(0, r.pack!.offers.findIndex((c) => !r.team.some((m) => m.copy.id === c.id))));
      }
      if (props.tipo === 'cofre') r.items[props.recompensa as 'pocion' | 'revivir']++;
      if (props.tipo === 'hoguera' && z !== 'Z6b') camp(p, key);
      if (!props.nivel && !props.niveles) continue;
      if (name === 'corta' && !props.obligatorio) continue;
      if (z === 'Z5' && name !== 'completa') continue;
      support(r);
      beginFight(p, key, props, rng);
      // Salvajes y jefes se ven en el mapa. Solo cambia de líder si el suyo lo tiene mal: así no reparte de más la experiencia.
      if (style === 'prudente' && ['borron', 'alfa', 'jefe'].includes(r.fight!.kind)) {
        if (matchup(r.team[r.active].fighter, r.fight!.foes[0]) < 1.5) r.active = choose(r, true, false, rng);
      }
      playFight(p, rng, style);
      if (!p.run) return p.ending === 'win' ? undefined : key;
    }
  }
  throw Error('La ruta no llega al final');
}
