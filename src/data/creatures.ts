// Las criaturas disponibles (estadísticas PROVISIONALES).
// Qué ataques aprende cada una (por nivel y con discos) está en datos/aprendizaje.csv → learnsets.ts.
import type { TypeId } from './types';

export interface CreatureData {
  id: string; // también es el nombre del archivo del sprite (assets/criaturas/<id>.png)
  name: string;
  type: TypeId; // tipo principal
  role: 'Equilibrado' | 'Atacante' | 'Defensivo';
  stats: { hp: number; attack: number; defense: number; speed: number };
}

export const CREATURES: CreatureData[] = [
  { id: 'creddie', name: 'Creddie', type: 'Fera', role: 'Equilibrado', stats: { hp: 57, attack: 56, defense: 56, speed: 56 } },
  { id: 'falkryo', name: 'Falkryo', type: 'Ventus', role: 'Atacante', stats: { hp: 50, attack: 70, defense: 40, speed: 65 } },
  { id: 'glidelon', name: 'Glidelon', type: 'Natura', role: 'Equilibrado', stats: { hp: 57, attack: 56, defense: 56, speed: 56 } },
  { id: 'bouldrino', name: 'Bouldrino', type: 'Terra', role: 'Defensivo', stats: { hp: 65, attack: 45, defense: 75, speed: 40 } },
  { id: 'axozap', name: 'Axozap', type: 'Aqua', role: 'Equilibrado', stats: { hp: 57, attack: 56, defense: 56, speed: 56 } },
  { id: 'cuprynx', name: 'Cuprynx', type: 'Fulgur', role: 'Atacante', stats: { hp: 50, attack: 70, defense: 40, speed: 65 } },
  { id: 'umbrake', name: 'Umbrake', type: 'Umbra', role: 'Atacante', stats: { hp: 50, attack: 70, defense: 40, speed: 65 } },
  { id: 'tigrit', name: 'Tigrit', type: 'Fortis', role: 'Atacante', stats: { hp: 50, attack: 70, defense: 40, speed: 65 } },
  { id: 'magmanis', name: 'Magmanis', type: 'Ignis', role: 'Defensivo', stats: { hp: 65, attack: 45, defense: 75, speed: 40 } },
];

/** Suma de las 4 estadísticas base. Regla: todas las criaturas suman lo mismo (225), repartido según su papel. */
export const STAT_TOTAL = 225;
export const statTotal = (c: CreatureData): number => c.stats.hp + c.stats.attack + c.stats.defense + c.stats.speed;

export function getCreature(id: string): CreatureData {
  const c = CREATURES.find((x) => x.id === id);
  if (!c) throw new Error(`Criatura desconocida: ${id}`);
  return c;
}
