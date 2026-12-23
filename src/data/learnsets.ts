// Qué ataques aprende cada criatura: por nivel y con discos de ataque.
// Los datos están en tres tablas de la carpeta datos/ (se abren con Excel o Google Sheets):
//   aprendizaje.csv           → Criatura · Nivel · Ataque  (una fila por ataque que aprende)
//   discos.csv                → Disco · Ataque  (los discos que existen; no se gastan al usarlos)
//   discos_por_criatura.csv   → Criatura · tipos de disco que puede usar además del suyo
// Si algo está mal escrito, el juego no arranca y dice la tabla, la fila y qué arreglar.
import aprendizajeCsv from '../../datos/aprendizaje.csv?raw';
import discosCsv from '../../datos/discos.csv?raw';
import discosCriaturaCsv from '../../datos/discos_por_criatura.csv?raw';
import { adventure } from './trigales';
import { BATTLE } from './battleConfig';
import { CREATURES, type CreatureData } from './creatures';
import { ALL_MOVES, type MoveData } from './moves';
import { plain, splitCsv } from './movesCsv';
import { TYPES, type TypeId } from './types';

/** Todas las que aprenden ataques por nivel: las del combate de prueba y las de la aventura. */
const LEARNERS: CreatureData[] = [...CREATURES, ...adventure];
/** Pyrewt comparte la tabla de Magmanis. */
const learner = (id: string) => (id === 'pyrewt' ? 'magmanis' : id);

/** Reglas de aprendizaje. */
export const LEARN_RULES = {
  startLevel: 5, // nivel con el que empiezan las criaturas
  maxKnown: BATTLE.movesPerCreature, // ataques que se pueden saber a la vez
  // Al aprender uno nuevo con 4 ya sabidos: el jugador elige cuál olvidar (o no aprenderlo).
  forgetChoice: true,
  discsConsumed: false, // un disco se puede usar todas las veces que se quiera
  // Fera es el tipo «para todos»: cualquier criatura puede usar los discos de este tipo.
  discTypeForAll: 'Fera' as TypeId,
};

export interface LearnEntry {
  level: number;
  moveId: string;
}
export interface Disc {
  id: string; // D01, D02…
  moveId: string;
}

const errors: string[] = [];

function rowsOf(text: string, file: string, columns: string[]): { line: number; cells: string[] }[] {
  if (text.includes('�')) {
    errors.push(`${file}: tiene letras rotas. Guárdala como «CSV UTF-8».`);
    return [];
  }
  const rows = splitCsv(text.replace(/^﻿/, ''));
  const header = rows.shift() ?? [];
  columns.forEach((c, i) => {
    if (!plain(header[i] ?? '').startsWith(c)) errors.push(`${file}: la columna ${i + 1} debería ser «${c}».`);
  });
  return rows.map((cells, i) => ({ line: i + 2, cells: cells.map((c) => c.trim()) }));
}

function findCreature(text: string): CreatureData | undefined {
  return LEARNERS.find((c) => plain(c.name) === plain(text) || c.id === plain(text));
}
function findMove(text: string): MoveData | undefined {
  return ALL_MOVES.find((m) => plain(m.name) === plain(text) || m.id === plain(text));
}

// ----- Por nivel -----
export const LEARNSETS: Record<string, LearnEntry[]> = Object.fromEntries(LEARNERS.map((c) => [c.id, []]));
for (const { line, cells } of rowsOf(aprendizajeCsv, 'aprendizaje.csv', ['criatura', 'nivel', 'ataque'])) {
  const where = `aprendizaje.csv, fila ${line}`;
  const c = findCreature(cells[0]);
  const level = Number(cells[1]);
  const m = findMove(cells[2]);
  if (!c) errors.push(`${where}: no hay ninguna criatura «${cells[0]}».`);
  if (!Number.isInteger(level) || level < 1 || level > 100) errors.push(`${where}: el nivel «${cells[1]}» tiene que ser un número de 1 a 100.`);
  if (!m) errors.push(`${where}: no hay ningún ataque «${cells[2]}» en ataques.csv.`);
  if (c && m && LEARNSETS[c.id].some((e) => e.moveId === m.id)) errors.push(`${where}: ${c.name} ya aprende ${m.name} en otra fila.`);
  if (c && m && Number.isInteger(level)) LEARNSETS[c.id].push({ level, moveId: m.id });
}
for (const c of LEARNERS) {
  LEARNSETS[c.id].sort((a, b) => a.level - b.level); // mismo nivel: se respeta el orden de la tabla
  if (!LEARNSETS[c.id].some((e) => e.level <= LEARN_RULES.startLevel)) {
    errors.push(`aprendizaje.csv: ${c.name} no sabe ningún ataque a nivel ${LEARN_RULES.startLevel} (con el que empieza).`);
  }
}

