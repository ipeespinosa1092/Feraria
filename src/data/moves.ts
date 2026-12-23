// Ataques del juego. Los datos están en la tabla datos/ataques.csv: para cambiar un ataque
// se edita su fila allí. Aquí solo se describe qué significa cada dato.
// Los números de cada efecto (cuánto cura, cuánto quema…) están en battleConfig.ts → BATTLE.effects.
import movesCsv from '../../datos/ataques.csv?raw';
import { parseMovesCsv } from './movesCsv';
import type { TypeId } from './types';

export type StatId = 'attack' | 'defense' | 'speed';
export type StatusId = 'burn' | 'poison' | 'paralysis' | 'sleep';

/** Subir o bajar una estadística por escalones (de −3 a +3). */
export interface StatChange {
  target: 'self' | 'foe'; // self = quien ataca, foe = la rival
  stat: StatId;
  stages: number; // +1, +2, −1, −2…
  chance?: number; // % de que pase (si no se pone: 100)
}

export interface MoveData {
  id: string;
  name: string;
  type: TypeId;
  power: number; // 0 = no hace daño (ataque de estado)
  accuracy: number; // en %
  description: string;
  uses: number; // veces que se puede usar en cada combate
  // Efectos (todos opcionales; se pueden combinar):
  status?: { id: StatusId; chance: number }; // provoca un estado a la rival (chance en %)
  stats?: StatChange[];
  heal?: boolean; // cura la mitad de la vida máxima
  drain?: boolean; // recupera la mitad del daño hecho
  recoil?: boolean; // quien ataca recibe 1/4 del daño que hace
  priority?: boolean; // actúa primero aunque sea más lento
  highCrit?: boolean; // golpe crítico fácil
  hits?: [number, number]; // golpea varias veces: entre min y max
  typeless?: boolean; // sin tipo: ni ventaja, ni desventaja, ni extra por ser de su tipo
}

// Los ataques están en la tabla datos/ataques.csv (se abre con Excel o Google Sheets).
const MOVE_LIST: MoveData[] = parseMovesCsv(movesCsv);

export const MOVES: Record<string, MoveData> = Object.fromEntries(MOVE_LIST.map((m) => [m.id, m]));
export const ALL_MOVES: readonly MoveData[] = MOVE_LIST;

export function getMove(id: string): MoveData {
  const m = MOVES[id];
  if (!m) throw new Error(`Ataque desconocido: ${id}`);
  return m;
}

/** Lo que queda cuando no hay usos en ningún ataque. No está en la tabla ni se aprende. */
export const EMERGENCY: MoveData = {
  id: 'golpe-emergencia', name: 'Golpe de emergencia', type: 'Fera', typeless: true, power: 40, accuracy: 100,
  uses: Infinity, recoil: true, description: 'Sin usos en ningún ataque. Quien lo usa recibe rebote.',
};

/** ¿Hace daño? */
export const isDamaging = (m: MoveData): boolean => m.power > 0;
