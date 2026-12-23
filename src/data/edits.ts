// Cambios hechos desde la Enciclopedia del juego (ataques, stats, qué aprende cada criatura, habilidades).
// Capas, de abajo arriba:
//   1. Tablas de datos/ (ataques.csv, aprendizaje.csv…) y creatures.ts.
//   2. datos/cambios.json → cambios ya hechos fijos para todos (Claude pega ahí lo que envía Felipe).
//   3. Lo editado en este aparato (se guarda en el navegador, localStorage).
// Al editar se cambian los datos en memoria al momento (combates incluidos) y se guarda la diferencia.
// Importar este archivo antes que nada (main.ts) para que los cambios se apliquen al arrancar.
import publicados from '../../datos/cambios.json';
import { ABILITIES, CREATURE_ABILITIES } from './abilities';
import { CREATURES } from './creatures';
import { DISC_TYPES, LEARNSETS, type LearnEntry } from './learnsets';
import { MOVES } from './moves';
import { TYPES, type TypeId } from './types';

export type EditKind = 'move' | 'stats' | 'learnset' | 'discTypes' | 'abilities' | 'ability';
type EditMap = Partial<Record<EditKind, Record<string, unknown>>>;

const STORAGE_KEY = 'feraria-ediciones';
export const EXPORT_PREFIX = 'FERARIA-CAMBIOS';
const KINDS: EditKind[] = ['move', 'stats', 'learnset', 'discTypes', 'abilities', 'ability'];
export const KIND_NAMES: Record<EditKind, string> = {
  move: 'Ataque',
  stats: 'Estadísticas',
  learnset: 'Ataques por nivel',
  discTypes: 'Tipos de disco',
  abilities: 'Habilidades de',
  ability: 'Habilidad',
};

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// ----- Leer y escribir el valor «vivo» de cada cosa -----
function getLive(kind: EditKind, id: string): unknown {
  switch (kind) {
    case 'move': {
      const { id: _id, ...rest } = MOVES[id];
      return rest;
    }
    case 'stats':
      return CREATURES.find((c) => c.id === id)!.stats;
    case 'learnset':
      return LEARNSETS[id];
    case 'discTypes':
      return DISC_TYPES[id];
    case 'abilities':
      return CREATURE_ABILITIES[id];
    case 'ability': {
      const { id: _id, ...rest } = ABILITIES[id];
      return rest;
    }
  }
}

function exists(kind: EditKind, id: string): boolean {
  switch (kind) {
    case 'move':
      return !!MOVES[id];
    case 'stats':
      return CREATURES.some((c) => c.id === id);
    case 'learnset':
    case 'discTypes':
      return CREATURES.some((c) => c.id === id);
    case 'abilities':
      return !!CREATURE_ABILITIES[id];
    case 'ability':
      return !!ABILITIES[id];
  }
}

/** Pone un valor (copiado) en los datos vivos, sin cambiar los objetos de sitio. */
function setLive(kind: EditKind, id: string, value: unknown): void {
  const v = clone(value) as never;
  const replaceObj = (target: Record<string, unknown>, keep: string[]) => {
    for (const k of Object.keys(target)) if (!keep.includes(k)) delete target[k];
    Object.assign(target, v);
  };
  const replaceArr = (target: unknown[]) => target.splice(0, target.length, ...(v as unknown[]));
  switch (kind) {
    case 'move':
      // Los cambios guardados antes de que hubiera usos no los traen: se mantienen los del ataque.
      return replaceObj(MOVES[id] as never, (v as { uses?: number }).uses ? ['id'] : ['id', 'uses']);
    case 'stats':
      return void Object.assign(CREATURES.find((c) => c.id === id)!.stats, v);
    case 'learnset':
      replaceArr(LEARNSETS[id]);
      LEARNSETS[id].sort((a, b) => a.level - b.level);
      return;
    case 'discTypes':
      return void replaceArr(DISC_TYPES[id]);
    case 'abilities':
      return void replaceArr(CREATURE_ABILITIES[id]);
    case 'ability':
      return replaceObj(ABILITIES[id] as never, ['id']);
  }
}

