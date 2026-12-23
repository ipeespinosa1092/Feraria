// Rangos y habilidades: puntos, transformar, evolución y una prueba por habilidad.
import assert from 'node:assert/strict';
import { ABILITIES, ALL_ABILITIES, abilityIds, ABILITY_CREATURES, CREATURE_ABILITIES } from '../src/data/abilities';
import { Battle, createFighter, effectiveStat, type BattleEvent, type Fighter } from '../src/battle/Battle';
import { MOVES, type MoveData } from '../src/data/moves';
import { RANK_RULES } from '../src/data/ranks';
import { readCopy, writeCopy } from '../src/world/copia';
import { addRankPoints, arrive, battleFor, beginFight, emptyProfile, finishTurn, growth, rankFor, refreshRanks, species, startRun, transform, transformValue, type Profile } from '../src/world/partida';

const iv = { hp: 5, attack: 5, defense: 5, speed: 5 };
const hit = (more: Partial<MoveData> = {}): MoveData =>
  ({ ...Object.values(MOVES)[0], id: 'p', name: 'P', type: 'Umbra', power: 60, accuracy: 100, uses: 99, priority: undefined, highCrit: undefined, hits: undefined, drain: undefined, recoil: undefined, heal: undefined, status: undefined, stats: undefined, ...more } as MoveData);

// ----- Puntos y rango -----
function fresh(): Profile {
  const p = emptyProfile();
  startRun(p, 'pyrewt', [{ id: 'hopkit', iv, shiny: false }], () => 0.5);
  p.album.copies.hopkit = [{ id: 'hopkit', iv, shiny: false }];
  return p;
}
{
  const p = fresh();
  p.ranks.pyrewt = 235;
  beginFight(p, 'Z4/rival', { tipo: 'rival', niveles: '8,9' });
  const r = p.run!;
  const win = () => {
    const b = battleFor(r);
    arrive(r, b);
    b.enemy.hp = 0;
    return finishTurn(p, b, [], { gains: growth(r.team, r.active, 0) });
  };
  assert.equal(win(), 'relay');
  assert.equal(p.ranks.pyrewt, 250);
  assert.equal(p.ranks.hopkit, undefined, 'solo gana puntos la que lucha');
  assert.equal(r.team[0].fighter.rank, 'D', 'la mejora espera al final del combate');
  const before = r.team[0].fighter.maxHp;
  assert.equal(win(), 'map');
  assert.equal(r.team[0].fighter.rank, 'C');
  assert(r.team[0].fighter.maxHp > before);
  assert.deepEqual(p.rose, [{ id: 'pyrewt', from: 'D' }]);
  const saved = readCopy(writeCopy(p));
  assert(typeof saved === 'object' && saved.profile.ranks.pyrewt === 265);
  // Una copia anterior a los rangos se abre en rango D.
  const old = JSON.parse(writeCopy(p));
  delete old.partida.ranks;
  delete old.partida.rose;
  for (const m of old.partida.run.team) delete m.fighter.rank;
  const read = readCopy(JSON.stringify(old));
  assert(typeof read === 'object' && rankFor(read.profile, 'pyrewt') === 'D');
}
{
  const p = fresh();
  p.ranks.pyrewt = 240;
  beginFight(p, 'Z4/rival', { tipo: 'rival', niveles: '8,9' });
  const r = p.run!;
  let b = battleFor(r);
  b.enemy.hp = 0;
  finishTurn(p, b, [], { gains: growth(r.team, 0, 0) });
  for (const m of r.team) m.fighter.hp = 0;
  b = battleFor(r);
  assert.equal(finishTurn(p, b, [], {}), 'loss');
  assert.equal(p.ranks.pyrewt, 255);
  assert.equal(p.rose?.length, 1);
}
{
  const p = fresh();
  p.album.copies.harrowhare = [{ id: 'harrowhare', iv, shiny: false }];
  addRankPoints(p, 'hopkit', RANK_RULES.need.C);
  assert.equal(rankFor(p, 'harrowhare'), 'D');
  addRankPoints(p, 'hopkit', RANK_RULES.need.A - RANK_RULES.need.C);
  assert.equal(rankFor(p, 'harrowhare'), 'B');
  addRankPoints(p, 'hopkit', RANK_RULES.need.S - RANK_RULES.need.A);
  assert.equal(rankFor(p, 'harrowhare'), 'A');
  assert.equal(p.ranks.harrowhare, RANK_RULES.need.A);
  addRankPoints(p, 'harrowhare', 9999);
  assert.equal(rankFor(p, 'harrowhare'), 'S');
  addRankPoints(p, 'hopkit', 10);
  assert.equal(rankFor(p, 'harrowhare'), 'S', 'nunca baja');
  assert.equal(rankFor(p, 'pyrewt'), 'D');
}
{
  const p = fresh();
  assert.equal(transform(p, 'hopkit', 0), 0, 'la última copia no');
  p.album.copies.hopkit.push({ id: 'hopkit', iv: { ...iv, hp: 9 }, shiny: false });
  assert.equal(transformValue(p, 'hopkit', 0), 0, 'la del equipo no');
  assert.equal(transform(p, 'hopkit', 1), RANK_RULES.card.comun);
  assert.equal(p.album.copies.hopkit.length, 1);
  assert.equal(p.ranks.hopkit, 100);
  refreshRanks(p);
}
console.log('OK · Puntos, subida, derrota, evolución, transformar y partidas anteriores.');

