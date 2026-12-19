// Tipos de criatura y tabla de eficacias (tabla de 12 tipos aprobada por Felipe el 08-12-2026, docs/REGLAS.md sección 3).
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
  color: number; // color del tipo (sacado de los iconos de public/assets/tipos)
  textColor: string; // color del símbolo sobre ese fondo
  symbol: string; // inicial, solo de reserva si no carga el icono
}

export const TYPES: Record<TypeId, TypeInfo> = {
  Ignis: { id: 'Ignis', color: 0xd35126, textColor: '#ffffff', symbol: 'I' },
  Aqua: { id: 'Aqua', color: 0x2979ce, textColor: '#ffffff', symbol: 'A' },
  Natura: { id: 'Natura', color: 0x4ca14c, textColor: '#ffffff', symbol: 'N' },
  Terra: { id: 'Terra', color: 0x95673f, textColor: '#ffffff', symbol: 'T' },
  Ventus: { id: 'Ventus', color: 0x3acdd3, textColor: '#1f2430', symbol: 'V' },
  Glacies: { id: 'Glacies', color: 0x97dbea, textColor: '#1f2430', symbol: 'G' },
  Fulgur: { id: 'Fulgur', color: 0xf7bc06, textColor: '#1f2430', symbol: 'F' },
  Machina: { id: 'Machina', color: 0x808b9a, textColor: '#ffffff', symbol: 'M' },
  Fortis: { id: 'Fortis', color: 0xe57e1b, textColor: '#ffffff', symbol: 'Fo' },
  Umbra: { id: 'Umbra', color: 0x4d376a, textColor: '#ffffff', symbol: 'U' },
  Lux: { id: 'Lux', color: 0xfbe3ee, textColor: '#1f2430', symbol: 'L' },
  Fera: { id: 'Fera', color: 0xd2bc9b, textColor: '#1f2430', symbol: 'Fe' },
};

/** "X vence a [...]": el ataque de X contra ellos hace ×eficaz; el de ellos contra X, ×resistido. */
const BEATS: Partial<Record<TypeId, TypeId[]>> = {
  Ignis: ['Natura', 'Glacies', 'Umbra'],
  Aqua: ['Ignis', 'Terra'],
  Natura: ['Aqua', 'Machina'],
  Terra: ['Ignis', 'Fulgur', 'Lux'],
  Ventus: ['Terra', 'Fulgur', 'Fortis'],
  Glacies: ['Ventus', 'Natura'],
  Fulgur: ['Aqua', 'Machina'],
  Machina: ['Glacies', 'Ventus'],
  Fortis: ['Umbra', 'Glacies', 'Fera'],
  Umbra: ['Lux', 'Natura'],
  Lux: ['Fortis', 'Machina'],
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