/** ¿Es un valor que se puede usar? (los cambios guardados pueden ser de una versión anterior) */
function valid(kind: EditKind, value: unknown): boolean {
  const v = value as Record<string, unknown>;
  switch (kind) {
    case 'move':
      return !!v && typeof v.name === 'string' && (v.type as string) in TYPES && typeof v.power === 'number';
    case 'stats':
      return !!v && ['hp', 'attack', 'defense', 'speed'].every((k) => typeof v[k] === 'number');
    case 'learnset':
      return Array.isArray(value) && (value as LearnEntry[]).every((e) => !!MOVES[e.moveId] && Number.isInteger(e.level));
    case 'discTypes':
      return Array.isArray(value) && (value as string[]).every((t) => t in TYPES);
    case 'abilities':
      return Array.isArray(value) && (value as (string | null)[]).every((a) => a === null || !!ABILITIES[a]);
    case 'ability':
      return !!v && typeof v.name === 'string';
  }
}

// ----- Estado -----
// Valores originales (capa 1), para saber qué ha cambiado y poder deshacer.
const base: Record<EditKind, Record<string, unknown>> = Object.fromEntries(KINDS.map((k) => [k, {}])) as never;
const ids: Record<EditKind, string[]> = {
  move: Object.keys(MOVES),
  stats: CREATURES.map((c) => c.id),
  learnset: CREATURES.map((c) => c.id),
  discTypes: CREATURES.map((c) => c.id),
  abilities: Object.keys(CREATURE_ABILITIES),
  ability: Object.keys(ABILITIES),
};
for (const k of KINDS) for (const id of ids[k]) base[k][id] = clone(getLive(k, id));

let local: EditMap = {};

function applyLayer(layer: EditMap, where: string): void {
  for (const k of KINDS) {
    for (const [id, value] of Object.entries(layer[k] ?? {})) {
      if (!exists(k, id) || !valid(k, value)) {
        console.warn(`Cambio ignorado (${where}): ${k} «${id}» ya no existe o está mal.`);
        continue;
      }
      setLive(k, id, value);
    }
  }
}

// Capa 2: lo publicado para todos; pasa a ser «lo original» de este aparato.
applyLayer(publicados as EditMap, 'datos/cambios.json');
for (const k of KINDS) for (const id of ids[k]) base[k][id] = clone(getLive(k, id));

// Capa 3: lo editado en este aparato.
try {
  local = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
  applyLayer(local, 'este aparato');
} catch {
  local = {}; // sin navegador (herramientas) o guardado roto
}

function save(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(local));
  } catch {
    /* sin navegador */
  }
}

// ----- Para las pantallas -----

/** Guardar lo que se acaba de cambiar en los datos vivos de esa cosa. */
export function commit(kind: EditKind, id: string): void {
  const value = clone(getLive(kind, id));
  if (kind === 'learnset') (value as LearnEntry[]).sort((a, b) => a.level - b.level);
  const map = (local[kind] ??= {});
  if (same(value, base[kind][id])) delete map[id];
  else map[id] = value;
  save();
}

/** Volver a lo original. */
export function revert(kind: EditKind, id: string): void {
  setLive(kind, id, base[kind][id]);
  delete local[kind]?.[id];
  save();
}

export const isEdited = (kind: EditKind, id: string): boolean => !!local[kind] && id in local[kind]!;

/** Lista de lo cambiado en este aparato: [{kind, id}]. */
export function editedList(): { kind: EditKind; id: string }[] {
  return KINDS.flatMap((k) => Object.keys(local[k] ?? {}).map((id) => ({ kind: k, id })));
}

export function revertAll(): void {
  for (const { kind, id } of editedList()) revert(kind, id);
  local = {};
  save();
}

/** Texto para enviar a Claude, que lo pega en datos/cambios.json para que valga para todos. */
export function exportText(): string {
  return `${EXPORT_PREFIX} ${JSON.stringify(local)}`;
}

export const otherTypes = (own: TypeId): TypeId[] => (Object.keys(TYPES) as TypeId[]).filter((t) => t !== own);