// ----- Habilidades -----
for (const c of ABILITY_CREATURES) assert(CREATURE_ABILITIES[c.id].every(Boolean), 'faltan habilidades de ' + c.id);
assert.equal(ALL_ABILITIES.length, 36);
assert.equal(abilityIds('pyrewt').length, 4);

const tested = new Set<string>();
type Setup = { on?: 'player' | 'enemy'; mine?: MoveData; theirs?: MoveData; rng?: () => number; prep?: (b: Battle) => void };
/** Mismo turno con la habilidad y sin ella. */
function duel(id: string, s: Setup) {
  tested.add(id);
  return [true, false].map((with_) => {
    const base = { ...species('leafis'), type: 'Lux', stats: { hp: 50, attack: 50, defense: 50, speed: 50 } };
    const data = { ...base, id: 'prueba' } as Fighter['data'];
    CREATURE_ABILITIES.prueba = [id, null, null, null];
    const b = new Battle({ ...data, id: 'leafis' }, { ...data, id: 'leafis' }, s.rng ?? (() => 0.5), { player: iv, enemy: iv });
    for (const side of ['player', 'enemy'] as const) {
      const f = b.fighter(side);
      Object.assign(f, createFighter({ ...data, id: 'leafis' }, 15, iv));
      f.data = { ...f.data, id: side === (s.on ?? 'player') && with_ ? 'prueba' : 'leafis' };
      f.rank = f.data.id === 'prueba' ? 'C' : 'D';
      f.moves = [side === 'player' ? s.mine ?? hit() : s.theirs ?? hit()];
    }
    b.player.data = { ...b.player.data, stats: { ...b.player.data.stats, speed: 60 } };
    s.prep?.(b);
    const entry = b.enter();
    const events = b.playTurn(0, 0);
    return { b, entry, events, all: [...entry, ...events] };
  });
}
const damage = (ev: BattleEvent[], side: string) => ev.reduce((n, e) => n + (e.kind === 'damage' && e.side === side ? e.amount : 0), 0);
const told = (ev: BattleEvent[], id: string) => ev.some((e) => e.kind === 'ability' && e.ability === ABILITIES[id]);

/** El daño cambia más o menos en esa proporción. */
function ratio(id: string, want: number, s: Setup) {
  s.mine = { ...(s.mine ?? hit()), power: 300 }; // con daños grandes el redondeo no cuenta
  const [a, z] = duel(id, s);
  const victim = (s.on ?? 'player') === 'player' ? 'enemy' : s.on === 'enemy' ? 'enemy' : 'player';
  const got = damage(a.events, victim) / damage(z.events, victim);
  assert(Math.abs(got - want) < 0.06, `${id}: ${got} en vez de ${want}`);
  assert(told(a.all, id), id + ' no avisa');
  assert(!told(z.all, id));
}
const tough = (b: Battle) => { for (const f of [b.player, b.enemy]) f.maxHp = f.hp = 999; };
const status = (id: string, chance = 100) => hit({ power: 0, status: { id, chance } as never });

