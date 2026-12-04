// Ataques: por ahora cada criatura tiene "Golpe <Tipo>" y "Ataque <Tipo>" de su tipo principal.
import { BATTLE } from './battleConfig';
import type { TypeId } from './types';

export interface MoveData {
  name: string;
  type: TypeId;
  power: number;
  accuracy: number; // en %
}

export function movesForType(type: TypeId): MoveData[] {
  return [BATTLE.moves.basic, BATTLE.moves.strong].map((m) => ({
    name: `${m.namePrefix} ${type}`,
    type,
    power: m.power,
    accuracy: m.accuracy,
  }));
}
