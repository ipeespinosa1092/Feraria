// Las criaturas disponibles (estadísticas PROVISIONALES).
import type { TypeId } from './types';

export interface CreatureData {
  id: string; // también es el nombre del archivo del sprite (assets/criaturas/<id>.png)
  name: string;
  type: TypeId; // tipo principal
  role: 'Equilibrado' | 'Atacante' | 'Defensivo';
  stats: { hp: number; attack: number; defense: number; speed: number };
  moves: string[]; // ids de moves.ts: 3 de su tipo + 1 de otro
}

export const CREATURES: CreatureData[] = [
  { id: 'creddie', name: 'Creddie', type: 'Fera', role: 'Equilibrado', stats: { hp: 57, attack: 56, defense: 56, speed: 56 }, moves: ['zarpazos', 'carga-salvaje', 'lamer-heridas', 'rodillazo'] },
  { id: 'falkryo', name: 'Falkryo', type: 'Ventus', role: 'Atacante', stats: { hp: 50, attack: 70, defense: 40, speed: 65 }, moves: ['golpe-viento', 'filo-viento', 'picado', 'brasa'] },
  { id: 'glidelon', name: 'Glidelon', type: 'Natura', role: 'Equilibrado', stats: { hp: 57, attack: 56, defense: 56, speed: 56 }, moves: ['raiz-sedienta', 'hoja-afilada', 'polen-dormilon', 'barro-pegajoso'] },
  { id: 'bouldrino', name: 'Bouldrino', type: 'Terra', role: 'Defensivo', stats: { hp: 65, attack: 45, defense: 75, speed: 40 }, moves: ['sacudida', 'barro-pegajoso', 'coraza-roca', 'pincho-espino'] },
  { id: 'axozap', name: 'Axozap', type: 'Aqua', role: 'Equilibrado', stats: { hp: 57, attack: 56, defense: 56, speed: 56 }, moves: ['oleaje', 'torrente', 'manantial', 'aliento-helado'] },
  { id: 'cuprynx', name: 'Cuprynx', type: 'Fulgur', role: 'Atacante', stats: { hp: 50, attack: 70, defense: 40, speed: 65 }, moves: ['relampago', 'calambre', 'fulminar', 'filo-viento'] },
  { id: 'umbrake', name: 'Umbrake', type: 'Umbra', role: 'Atacante', stats: { hp: 50, attack: 70, defense: 40, speed: 65 }, moves: ['mordisco-vampiro', 'nana-oscura', 'abismo', 'rayo-luz'] },
  { id: 'tigrit', name: 'Tigrit', type: 'Fortis', role: 'Atacante', stats: { hp: 50, attack: 70, defense: 40, speed: 65 }, moves: ['rafaga-punos', 'rodillazo', 'tensar-musculos', 'brasa'] },
  { id: 'magmanis', name: 'Magmanis', type: 'Ignis', role: 'Defensivo', stats: { hp: 65, attack: 45, defense: 75, speed: 40 }, moves: ['latigo-lava', 'fogonazo', 'chamuscar', 'raiz-sedienta'] },
];

export function getCreature(id: string): CreatureData {
  const c = CREATURES.find((x) => x.id === id);
  if (!c) throw new Error(`Criatura desconocida: ${id}`);
  return c;
}