ratio('piel-dura', 0.9, { on: 'enemy', prep: tough });
ratio('afinidad', 1.1, { mine: hit({ type: 'Lux' }), prep: tough });
ratio('coraje', 1.3, { prep: (b) => { tough(b); b.player.hp = 300; } });
ratio('instinto', 1.2, { mine: hit({ type: 'Fera' }), prep: tough });
ratio('corazon-salvaje', 1.3, { mine: hit({ type: 'Fera' }), prep: tough });
ratio('punos-de-hierro', 1.2, { mine: hit({ type: 'Fortis' }), prep: tough });
ratio('eclipse', 1.5, { prep: (b) => { tough(b); b.enemy.hp = 400; } });
ratio('carrerilla', 1.2, { prep: tough });
ratio('saqueo', 1.25, { prep: (b) => { tough(b); b.enemy.stages.defense = -1; } });
ratio('pachorra', 0.8, { on: 'enemy', prep: tough });
ratio('al-acecho', 1.5, { prep: tough });
{
  // Cimientos: muy eficaz ×0,85 y Defensa intocable.
  const strong = (b: Battle) => { tough(b); b.enemy.data = { ...b.enemy.data, type: 'Natura' }; };
  ratio('cimientos', 0.85, { on: 'enemy', mine: hit({ type: 'Ignis' }), prep: strong });
  const [a, z] = duel('cimientos', { on: 'enemy', mine: hit({ power: 0, stats: [{ target: 'foe', stat: 'defense', stages: -1 }] as never }) });
  assert.equal(a.b.enemy.stages.defense, 0);
  assert.equal(z.b.enemy.stages.defense, -1);
}
{
  const [a, z] = duel('garra-afilada', { rng: () => 0.1, prep: tough });
  assert(damage(a.events, 'enemy') > damage(z.events, 'enemy') * 1.3 && told(a.all, 'garra-afilada'));
}
{
  const slow = (b: Battle) => { tough(b); b.player.data = { ...b.player.data, stats: { ...b.player.data.stats, speed: 10 } }; };
  const first = (ev: BattleEvent[]) => { const e = ev.find((x) => x.kind === 'use'); return e && 'side' in e && e.side; };
  const [a, z] = duel('primer-paso', { prep: slow });
  assert.equal(first(a.events), 'player');
  assert.equal(first(z.events), 'enemy');
  assert.equal(first(a.b.playTurn(0, 0)), 'enemy', 'solo el primer turno');
}
for (const [id, part] of [['regeneracion', 16], ['fotosintesis', 10]] as const) {
  const half = (b: Battle) => { b.player.maxHp = 160; b.player.hp = 80; };
  const idle = hit({ power: 0, stats: [{ target: 'self', stat: 'speed', stages: 1 }] as never });
  const [a, z] = duel(id, { mine: idle, theirs: idle, prep: half });
  assert.equal(a.b.player.hp - z.b.player.hp, 160 / part);
}
{
  const [a, z] = duel('tenacidad', { on: 'enemy', mine: hit({ power: 900 }) });
  assert.equal(a.b.enemy.hp, 1);
  assert.equal(z.b.enemy.hp, 0);
  a.b.enemy.hp = a.b.enemy.maxHp;
  a.b.player.hp = a.b.player.maxHp = 999;
  a.b.playTurn(0, 0);
  assert.equal(a.b.enemy.hp, 0, 'una vez por combate');
}
{
  const [a, z] = duel('intimidar', {});
  assert.equal(a.b.enemy.stages.attack, -1);
  assert.equal(z.b.enemy.stages.attack, 0);
  assert.equal(a.b.enter().length, 0, 'no se repite con la misma rival');
}
{
  const [a] = duel('tormenta-glacial', {});
  assert.equal(a.b.enemy.stages.speed, -1);
  assert.equal(a.b.player.stages.speed, 1);
  a.b.enemy.memo = undefined; // otra rival
  a.b.enter();
  assert.equal(a.b.player.stages.speed, 1, 'lo suyo, una vez por combate');
  assert.equal(a.b.enemy.stages.speed, -2);
}
for (const [id, st] of [['mente-clara', 'sleep'], ['sangre-caliente', 'burn'], ['antidoto', 'poison']]) {
  const [a, z] = duel(id, { on: 'enemy', mine: status(st) });
  assert.equal(a.b.enemy.status, null, id);
  assert.equal(z.b.enemy.status, st);
  assert(told(a.all, id) && !a.events.some((e) => e.kind === 'fail'));
}
{
  const [a, z] = duel('cuerpo-sano', { on: 'enemy', mine: hit({ power: 0, stats: [{ target: 'foe', stat: 'attack', stages: -1 }] as never }) });
  assert.equal(a.b.enemy.stages.attack, 0);
  assert.equal(z.b.enemy.stages.attack, -1);
}
{
  const [a, z] = duel('viento-de-cola', {});
  assert(Math.abs(effectiveStat(a.b.player, 'speed') / effectiveStat(z.b.player, 'speed') - 1.2) < 1e-9);
}
for (const [id, st] of [['piel-electrica', 'paralysis'], ['nucleo-de-magma', 'burn']]) {
  const [a, z] = duel(id, { on: 'enemy', prep: tough, rng: () => 0.1 });
  assert.equal(a.b.player.status, st);
  assert.equal(z.b.player.status, null);
}
{
  const [a, z] = duel('absorber-agua', { on: 'enemy', mine: hit({ type: 'Aqua' }), prep: (b) => { b.enemy.maxHp = 100; b.enemy.hp = 40; } });
  assert.equal(a.b.enemy.hp, 65);
  assert(z.b.enemy.hp < 40);
}
{
  const [a, z] = duel('sombra', { on: 'enemy', rng: () => 0.95 });
  assert.equal(damage(a.events, 'enemy'), 0);
  assert(damage(z.events, 'enemy') > 0);
}
{
  const [a, z] = duel('pluma-helada', { mine: hit({ type: 'Ventus' }), prep: tough, rng: () => 0.1 });
  assert.equal(a.b.enemy.stages.speed, -1);
  assert.equal(z.b.enemy.stages.speed, 0);
}
{
  const [a, z] = duel('selva-viva', { mine: hit({ type: 'Natura' }), prep: (b) => { tough(b); b.player.hp = 500; } });
  assert.equal(a.b.player.hp - z.b.player.hp, Math.floor(damage(a.events, 'enemy') / 4));
}
{
  const [a, z] = duel('montana', { on: 'enemy', mine: hit({ power: 900 }) });
  assert.equal(a.b.enemy.hp, a.b.enemy.maxHp - Math.floor(a.b.enemy.maxHp / 2));
  assert.equal(z.b.enemy.hp, 0);
}
{
  const [a, z] = duel('marea', { mine: hit({ type: 'Aqua' }), prep: tough });
  assert.equal(a.b.player.stages.speed, 1);
  assert.equal(z.b.player.stages.speed, 0);
}
{
  const [a, z] = duel('tormenta-electrica', { mine: hit({ type: 'Fulgur', accuracy: 30, status: { id: 'paralysis', chance: 30 } as never }), prep: tough });
  assert.equal(a.b.enemy.status, 'paralysis');
  assert.equal(damage(z.events, 'enemy'), 0);
}
{
  const [a] = duel('furia-felina', { mine: hit({ hits: [3, 3], power: 5 }), prep: tough });
  assert.equal(a.b.player.stages.attack, 1, 'una vez por ataque');
  for (let i = 0; i < 3; i++) a.b.playTurn(0, 0);
  assert.equal(a.b.player.stages.attack, 2);
}
{
  const [a, z] = duel('gallito', { mine: hit({ power: 900 }) });
  assert.equal(a.b.player.stages.attack, 1);
  assert.equal(z.b.player.stages.attack, 0);
}
{
  const [a, z] = duel('cosecha', { mine: hit({ power: 900 }), prep: (b) => { b.player.maxHp = 100; b.player.hp = 40; } });
  assert.equal(a.b.player.hp, 60);
  assert.equal(z.b.player.hp, 40);
}
{
  // En rango D no hay habilidades; en S, las cuatro.
  const b = new Battle(species('hopkit'), species('sheafy'), () => 0.5);
  assert.equal(b.enter().length, 0);
}
assert.deepEqual(ALL_ABILITIES.map((a) => a.id).filter((id) => !tested.has(id)), []);
console.log('OK · Las 36 habilidades hacen lo que dicen y avisan.');
