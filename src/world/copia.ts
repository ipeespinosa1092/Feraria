// Copia de seguridad de la aventura: se escribe como texto y se comprueba entera antes de usarla.
import mapa from '../../public/assets/mapa1/mapa1.json';
import { getMove } from '../data/moves';
import { evolutions, squadLimit } from '../data/trigales';
import { species, upgrade, type Encounter, type Profile, type Run } from './partida';
import type { Fighter } from '../battle/Battle';
import type { Copy } from '../data/sobres';
import { RANKS } from '../data/abilities';
import { EVENTS, EVENT_SPOTS, METER } from '../data/economia';

const brand = 'feraria-aventura';
/** Subir este número si cambia la forma del guardado y añadir la conversión en readCopy. */
export const copyVersion = 2; // 2: ataques con usos y experiencia según el rival
export type Backup = { profile: Profile; date: string };

export function writeCopy(profile: Profile, date = new Date().toISOString()): string {
  return JSON.stringify({ juego: brand, version: copyVersion, fecha: date, partida: profile });
}

function need(ok: unknown, what: string): asserts ok {
  if (!ok) throw Error('Copia incorrecta: ' + what);
}
const isObject = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;
const positive = (v: unknown) => Number.isFinite(v) && (v as number) > 0;
const texts = (v: unknown) => Array.isArray(v) && v.every((t) => typeof t === 'string');
const stats = ['hp', 'attack', 'defense', 'speed'] as const;

function checkIvs(iv: Copy['iv']) {
  need(isObject(iv) && stats.every((s) => Number.isInteger(iv[s]) && iv[s] >= 1 && iv[s] <= 10), 'valores individuales');
}

function checkCopy(c: Copy) {
  need(isObject(c) && typeof c.id === 'string', 'carta');
  species(c.id); // da error si no existe
  checkIvs(c.iv);
  need(typeof c.shiny === 'boolean' && (c.level === undefined || count(c.level)) && (c.evolved === undefined || c.evolved === true), 'carta ' + c.id);
}

function checkFighter(f: Fighter) {
  need(isObject(f) && isObject(f.data) && isObject(f.data.stats), 'criatura');
  species(f.data.id);
  need(stats.every((s) => positive(f.data.stats[s])) && typeof f.data.name === 'string', 'estadísticas');
  checkIvs(f.ivs);
  need(count(f.level) && f.level >= 1 && positive(f.maxHp) && Number.isFinite(f.hp) && f.hp >= 0 && f.hp <= f.maxHp, 'vida');
  need(Array.isArray(f.moves) && f.moves.length > 0 && f.moves.length <= 4, 'ataques');
  for (const m of f.moves) getMove(m.id);
  need(isObject(f.stages) && (['attack', 'defense', 'speed'] as const).every((s) => Number.isInteger(f.stages[s]) && Math.abs(f.stages[s]) <= 3), 'escalones');
  need(f.status === null || ['burn', 'poison', 'paralysis', 'sleep'].includes(f.status), 'estado');
  need(count(f.sleepTurns), 'sueño');
  need(f.rank === undefined || RANKS.includes(f.rank), 'rango');
  need(f.memo === undefined || isObject(f.memo) && texts(f.memo.met) && texts(f.memo.once), 'habilidades');
  need(f.used === undefined || isObject(f.used) && Object.values(f.used).every(count), 'usos');
}

function checkFight(f: Encounter) {
  need(isObject(f) && typeof f.key === 'string' && typeof f.kind === 'string' && count(f.turn), 'combate');
  need(Array.isArray(f.foes) && f.foes.length > 0, 'rivales');
  f.foes.forEach(checkFighter);
}