// ----- Discos -----
export const DISCS: Disc[] = [];
for (const { line, cells } of rowsOf(discosCsv, 'discos.csv', ['disco', 'ataque'])) {
  const where = `discos.csv, fila ${line}`;
  const id = cells[0].toUpperCase();
  const m = findMove(cells[1]);
  if (!/^D\d{2}$/.test(id)) errors.push(`${where}: el disco «${cells[0]}» se escribe D y dos cifras (D01, D12…).`);
  if (DISCS.some((d) => d.id === id)) errors.push(`${where}: el disco ${id} está repetido.`);
  if (!m) errors.push(`${where}: no hay ningún ataque «${cells[1]}» en ataques.csv.`);
  else if (DISCS.some((d) => d.moveId === m.id)) errors.push(`${where}: ya hay otro disco de ${m.name}.`);
  if (m) DISCS.push({ id, moveId: m.id });
}

// ----- Tipos de disco de cada criatura -----
const typeIds = Object.keys(TYPES) as TypeId[];
export const DISC_TYPES: Record<string, TypeId[]> = Object.fromEntries(CREATURES.map((c) => [c.id, [c.type]]));
for (const { line, cells } of rowsOf(discosCriaturaCsv, 'discos_por_criatura.csv', ['criatura', 'tipos'])) {
  const where = `discos_por_criatura.csv, fila ${line}`;
  const c = findCreature(cells[0]);
  if (!c || !DISC_TYPES[c.id]) {
    errors.push(`${where}: no hay ninguna criatura «${cells[0]}».`);
    continue;
  }
  for (const part of (cells[1] ?? '').split(/\s*(?:,|\by\b|\be\b)\s*/i).filter(Boolean)) {
    const t = typeIds.find((x) => plain(x) === plain(part));
    if (!t) errors.push(`${where}: «${part}» no es un tipo. Tipos: ${typeIds.join(', ')}.`);
    else if (!DISC_TYPES[c.id].includes(t)) DISC_TYPES[c.id].push(t);
  }
}

if (errors.length) throw new Error(`Tablas de aprendizaje (carpeta datos/):\n${errors.join('\n')}`);

// ----- Consultas -----

/** Solo novedades del intervalo. Una decisión anterior nunca se deshace al subir nivel. */
export function movesBetween(id: string, before: number, after: number) {
  const entries = LEARNSETS[learner(id)] ?? [];
  return entries.filter(e => before < e.level && e.level <= after).map(e => e.moveId);
}

/** Los ataques que sabe una criatura a un nivel: los últimos 4 aprendidos hasta ese nivel. */
export function knownMovesAt(creatureId: string, level: number): string[] {
  return learnableAt(creatureId, level).slice(-LEARN_RULES.maxKnown);
}

/** Todos los ataques que ha podido aprender hasta un nivel. */
export const learnableAt = (creatureId: string, level: number): string[] =>
  (LEARNSETS[learner(creatureId)] ?? []).filter((e) => e.level <= level).map((e) => e.moveId);

export const discForMove = (moveId: string): Disc | undefined => DISCS.find((d) => d.moveId === moveId);

export function canUseDisc(creatureId: string, disc: Disc): boolean {
  const m = ALL_MOVES.find((x) => x.id === disc.moveId);
  return !!m && (m.type === LEARN_RULES.discTypeForAll || (DISC_TYPES[creatureId] ?? []).includes(m.type));
}

/** Quién aprende un ataque subiendo de nivel (y a qué nivel). */
export function levelLearners(moveId: string): { creature: CreatureData; level: number }[] {
  return LEARNERS.flatMap((c) => LEARNSETS[c.id].filter((e) => e.moveId === moveId).map((e) => ({ creature: c, level: e.level })));
}

/** Quién puede aprender un ataque con su disco (si existe disco de ese ataque). */
export function discLearners(moveId: string): CreatureData[] {
  const d = discForMove(moveId);
  return d ? CREATURES.filter((c) => canUseDisc(c.id, d)) : [];
}
