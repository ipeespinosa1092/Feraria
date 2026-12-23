// node tools/run-sim.mjs comprobar-copia
import assert from 'node:assert/strict';
import '../src/data/edits';
import { starters } from '../src/data/trigales';
import { readCopy, writeCopy } from '../src/world/copia';
import { beginFight, camp, chooseCard, emptyProfile, openPack, startRun, type Profile } from '../src/world/partida';
import { playRun, playFight } from './jugador';

console.warn = () => {};
let seed = 77;
const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const plain = (p: Profile): Profile => JSON.parse(JSON.stringify(p));
function same(p: Profile, what: string) {
  const copy = readCopy(writeCopy(p));
  assert(typeof copy === 'object', what + ': ' + copy);
  assert.deepEqual(copy.profile, plain(p), what);
  return copy.profile;
}

// Todos los iniciales y muchas partidas reales, ganadas y perdidas.
let wins = 0;
for (let i = 0; i < 120; i++) {
  const p = emptyProfile();
  for (let k = 0; k < 3; k++) {
    const id = starters[i % 6];
    startRun(p, id, Object.keys(p.album.copies).filter((c) => c !== id).map((c) => p.album.copies[c][0]), rng);
    same(p, 'inicio');
    playRun(p, 'completa', rng, 'directo');
    same(p, 'final');
  }
  wins += p.wins;
}
assert(wins > 0);

// Con un sobre abierto y en mitad de un combate, se puede seguir desde la copia.
let p = emptyProfile();
startRun(p, 'glidelon', [], rng);
openPack(p, 'Z3/sobre', 2, rng);
p = same(p, 'sobre abierto');
chooseCard(p.run!, 1);
camp(p, 'Z4b/hoguera');
p.run!.pos = { x: 3, y: 4, facing: 'left' };
beginFight(p, 'Z4/rival', { tipo: 'rival', niveles: '8,8' }, rng);
p = same(p, 'combate');
playFight(p, rng, 'directo');

// Una copia de la versión 1 se abre con el mismo nivel y la experiencia convertida.
{
  const old = emptyProfile();
  startRun(old, 'glidelon', [], rng);
  delete old.run!.xpScale;
  old.run!.team[0].xp = 3.5;
  const raw = JSON.parse(writeCopy(old));
  raw.version = 1;
  const copy = readCopy(JSON.stringify(raw));
  assert(typeof copy === 'object');
  assert.equal(copy.profile.run!.team[0].xp, 880);
}

// Archivos que no valen: aviso y nunca una partida.
const good = plain(p.starter ? p : emptyProfile());
startRun(good, 'glidelon', [], rng);
const bad = (change: (raw: any) => void) => {
  const raw = JSON.parse(writeCopy(good));
  change(raw);
  assert.equal(typeof readCopy(JSON.stringify(raw)), 'string', change.toString());
};
for (const text of ['', 'hola', 'null', '[]', '{}', writeCopy(good).slice(0, -40)]) assert.equal(typeof readCopy(text), 'string');
bad((r) => r.version = 3);
bad((r) => r.version = 0);
bad((r) => r.fecha = 'ayer');
bad((r) => delete r.partida);
bad((r) => delete r.partida.starter);
bad((r) => r.partida.starter.id = 'inventada');
bad((r) => r.partida.starter.iv.hp = 99);
bad((r) => r.partida.album.copies.glidelon = {});
bad((r) => r.partida.wins = -1);
bad((r) => r.partida.run.zone = 'Z99');
bad((r) => r.partida.run.active = 5);
bad((r) => r.partida.run.team = []);
bad((r) => r.partida.run.team[0].fighter.hp = null);
bad((r) => r.partida.run.team[0].fighter.moves[0].id = 'nada');
bad((r) => r.partida.run.team[0].fighter.data.name = '<img src=x>');
assert.equal(typeof readCopy('\uFEFF' + writeCopy(good)), 'object');
console.log('OK · Copias en cualquier momento de la vuelta y archivos dañados rechazados.');