function checkRun(r: Run) {
  const known = (id: string) => mapa.zonas.some((z) => z.id === id);
  need(isObject(r) && known(r.zone) && texts(r.done) && texts(r.visited), 'vuelta');
  need(r.entry === undefined || typeof r.entry === 'string', 'entrada');
  need(r.pos === undefined || isObject(r.pos) && count(r.pos.x) && count(r.pos.y) && ['up', 'down', 'left', 'right'].includes(r.pos.facing), 'posición');
  need(Array.isArray(r.team) && r.team.length > 0 && r.team.length <= squadLimit, 'equipo');
  for (const m of r.team) {
    need(isObject(m) && Number.isFinite(m.xp) && m.xp >= 0, 'experiencia');
    need(m.later === undefined || m.later === true, 'evolución aplazada');
    checkCopy(m.copy);
    checkFighter(m.fighter);
  }
  need(count(r.active) && r.active < r.team.length, 'líder');
  need(Array.isArray(r.pending) && isObject(r.items) && count(r.items.pocion) && count(r.items.revivir) && (r.items.cura === undefined || count(r.items.cura)), 'mochila');
  if (r.events !== undefined) {
    need(Array.isArray(r.events), 'eventos');
    for (const e of r.events) {
      need(isObject(e) && e.kind in EVENTS.weights && e.zone in EVENT_SPOTS, 'evento');
      if (e.kind === 'raro') need(EVENTS.rares.includes(e.species!), 'criatura rara');
      if (e.kind === 'cofre') need(['tokens', 'objetos', 'cura', 'sobre'].includes(e.prize!), 'cofre especial');
    }
  }
  r.pending.forEach(checkCopy);
  if (r.pack) {
    need(isObject(r.pack) && typeof r.pack.key === 'string' && Array.isArray(r.pack.offers) && r.pack.offers.length > 0 && r.pack.offers.length === r.pack.size, 'sobre');
    r.pack.offers.forEach(checkCopy);
  }
  if (r.wildIds) {
    need(isObject(r.wildIds), 'salvajes');
    Object.values(r.wildIds).forEach(species);
  }
  need(r.xpScale === undefined || r.xpScale === 2, 'escala de experiencia');
  need(r.notice === undefined || typeof r.notice === 'string', 'aviso');
  if (r.fight) checkFight(r.fight);
}

function checkProfile(p: Profile) {
  need(isObject(p) && isObject(p.album) && isObject(p.album.copies) && texts(p.album.seen), 'álbum');
  p.album.seen.forEach(species);
  need(Array.isArray(p.album.offer) && Array.isArray(p.sales), 'cartas apartadas');
  [...p.album.offer, ...p.sales].forEach(checkCopy);
  for (const [id, list] of Object.entries(p.album.copies)) {
    need(Array.isArray(list), 'copias');
    for (const c of list) {
      checkCopy(c);
      need(c.id === id, 'copias de ' + id);
    }
  }
  need(p.starter, 'falta el inicial');
  checkCopy(p.starter);
  need(p.album.copies[p.starter.id]?.length, 'carta del inicial');
  need(count(p.wins) && count(p.secured) && count(p.lost), 'victorias');
  need(p.ending === undefined || p.ending === 'win' || p.ending === 'loss', 'final');
  if (p.ranks !== undefined) { // las copias anteriores a los rangos no lo traen
    need(isObject(p.ranks) && Object.values(p.ranks).every(count), 'puntos de rango');
    Object.keys(p.ranks).forEach(species);
  }
  // Las copias anteriores a los tokens no traen nada de esto.
  need([p.tokens, p.meter, p.dry, p.paid].every((n) => n === undefined || count(n)) && !(p.meter > METER.full), 'tokens');
  if (p.rose) {
    need(Array.isArray(p.rose) && p.rose.every((r) => RANKS.includes(r.from)), 'subidas de rango');
    p.rose.forEach((r) => species(r.id));
  }
  if (p.evolving) {
    need(Array.isArray(p.evolving) && p.evolving.every((c) => evolutions[c.id]), 'evoluciones');
    p.evolving.forEach(checkCopy);
  }
  if (p.run) checkRun(p.run);
}

/** Devuelve la copia, o el aviso para el jugador si no se puede usar. */
export function readCopy(text: string): Backup | string {
  try {
    const raw = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (raw?.juego !== brand) return 'Este archivo no es una copia de Feraria.';
    if (raw.version > copyVersion) return 'La copia es de una versión más nueva del juego. Actualiza la página y vuelve a probar.';
    need((raw.version === 1 || raw.version === copyVersion) && typeof raw.fecha === 'string' && !Number.isNaN(Date.parse(raw.fecha)), 'cabecera');
    // Los menús escriben algunos textos de la partida como página: aquí nunca hay etiquetas.
    need(!/[<>]/.test(JSON.stringify(raw.partida)), 'texto');
    checkProfile(raw.partida);
    return { profile: upgrade(raw.partida), date: raw.fecha };
  } catch (e) {
    console.warn(e);
    return 'El archivo está dañado o incompleto.';
  }
}
