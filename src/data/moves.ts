// Pool de ataques: 6 por cada uno de los 12 tipos (72 en total).
// Aquí solo hay datos: para cambiar un ataque se edita su línea, sin tocar la lógica.
// Los números de cada efecto (cuánto cura, cuánto quema…) están en battleConfig.ts → BATTLE.effects.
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
  // Efectos (todos opcionales; se pueden combinar):
  status?: { id: StatusId; chance: number }; // provoca un estado a la rival (chance en %)
  stats?: StatChange[];
  heal?: boolean; // cura la mitad de la vida máxima
  drain?: boolean; // recupera la mitad del daño hecho
  recoil?: boolean; // quien ataca recibe 1/4 del daño que hace
  priority?: boolean; // actúa primero aunque sea más lento
  highCrit?: boolean; // golpe crítico fácil
  hits?: [number, number]; // golpea varias veces: entre min y max
}

const MOVE_LIST: MoveData[] = [
  // ---------- Ignis ----------
  { id: 'brasa', name: 'Brasa', type: 'Ignis', power: 40, accuracy: 100, status: { id: 'burn', chance: 10 }, description: 'Una brasa pequeña. Puede quemar (10 %).' },
  { id: 'latigo-lava', name: 'Látigo de lava', type: 'Ignis', power: 65, accuracy: 95, highCrit: true, description: 'Latigazo de roca fundida. Crítico fácil.' },
  { id: 'fogonazo', name: 'Fogonazo', type: 'Ignis', power: 90, accuracy: 85, status: { id: 'burn', chance: 20 }, description: 'Llama enorme. Puede quemar (20 %).' },
  { id: 'embestida-ardiente', name: 'Embestida ardiente', type: 'Ignis', power: 120, accuracy: 90, recoil: true, description: 'Carga envuelta en fuego. Quien la usa recibe rebote.' },
  { id: 'chamuscar', name: 'Chamuscar', type: 'Ignis', power: 0, accuracy: 85, status: { id: 'burn', chance: 100 }, description: 'Llamitas que se pegan. Quema a la rival.' },
  { id: 'avivar', name: 'Avivar', type: 'Ignis', power: 0, accuracy: 100, stats: [{ target: 'self', stat: 'attack', stages: 1 }, { target: 'self', stat: 'speed', stages: 1 }], description: 'Aviva su fuego interior. Sube Ataque y Velocidad.' },

  // ---------- Aqua ----------
  { id: 'chorro-rapido', name: 'Chorro rápido', type: 'Aqua', power: 40, accuracy: 100, priority: true, description: 'Chorro a presión. Ataca primero.' },
  { id: 'rafaga-burbujas', name: 'Ráfaga de burbujas', type: 'Aqua', power: 20, accuracy: 90, hits: [2, 3], description: 'Golpea 2 o 3 veces.' },
  { id: 'oleaje', name: 'Oleaje', type: 'Aqua', power: 65, accuracy: 100, stats: [{ target: 'foe', stat: 'speed', stages: -1, chance: 20 }], description: 'Ola que arrastra. Puede bajar la Velocidad (20 %).' },
  { id: 'torrente', name: 'Torrente', type: 'Aqua', power: 95, accuracy: 85, description: 'Agua con muchísima fuerza.' },
  { id: 'tromba', name: 'Tromba', type: 'Aqua', power: 110, accuracy: 75, description: 'Tromba de agua. Muy fuerte, pero falla a menudo.' },
  { id: 'manantial', name: 'Manantial', type: 'Aqua', power: 0, accuracy: 100, heal: true, description: 'Agua fresca que cura la mitad de la vida.' },

  // ---------- Natura ----------
  { id: 'pincho-espino', name: 'Pincho de espino', type: 'Natura', power: 45, accuracy: 100, status: { id: 'poison', chance: 30 }, description: 'Espina venenosa. Puede envenenar (30 %).' },
  { id: 'hoja-afilada', name: 'Hoja afilada', type: 'Natura', power: 55, accuracy: 95, highCrit: true, description: 'Hoja como una cuchilla. Crítico fácil.' },
  { id: 'raiz-sedienta', name: 'Raíz sedienta', type: 'Natura', power: 60, accuracy: 100, drain: true, description: 'Raíces que chupan energía. Recupera la mitad del daño.' },
  { id: 'golpe-tronco', name: 'Golpe de tronco', type: 'Natura', power: 100, accuracy: 85, description: 'Un tronco entero contra la rival.' },
  { id: 'polen-dormilon', name: 'Polen dormilón', type: 'Natura', power: 0, accuracy: 70, status: { id: 'sleep', chance: 100 }, description: 'Polen que da sueño. Duerme a la rival.' },
  { id: 'brotar', name: 'Brotar', type: 'Natura', power: 0, accuracy: 100, heal: true, description: 'Le salen hojas nuevas. Cura la mitad de la vida.' },

  // ---------- Terra ----------
  { id: 'pedrada', name: 'Pedrada', type: 'Terra', power: 40, accuracy: 100, description: 'Lanza una piedra.' },
  { id: 'lluvia-guijarros', name: 'Lluvia de guijarros', type: 'Terra', power: 20, accuracy: 90, hits: [2, 3], description: 'Golpea 2 o 3 veces.' },
  { id: 'barro-pegajoso', name: 'Barro pegajoso', type: 'Terra', power: 50, accuracy: 95, stats: [{ target: 'foe', stat: 'speed', stages: -1 }], description: 'Barro que frena. Baja la Velocidad de la rival.' },
  { id: 'sacudida', name: 'Sacudida', type: 'Terra', power: 90, accuracy: 90, description: 'El suelo tiembla con fuerza.' },
  { id: 'derrumbe', name: 'Derrumbe', type: 'Terra', power: 120, accuracy: 75, description: 'Cae medio monte. Muy fuerte, pero falla a menudo.' },
  { id: 'coraza-roca', name: 'Coraza de roca', type: 'Terra', power: 0, accuracy: 100, stats: [{ target: 'self', stat: 'defense', stages: 2 }], description: 'Se cubre de roca. Sube mucho la Defensa.' },

  // ---------- Ventus ----------
  { id: 'golpe-viento', name: 'Golpe de viento', type: 'Ventus', power: 40, accuracy: 100, priority: true, description: 'Ráfaga repentina. Ataca primero.' },
  { id: 'torbellino-plumas', name: 'Torbellino de plumas', type: 'Ventus', power: 25, accuracy: 90, hits: [2, 3], description: 'Golpea 2 o 3 veces.' },
  { id: 'filo-viento', name: 'Filo de viento', type: 'Ventus', power: 70, accuracy: 95, highCrit: true, description: 'Corte de aire. Crítico fácil.' },
  { id: 'picado', name: 'Picado', type: 'Ventus', power: 100, accuracy: 90, recoil: true, description: 'Se lanza en picado. Quien lo usa recibe rebote.' },
  { id: 'ciclon', name: 'Ciclón', type: 'Ventus', power: 110, accuracy: 75, description: 'Remolino gigante. Muy fuerte, pero falla a menudo.' },
  { id: 'corriente-favor', name: 'Corriente a favor', type: 'Ventus', power: 0, accuracy: 100, stats: [{ target: 'self', stat: 'speed', stages: 2 }], description: 'El viento le empuja. Sube mucho la Velocidad.' },

  // ---------- Glacies ----------
  { id: 'escarcha', name: 'Escarcha', type: 'Glacies', power: 40, accuracy: 100, stats: [{ target: 'foe', stat: 'speed', stages: -1, chance: 10 }], description: 'Frío ligero. Puede bajar la Velocidad (10 %).' },
  { id: 'dardos-hielo', name: 'Dardos de hielo', type: 'Glacies', power: 25, accuracy: 90, hits: [2, 3], description: 'Golpea 2 o 3 veces.' },
  { id: 'aliento-helado', name: 'Aliento helado', type: 'Glacies', power: 65, accuracy: 100, stats: [{ target: 'foe', stat: 'speed', stages: -1, chance: 30 }], description: 'Soplo gélido. Puede bajar la Velocidad (30 %).' },
  { id: 'tempano', name: 'Témpano', type: 'Glacies', power: 75, accuracy: 95, highCrit: true, description: 'Bloque de hielo afilado. Crítico fácil.' },
  { id: 'alud', name: 'Alud', type: 'Glacies', power: 110, accuracy: 80, description: 'Avalancha de nieve. Muy fuerte, pero falla a veces.' },
  { id: 'niebla-fria', name: 'Niebla fría', type: 'Glacies', power: 0, accuracy: 90, stats: [{ target: 'foe', stat: 'speed', stages: -2 }], description: 'Niebla que entumece. Baja mucho la Velocidad de la rival.' },

  // ---------- Fulgur ----------
  { id: 'chispa', name: 'Chispa', type: 'Fulgur', power: 40, accuracy: 100, status: { id: 'paralysis', chance: 10 }, description: 'Chispa eléctrica. Puede paralizar (10 %).' },
  { id: 'chispazo-veloz', name: 'Chispazo veloz', type: 'Fulgur', power: 40, accuracy: 100, priority: true, description: 'Descarga instantánea. Ataca primero.' },
  { id: 'relampago', name: 'Relámpago', type: 'Fulgur', power: 90, accuracy: 85, status: { id: 'paralysis', chance: 20 }, description: 'Rayo potente. Puede paralizar (20 %).' },
  { id: 'fulminar', name: 'Fulminar', type: 'Fulgur', power: 120, accuracy: 90, recoil: true, description: 'Descarga total. Quien la usa recibe rebote.' },
  { id: 'calambre', name: 'Calambre', type: 'Fulgur', power: 0, accuracy: 90, status: { id: 'paralysis', chance: 100 }, description: 'Corriente que agarrota. Paraliza a la rival.' },
  { id: 'sobrecarga', name: 'Sobrecarga', type: 'Fulgur', power: 0, accuracy: 100, stats: [{ target: 'self', stat: 'speed', stages: 2 }], description: 'Se carga de energía. Sube mucho la Velocidad.' },

  // ---------- Machina ----------
  { id: 'tuerca', name: 'Tuerca lanzada', type: 'Machina', power: 40, accuracy: 100, description: 'Lanza una tuerca.' },
  { id: 'remaches', name: 'Remaches', type: 'Machina', power: 25, accuracy: 90, hits: [2, 3], description: 'Golpea 2 o 3 veces.' },
  { id: 'sierra-circular', name: 'Sierra circular', type: 'Machina', power: 70, accuracy: 95, highCrit: true, description: 'Disco giratorio. Crítico fácil.' },
  { id: 'martillo-pilon', name: 'Martillo pilón', type: 'Machina', power: 100, accuracy: 85, description: 'Golpe de martillo enorme.' },
  { id: 'blindaje', name: 'Blindaje', type: 'Machina', power: 0, accuracy: 100, stats: [{ target: 'self', stat: 'defense', stages: 2 }], description: 'Se cubre de placas. Sube mucho la Defensa.' },
  { id: 'puesta-punto', name: 'Puesta a punto', type: 'Machina', power: 0, accuracy: 100, stats: [{ target: 'self', stat: 'attack', stages: 1 }, { target: 'self', stat: 'defense', stages: 1 }], description: 'Ajusta sus piezas. Sube Ataque y Defensa.' },

  // ---------- Fortis ----------
  { id: 'directo', name: 'Directo', type: 'Fortis', power: 40, accuracy: 100, description: 'Un puñetazo limpio.' },
  { id: 'rafaga-punos', name: 'Ráfaga de puños', type: 'Fortis', power: 20, accuracy: 90, hits: [2, 3], description: 'Golpea 2 o 3 veces.' },
  { id: 'agarron', name: 'Agarrón', type: 'Fortis', power: 60, accuracy: 100, stats: [{ target: 'foe', stat: 'speed', stages: -1, chance: 30 }], description: 'Agarra con fuerza. Puede bajar la Velocidad (30 %).' },
  { id: 'rodillazo', name: 'Rodillazo', type: 'Fortis', power: 85, accuracy: 90, highCrit: true, description: 'Rodillazo en salto. Crítico fácil.' },
  { id: 'embestida-total', name: 'Embestida total', type: 'Fortis', power: 120, accuracy: 90, stats: [{ target: 'self', stat: 'defense', stages: -1 }], description: 'Lo da todo. Muy fuerte, pero baja su propia Defensa.' },
  { id: 'tensar-musculos', name: 'Tensar músculos', type: 'Fortis', power: 0, accuracy: 100, stats: [{ target: 'self', stat: 'attack', stages: 2 }], description: 'Se prepara para golpear. Sube mucho el Ataque.' },

  // ---------- Umbra ----------
  { id: 'aranazo-oscuro', name: 'Arañazo oscuro', type: 'Umbra', power: 40, accuracy: 100, highCrit: true, description: 'Zarpazo desde la sombra. Crítico fácil.' },
  { id: 'mordisco-vampiro', name: 'Mordisco vampiro', type: 'Umbra', power: 60, accuracy: 100, drain: true, description: 'Muerde y absorbe. Recupera la mitad del daño.' },
  { id: 'emboscada', name: 'Emboscada', type: 'Umbra', power: 75, accuracy: 95, stats: [{ target: 'foe', stat: 'defense', stages: -1, chance: 30 }], description: 'Ataque por sorpresa. Puede bajar la Defensa (30 %).' },
  { id: 'abismo', name: 'Abismo', type: 'Umbra', power: 110, accuracy: 80, description: 'Oscuridad que engulle. Muy fuerte, pero falla a veces.' },
  { id: 'niebla-toxica', name: 'Niebla tóxica', type: 'Umbra', power: 0, accuracy: 85, status: { id: 'poison', chance: 100 }, description: 'Humo venenoso. Envenena a la rival.' },
  { id: 'nana-oscura', name: 'Nana oscura', type: 'Umbra', power: 0, accuracy: 70, status: { id: 'sleep', chance: 100 }, description: 'Canción de cuna sombría. Duerme a la rival.' },

  // ---------- Lux ----------
  { id: 'destello', name: 'Destello', type: 'Lux', power: 40, accuracy: 100, description: 'Un golpe de luz.' },
  { id: 'rayo-vital', name: 'Rayo vital', type: 'Lux', power: 60, accuracy: 100, drain: true, description: 'Luz que da fuerzas. Recupera la mitad del daño.' },
  { id: 'rayo-luz', name: 'Rayo de luz', type: 'Lux', power: 90, accuracy: 90, description: 'Haz de luz concentrada.' },
  { id: 'supernova', name: 'Supernova', type: 'Lux', power: 120, accuracy: 75, description: 'Explosión de luz. Muy fuerte, pero falla a menudo.' },
  { id: 'deslumbrar', name: 'Deslumbrar', type: 'Lux', power: 0, accuracy: 90, status: { id: 'paralysis', chance: 100 }, description: 'Luz cegadora. Paraliza a la rival.' },
  { id: 'aura-curativa', name: 'Aura curativa', type: 'Lux', power: 0, accuracy: 100, heal: true, description: 'Luz cálida que cura la mitad de la vida.' },

  // ---------- Fera ----------
  { id: 'topetazo', name: 'Topetazo', type: 'Fera', power: 60, accuracy: 100, stats: [{ target: 'foe', stat: 'defense', stages: -1, chance: 10 }], description: 'Cabezazo. Puede bajar la Defensa (10 %).' },
  { id: 'salto-rapido', name: 'Salto rápido', type: 'Fera', power: 40, accuracy: 100, priority: true, description: 'Salto por sorpresa. Ataca primero.' },
  { id: 'zarpazos', name: 'Zarpazos', type: 'Fera', power: 20, accuracy: 90, hits: [2, 3], description: 'Golpea 2 o 3 veces.' },
  { id: 'carga-salvaje', name: 'Carga salvaje', type: 'Fera', power: 110, accuracy: 95, recoil: true, description: 'Carga sin frenos. Quien la usa recibe rebote.' },
  { id: 'bufido', name: 'Bufido', type: 'Fera', power: 0, accuracy: 100, stats: [{ target: 'foe', stat: 'attack', stages: -1 }, { target: 'foe', stat: 'defense', stages: -1 }], description: 'Bufa amenazante. Baja Ataque y Defensa de la rival.' },
  { id: 'lamer-heridas', name: 'Lamer heridas', type: 'Fera', power: 0, accuracy: 100, heal: true, description: 'Se cuida las heridas. Cura la mitad de la vida.' },
];

export const MOVES: Record<string, MoveData> = Object.fromEntries(MOVE_LIST.map((m) => [m.id, m]));
export const ALL_MOVES: readonly MoveData[] = MOVE_LIST;

export function getMove(id: string): MoveData {
  const m = MOVES[id];
  if (!m) throw new Error(`Ataque desconocido: ${id}`);
  return m;
}

/** ¿Hace daño? */
export const isDamaging = (m: MoveData): boolean => m.power > 0;
