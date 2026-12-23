// node tools/run-sim.mjs comprobar-economia
// Tokens, ventas, tienda, medidor de la mítica y eventos, con partidas anteriores incluidas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EVENT_SPOTS, EVENTS, METER, SHOP, TOKENS, saleValue } from '../src/data/economia';
import { byId, drawPack, type Copy } from '../src/data/sobres';
import { encounters } from '../src/data/trigales';
import { ABILITIES, abilityIds } from '../src/data/abilities';
import { readCopy, writeCopy } from '../src/world/copia';
import { doorsOf, doorCells, tiledProps, type ZoneMapData } from '../src/world/zoneMap';
import { addRankPoints, arrive, battleFor, beginFight, buyFrom, buyPack, camp, chooseCard, emptyProfile, eventKey, finishTurn, growth, mythicOdds, openChest, openPack, reward,
  rollEvents, sell, sellValue, shopBlock, startRun, useItem, type Profile, type RunEvent } from '../src/world/partida';

let seed = 5;
const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const iv = (n: number) => ({ hp: n, attack: n, defense: n, speed: n });
const card = (id: string, n = 5, shiny = false): Copy => ({ id, iv: iv(n), shiny });
function fresh(event?: RunEvent): Profile {
  const p = emptyProfile();
  startRun(p, 'pyrewt', [], rng);
  p.run!.events = event ? [event] : [];
  return p;
}
const reopen = (p: Profile) => {
  const copy = readCopy(writeCopy(p));
  assert(typeof copy === 'object', String(copy));
  return copy.profile;
};
/** Gana el combate empezado sin repartir experiencia. */
function win(p: Profile) {
  let result = '';
  while (p.run?.fight) {
    const b = battleFor(p.run, rng);
    arrive(p.run, b);
    b.enemy.hp = 0;
    result = finishTurn(p, b, [], { gains: growth(p.run.team, p.run.active, 0) });
  }
  return result;
}

// ----- Tokens -----
{
  const wilds = Object.keys(encounters).filter((k) => k.includes('/borron_')).length;
  assert.equal(wilds * TOKENS.borron + TOKENS.rival + TOKENS.orden + TOKENS.alfa + TOKENS.jefe, 100);
  let p = fresh();
  beginFight(p, 'Z4/rival', { tipo: 'rival', niveles: '8,9' }, rng);
  assert.equal(win(p), 'map');
  assert.equal(p.tokens, 10, 'una vez por combate, no por criatura');
  p = reopen(p);
  assert.equal(p.tokens, 10);
  beginFight(p, 'Z2/borron_1', { tipo: 'borron', nivel: 5 }, rng);
  p.run!.team[0].fighter.hp = 0;
  assert.equal(finishTurn(p, battleFor(p.run!, rng), [], {}), 'loss');
  assert.equal(p.tokens, 10, 'se conservan al perder');
}

// ----- Venta -----
{
  assert.deepEqual([1, 10].map((n) => saleValue(card('hopkit', n))), [5, 15]);
  assert.equal(saleValue(card('tidlet', 10, true)), 450);
  const p = fresh();
  p.album.copies.hopkit = [card('hopkit')];
  assert.equal(sell(p, 'hopkit', 0), 0, 'la última no');
  p.album.copies.hopkit.push(card('hopkit', 10));
  p.run!.team.push({ ...p.run!.team[0], copy: card('hopkit') });
  assert.equal(sellValue(p, 'hopkit', 0), 0, 'la del equipo no');
  assert.equal(sell(p, 'hopkit', 1), 15);
  assert.equal(sell(p, 'hopkit', 1), 0, 'no se cobra dos veces');
  assert.equal(p.tokens, 15);
}

// ----- Tienda -----
{
  const p = fresh();
  assert.equal(buyPack(p, 'suelto', rng).length, 0, 'sin tokens no');
  p.tokens = 80;
  const meter = p.meter;
  assert.equal(buyPack(p, 'suelto', rng).length, 1);
  assert.equal(p.tokens, 0);
  assert.equal(p.meter, meter, 'las compradas no llenan el medidor');
  assert.equal(buyPack(p, 'suelto', rng).length, 0);
  const q = emptyProfile();
  startRun(q, 'pyrewt', [], rng);
  q.tokens = 1e9;
  assert(shopBlock(q, 'copias') && shopBlock(q, 'iniciales'));
  assert.equal(buyPack(q, 'iniciales', rng).length, 0);
  q.album.copies.leafis = [card('leafis')];
  const got: Record<string, Copy[]> = {};
  q.wins = 1; // ni con Creddie libre sale en la tienda
  for (const s of SHOP) if (!s.locked) for (let i = 0; i < 1500; i++) {
    if (s.id === 'copias') q.album.copies = { pyrewt: [card('pyrewt')], leafis: [card('leafis')] };
    const before = q.tokens;
    const cards = buyPack(q, s.id, rng);
    assert.equal(cards.length, s.cards);
    assert.equal(before - q.tokens, s.price);
    (got[s.id] ??= []).push(...cards);
  }
  for (const list of Object.values(got)) for (const c of list) assert(byId.get(c.id)!.stage === 1 && ['comun', 'rara'].includes(byId.get(c.id)!.rarity));
  assert(got.copias.every((c) => c.id === 'leafis'));
  assert(got.raro.every((c) => byId.get(c.id)!.rarity === 'rara'));
  const shiny = got.shiny.filter((c) => c.shiny).length / got.shiny.length;
  assert(shiny > 0.16 && shiny < 0.24, 'shiny ' + shiny);
}

