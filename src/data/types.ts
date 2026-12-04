// Tipos de criatura y tabla de eficacias (PROVISIONAL).
// Para cambiar quién vence a quién, edita BEATS / RESISTED_BY_ATTACKER.

export type TypeId =
  | 'Ignis'
  | 'Aqua'
  | 'Natura'
  | 'Terra'
  | 'Ventus'
  | 'Glacies'
  | 'Fulgur'
  | 'Machina'
  | 'Fortis'
  | 'Umbra'
  | 'Lux'
  | 'Fera';

export interface TypeInfo {
  id: TypeId;
  color: number; // color de fondo del chip
  textColor: string; // color del símbolo sobre ese fondo
  symbol: string; // símbolo simple provisional (la inicial)
}

export const TYPES: Record<TypeId, TypeInfo> = {
  Ignis: { id: 'Ignis', color: 0xe4572e, textColor: '#ffffff', symbol: 'I' },
  Aqua: { id: 'Aqua', color: 0x2f7fd8, textColor: '#ffffff', symbol: 'A' },
  Natura: { id: 'Natura', color: 0x4caf50, textColor: '#ffffff', symbol: 'N' },
  Terra: { id: 'Terra', color: 0x9a6b3f, textColor: '#ffffff', symbol: 'T' },
  Ventus: { id: 'Ventus', color: 0x7cc6e8, textColor: '#1f2430', symbol: 'V' },
  Glacies: { id: 'Glacies', color: 0xa8e0f0, textColor: '#1f2430', symbol: 'G' },
  Fulgur: { id: 'Fulgur', color: 0xf2c418, textColor: '#1f2430', symbol: 'F' },
  Machina: { id: 'Machina', color: 0x8a94a3, textColor: '#ffffff', symbol: 'M' },
  Fortis: { id: 'Fortis', color: 0xf08a24, textColor: '#ffffff', symbol: 'Fo' },
  Umbra: { id: 'Umbra', color: 0x4b3869, textColor: '#ffffff', symbol: 'U' },
  Lux: { id: 'Lux', color: 0xf3dc7a, textColor: '#1f2430', symbol: 'L' },
  Fera: { id: 'Fera', color: 0xd9c5a0, textColor: '#1f2430', symbol: 'Fe' },
};

/** "X vence a [...]": el ataque de X contra ellos hace ×eficaz; el de ellos contra X, ×resistido. */
const BEATS: Partial<Record<TypeId, TypeId[]>> = {
  Ignis: ['Natura', 'Glacies'],
  Aqua: ['Ignis', 'Terra'],
  Natura: ['Aqua', 'Machina'],
  Terra: ['Ignis', 'Fulgur'],
  Ventus: ['Terra', 'Fulgur'],
  Glacies: ['Ventus', 'Natura'],
  Fulgur: ['Aqua', 'Machina'],
  Machina: ['Glacies', 'Ventus'],
  Fortis: ['Umbra', 'Fera'],
  Umbra: ['Lux'],
  Lux: ['Fortis'],
};

/** Casos especiales "el ataque de X contra Y hace ×0,5" que no salen de BEATS. */
const RESISTED_BY_ATTACKER: Partial<Record<TypeId, TypeId[]>> = {
  Fera: ['Terra', 'Machina', 'Umbra'],
  Umbra: ['Fera'],
};

export type Effect = 'strong' | 'weak' | 'neutral';

/** Cómo le va a un ataque del tipo `attack` contra una criatura de tipo principal `defender`. */
export function typeEffect(attack: TypeId, defender: TypeId): Effect {
  if (BEATS[attack]?.includes(defender)) return 'strong';
  if (BEATS[defender]?.includes(attack)) return 'weak';
  if (RESISTED_BY_ATTACKER[attack]?.includes(defender)) return 'weak';
  return 'neutral';
}