// ----- Medidor -----
{
  const p = fresh();
  assert.equal(mythicOdds(p), METER.empty);
  p.run!.pending = [card('hopkit'), card('hopkit', 6), card('pyrewt', 6)];
  camp(p, 'Z4b/hoguera');
  assert.equal(p.meter, METER.newCard + METER.repeat, 'Pyrewt no es de este mapa');
  addRankPoints(p, 'hopkit', 2000);
  assert.equal(p.meter, 23 + 10 + 20 + 40);
  addRankPoints(p, 'pyrewt', 2000);
  assert.equal(p.meter, 93);
  beginFight(p, 'Z5b/alfa', { tipo: 'alfa', nivel: 14 }, rng);
  win(p);
  assert.equal(p.meter, 98);
  beginFight(p, 'Z7/creddie', { tipo: 'jefe', nivel: 14 }, rng);
  assert.equal(win(p), 'win');
  assert.equal(p.meter, 108);
  assert.equal(p.tokens, TOKENS.alfa + TOKENS.jefe);

  // Lleno: sube con cada sobre sin mítica y vuelve al conseguirla.
  startRun(p, 'pyrewt', [], rng);
  p.meter = METER.full;
  assert.equal(mythicOdds(p), METER.top);
  openPack(p, 'a', 1, () => 0.9);
  chooseCard(p, 0);
  assert.equal(p.dry, 1);
  assert(mythicOdds(p) > METER.top);
  openPack(p, 'b', 1, () => 0);
  assert.equal(p.run!.pack!.offers[0].id, 'capynap');
  assert.equal(p.dry, 0);
  const share = (mythic: number) => Array.from({ length: 60000 }, () => drawPack(1, rng, false, { mythic })[0].id === 'capynap').filter(Boolean).length / 60000;
  assert(Math.abs(share(METER.top) - METER.top) < 0.002);
}

// ----- Partidas anteriores -----
{
  const p = fresh();
  p.album.copies.hopkit = [card('hopkit'), card('hopkit', 2)];
  p.album.copies.leafis = [card('leafis')];
  p.wins = 3;
  p.ranks.hopkit = 900;
  const raw = JSON.parse(writeCopy(p));
  raw.partida.sales = [card('hopkit', 10), card('tidlet', 10)];
  for (const k of ['tokens', 'meter', 'dry']) delete raw.partida[k];
  delete raw.partida.run.events;
  delete raw.partida.run.items.cura;
  const copy = readCopy(JSON.stringify(raw));
  assert(typeof copy === 'object', String(copy));
  assert.equal(copy.profile.tokens, 60);
  assert.equal(copy.profile.paid, 60);
  assert.equal(copy.profile.meter, 30 + 20 + 3 + 20 + 10 + 20);
  assert.equal(copy.profile.run!.items.cura, 0);
  assert.equal(reopen(copy.profile).tokens, 60, 'no se cobran otra vez');
  for (const change of [(x: any) => x.tokens = -1, (x: any) => x.meter = 1001, (x: any) => x.run.events = [{ kind: 'nada', zone: 'Z3' }], (x: any) => x.run.events = [{ kind: 'raro', zone: 'Z3', species: 'pyrewt' }]]) {
    const bad = JSON.parse(writeCopy(p));
    change(bad.partida);
    console.warn = () => {};
    assert.equal(typeof readCopy(JSON.stringify(bad)), 'string');
  }
}

// ----- Eventos -----
{
  const n = 40000;
  const seen: Record<string, number> = {};
  let two = 0;
  for (let i = 0; i < n; i++) {
    const events = rollEvents(rng);
    assert(events.length === 1 || events.length === 2);
    assert.equal(new Set(events.map((e) => e.zone)).size, events.length);
    assert.equal(new Set(events.map((e) => e.kind)).size, events.length);
    seen[events[0].kind] = (seen[events[0].kind] ?? 0) + 1;
    two += events.length - 1;
  }
  for (const [kind, w] of Object.entries(EVENTS.weights)) assert(Math.abs(seen[kind] / n - w / 100) < 0.02, kind);
  assert(Math.abs(two / n - EVENTS.second) < 0.01);

  const shop: RunEvent = { kind: 'mercader', zone: 'Z4' };
  let p = fresh(shop);
  assert(!buyFrom(p, shop, 'pocion', rng), 'sin tokens no');
  p.tokens = 200;
  assert(buyFrom(p, shop, 'pocion', rng));
  assert(!buyFrom(p, shop, 'pocion', rng), 'una vez por vuelta');
  p = reopen(p);
  assert(!buyFrom(p, shop, 'pocion', rng), 'tampoco al volver a entrar');
  assert(buyFrom(p, shop, 'cura', rng) && buyFrom(p, shop, 'sobre', rng));
  assert.equal(p.tokens, 200 - 15 - 30 - 60);
  p = reopen(p); // con el sobre pagado y sin abrir
  chooseCard(p, 0);
  assert.equal(p.run!.pending.length, 1);
  assert(!buyFrom(p, shop, 'sobre', rng));
  const f = p.run!.team[0].fighter;
  assert(!useItem(p.run!, 'cura', 0), 'sin estado no se gasta');
  f.status = 'burn';
  assert(useItem(p.run!, 'cura', 0) && !f.status && !p.run!.items.cura);

  for (const prize of ['tokens', 'objetos', 'cura', 'sobre'] as const) {
    const e: RunEvent = { kind: 'cofre', zone: 'Z5', prize };
    const q = fresh(e);
    openChest(q, e, rng);
    if (prize === 'sobre') chooseCard(q, 0);
    const got = [q.tokens, q.run!.items.pocion, q.run!.items.revivir, q.run!.items.cura, q.run!.pending.length];
    assert.deepEqual(got, { tokens: [40, 0, 0, 0, 0], objetos: [0, 1, 1, 0, 0], cura: [0, 0, 0, 1, 0], sobre: [0, 0, 0, 0, 1] }[prize]);
    assert.equal(openChest(q, e, rng), '');
    assert.equal(q.tokens, got[0]);
  }

  for (const species of EVENTS.rares) {
    const e: RunEvent = { kind: 'raro', zone: 'Z5', species };
    let q = fresh(e);
    beginFight(q, eventKey(e), { tipo: 'raro', nivel: 10 }, rng);
    q = reopen(q);
    const foe = q.run!.fight!.foes[0];
    assert(foe.data.id === species && foe.rank === 'C' && foe.hp === foe.maxHp && foe.level === 10);
    assert(battleFor(q.run!, rng).enemy.rank === 'C' && ABILITIES[abilityIds(species)[0]!]);
    assert(reward(foe, 'raro') > reward({ ...foe, rank: 'D' }, 'raro'));
    win(q);
    assert.equal(q.tokens, TOKENS.raro);
    assert.equal(q.ranks.pyrewt, 15);
    assert(byId.get(q.run!.pack!.offers[0].id)!.rarity !== 'comun');
    q = reopen(q);
    chooseCard(q, 0);
    beginFight(q, eventKey(e), { tipo: 'raro', nivel: 10 }, rng);
    assert(!q.run!.fight, 'solo una vez');
  }
}

// ----- Los huecos no cortan ningún paso -----
{
  const read = (file: string) => JSON.parse(readFileSync('public/assets/mapa1/' + file, 'utf8'));
  const map: ZoneMapData = read('mapa1.json');
  const { ancho: W, alto: H } = map.tamZona;
  for (const [id, spot] of Object.entries(EVENT_SPOTS)) {
    const zone = read(map.zonas.find((z) => z.id === id)!.archivo);
    const layer = (name: string) => zone.layers.find((l: any) => l.name === name);
    const key = (x: number, y: number) => x + ',' + y;
    const solid = new Set<string>();
    layer('colisiones').data.forEach((t: number, i: number) => { if (t) solid.add(key(i % W, Math.floor(i / W))); });
    const doors = doorsOf(map, id).flatMap((d) => doorCells(d.side, W, H));
    for (const c of doors) solid.delete(key(c.x, c.y));
    const things = layer('objetos').objects.filter((o: any) => tiledProps(o).tipo !== 'puerta')
      .map((o: any) => ({ x: Math.floor((o.x + (o.gid ? o.width / 2 : 0)) / zone.tilewidth), y: Math.floor((o.gid ? o.y - 1 : o.y) / zone.tilewidth) }));
    for (const t of things) solid.add(key(t.x, t.y));
    const reach = (blocked: Set<string>) => {
      const list = [doors[0]];
      const seen = new Set([key(doors[0].x, doors[0].y)]);
      for (const c of list) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [x, y] = [c.x + a, c.y + b];
        if (x < 0 || y < 0 || x >= W || y >= H || blocked.has(key(x, y)) || seen.has(key(x, y))) continue;
        seen.add(key(x, y));
        list.push({ x, y });
      }
      return seen;
    };
    const cells = [0, 1, 2].map((i) => ({ x: spot.x + i, y: spot.y }));
    const free = reach(solid);
    assert(cells.every((c) => free.has(key(c.x, c.y))), id + ': hueco ocupado');
    for (const c of cells) for (const d of [...doors, ...things]) assert(Math.abs(c.x - d.x) + Math.abs(c.y - d.y) > 1, id + ': pegado a una puerta u objeto');
    const after = reach(new Set([...solid, ...cells.map((c) => key(c.x, c.y))]));
    assert.equal(after.size, free.size - 3, id + ': deja casillas aisladas');
    const middle = cells[1];
    assert([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => reach(new Set([...solid, key(middle.x, middle.y)])).has(key(middle.x + a, middle.y + b))));
  }
}
console.log('OK · Tokens, venta, tienda, medidor, eventos, huecos y partidas anteriores.');
