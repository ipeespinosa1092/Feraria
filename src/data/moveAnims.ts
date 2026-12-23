// Animaciones de los ataques y de los efectos (solo datos).
//
// Cada animación es una lista de pasos que se reproducen uno detrás de otro.
// Los dibujos salen de las hojas de  FERARIA\TILESETS REFERENCIA\Animations  (cuadros de 192×192,
// numerados de izquierda a derecha y de arriba abajo, empezando en 0).
// Después de cambiar algo aquí hay que ejecutar:  node tools/run-sim.mjs preparar-animaciones
// (recorta los cuadros usados y los junta en  public/assets/animaciones/).

export interface AnimStep {
  sheet: SheetId;
  frames: number[]; // cuadros de la hoja, en orden (se pueden repetir)
  at: 'target' | 'self' | 'travel' | 'back'; // sobre la rival, sobre quien ataca, viaja de quien ataca a la rival, o al revés
  ms?: number; // lo que dura cada cuadro (por defecto ANIM_DEFAULTS.frameMs)
  scale?: number; // tamaño respecto a la criatura (1 = igual)
  mirror?: boolean; // se voltea en horizontal cuando ataca la rival (para cortes con dirección)
  flipY?: boolean; // volteado en vertical (p. ej. flecha hacia abajo)
  tint?: number; // color con el que se tiñe
  rise?: number; // sube (o baja, si es negativo) esta fracción del tamaño de la criatura mientras dura
  shake?: boolean; // la pantalla tiembla durante el paso
  alpha?: number; // transparencia (1 = opaco)
  dy?: number; // lo baja (o sube, si es negativo) esta fracción del tamaño de la criatura; 0.4 ≈ a sus pies
}

export const ANIM_DEFAULTS = {
  frameMs: 50, // 20 cuadros por segundo
  minTotalMs: 400, // la herramienta avisa si una animación queda fuera de estos límites
  maxTotalMs: 1100,
  cellPx: 96, // tamaño de cada cuadro en el juego (los originales son de 192, se reducen a la mitad)
  pagePx: 2048, // tamaño de cada imagen que junta los cuadros
};

/** Hojas usadas: id → archivo original. `key: 'black'` = tiene fondo negro y hay que quitarlo. */
export const SHEETS = {
  fire: { file: 'PRAS- Fire.png' },
  wisp: { file: 'PRAS- Will O Wisp.png' },
  fire5: { file: 'fire5.png' },
  fireBlast: { file: 'fire blast.png' },
  water: { file: 'PRAS- Water.png' },
  bubbles: { file: '018-Water01.png' },
  waterPulse: { file: 'Water pulse.png' },
  splash: { file: 'NewSplash.png' },
  aquaJet: { file: 'PRAS- Aqua Jet.png' },
  grass: { file: 'PRAS- Grass.png', key: 'black' },
  spore: { file: 'PRAS- Spore.png' },
  rock: { file: 'PRAS- Rock.png' },
  newRock: { file: 'NEWRock.png' },
  earth: { file: 'Earth1.png' },
  rockTomb: { file: 'Rock Tomb.png' },
  mud: { file: 'PRAS- Mud Shot.png' },
  wind: { file: 'Wind1.png' },
  aerialAce: { file: 'Aerial Ace.png' },
  twister: { file: 'PRAS- Twister.png' },
  braveBird: { file: 'PRAS- Brave Bird.png' },
  ice: { file: 'PRAS- Ice.png' },
  iceShards: { file: '016-Ice01.png' },
  newIce: { file: 'NewIce.png' },
  ice1: { file: 'Ice1.png' },
  thunder: { file: '017-Thunder01.png' },
  electric: { file: 'PRAS- Electric.png' },
  electric1: { file: 'electric1.png' },
  newThunder: { file: 'NewThunder.png' },
  sword: { file: 'Sword5.png' },
  weapon: { file: '007-Weapon02.png' },
  barrier: { file: 'PRAS- Barrier.png' },
  protect: { file: 'PRAS- Protect.png' },
  punches: { file: 'punches.png' },
  attack1: { file: '003-Attack01.png' },
  attack2: { file: '004-Attack02.png' },
  tackle: { file: 'Tackle_B.png' },
  bulkUp: { file: 'PRAS- Bulk Up.png' },
  scratch: { file: 'scratchbattle.png' },
  teeth: { file: 'teeth.png' },
  slash: { file: 'PRAS- Slash.png' },
  dark: { file: '022-Darkness01.png' },
  poison: { file: 'PRAS- Poison.png' },
  poisonCloud: { file: 'poison.png' },
  light: { file: 'Light1.png' },
  heal5: { file: 'Heal5.png' },
  luster: { file: 'PRAS- Luster Purge.png' },
  heal3: { file: 'Heal3.png' },
  recovery: { file: 'PRAS- Recovery.png' },
  stats: { file: 'PRAS- Stats.png' },
  status: { file: 'PRAS- Status.png' },
  sleep: { file: 'sleep.png' },
} satisfies Record<string, { file: string; key?: 'black' }>;

export type SheetId = keyof typeof SHEETS;

const range = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Animación de cada ataque (por id de moves.ts). */
export const MOVE_ANIMS: Record<string, AnimStep[]> = {
  // ---------- Ignis ----------
  brasa: [
    { sheet: 'fire', frames: [20, 21, 22, 21, 20, 21], at: 'travel' },
    { sheet: 'fire', frames: range(14, 19), at: 'target', scale: 1.2 },
  ],
  'latigo-lava': [
    { sheet: 'fire', frames: range(0, 5), at: 'target', mirror: true, ms: 60 },
    { sheet: 'fire', frames: range(40, 43), at: 'target', ms: 60 },
  ],
  fogonazo: [{ sheet: 'fire5', frames: range(0, 7), at: 'target', ms: 80, scale: 1.2 }],
  'embestida-ardiente': [
    { sheet: 'fire', frames: range(32, 35), at: 'self', ms: 60 },
    { sheet: 'fireBlast', frames: range(0, 9), at: 'target', ms: 55, scale: 1.2, shake: true },
  ],
  chamuscar: [
    { sheet: 'wisp', frames: range(0, 7), at: 'travel', ms: 55 },
    { sheet: 'fire', frames: range(24, 31), at: 'target', ms: 50 },
  ],
  avivar: [{ sheet: 'fire', frames: range(6, 13), at: 'self', ms: 75, scale: 1.1 }],

  // ---------- Aqua ----------
  'chorro-rapido': [
    { sheet: 'water', frames: range(19, 23), at: 'travel', ms: 50 },
    { sheet: 'water', frames: [33, 34, 35], at: 'target', ms: 70 },
  ],
  'rafaga-burbujas': [
    { sheet: 'bubbles', frames: [0, 0, 0, 0, 0, 0], at: 'travel', ms: 55 },
    { sheet: 'water', frames: range(36, 40), at: 'target', ms: 70 },
  ],
  oleaje: [{ sheet: 'splash', frames: range(0, 13), at: 'target', ms: 55, scale: 1.4, dy: 0.4 }],
  torrente: [
    { sheet: 'water', frames: range(24, 27), at: 'target', ms: 60 },
    { sheet: 'waterPulse', frames: range(0, 6), at: 'target', ms: 70, scale: 1.2 },
  ],
  tromba: [{ sheet: 'water', frames: range(8, 18), at: 'target', ms: 75, scale: 1.2, shake: true }],
  manantial: [{ sheet: 'aquaJet', frames: range(0, 9), at: 'self', ms: 65 }],

  // ---------- Natura ----------
  'pincho-espino': [
    { sheet: 'grass', frames: [17, 17, 17, 17, 17], at: 'travel', ms: 60 },
    { sheet: 'grass', frames: [37, 37, 37], at: 'target', ms: 80, scale: 0.8 },
    { sheet: 'poison', frames: range(7, 10), at: 'target', ms: 60 },
  ],
  'hoja-afilada': [
    { sheet: 'grass', frames: range(8, 16), at: 'travel', ms: 45 },
    { sheet: 'attack2', frames: range(0, 8), at: 'target', ms: 45, mirror: true },
  ],
  'raiz-sedienta': [
    { sheet: 'grass', frames: [18, 19, 20, 21, 22, 22], at: 'target', ms: 70 },
    { sheet: 'grass', frames: [8, 9, 10, 11, 12, 13], at: 'back', ms: 60 },
  ],
  'golpe-tronco': [
    { sheet: 'grass', frames: range(23, 27), at: 'target', ms: 70 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 80, shake: true },
  ],
  'polen-dormilon': [{ sheet: 'spore', frames: [...range(0, 7), ...range(0, 7)], at: 'target', ms: 55, scale: 1.3 }],
  brotar: [{ sheet: 'grass', frames: [...range(28, 34), 34, 34], at: 'self', ms: 85 }],

  // ---------- Terra ----------
  pedrada: [
    { sheet: 'rock', frames: [0, 1, 0, 1, 0, 1], at: 'travel', ms: 55 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 80, scale: 0.7 },
  ],
  'lluvia-guijarros': [{ sheet: 'newRock', frames: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4], at: 'target', ms: 65, rise: -0.2 }],
  'barro-pegajoso': [
    { sheet: 'mud', frames: [0, 0, 0, 0, 0, 0], at: 'travel', ms: 55 },
    { sheet: 'rockTomb', frames: range(0, 7), at: 'target', ms: 60, scale: 1.4 },
  ],
  sacudida: [{ sheet: 'rockTomb', frames: [...range(0, 7), ...range(0, 7)], at: 'target', ms: 55, scale: 1.6, shake: true }],
  derrumbe: [
    { sheet: 'earth', frames: [1, 1, 1], at: 'target', ms: 60, rise: 0.4 },
    { sheet: 'earth', frames: range(2, 6), at: 'target', ms: 90, scale: 1.3, shake: true },
  ],
  'coraza-roca': [{ sheet: 'rock', frames: range(0, 5), at: 'self', ms: 70, scale: 1.6 }, { sheet: 'protect', frames: range(0, 4), at: 'self', ms: 70 }],

  // ---------- Ventus ----------
  'golpe-viento': [{ sheet: 'wind', frames: range(0, 7), at: 'target', ms: 55 }],
  'torbellino-plumas': [
    { sheet: 'braveBird', frames: [0, 0, 0, 0, 0], at: 'travel', ms: 55, scale: 0.6 },
    { sheet: 'wind', frames: range(8, 13), at: 'target', ms: 70 },
  ],
  'filo-viento': [
    { sheet: 'aerialAce', frames: range(0, 3), at: 'target', ms: 70, mirror: true, scale: 1.3 },
    { sheet: 'attack2', frames: range(0, 4), at: 'target', ms: 50, mirror: true },
  ],
  picado: [
    { sheet: 'braveBird', frames: [0, 0, 0, 0, 0, 0], at: 'travel', ms: 50 },
    { sheet: 'tackle', frames: [0, 0], at: 'target', ms: 80 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 80 },
  ],
  ciclon: [{ sheet: 'twister', frames: [...range(0, 10), 10, 10], at: 'target', ms: 70, scale: 1.3 }],
  'corriente-favor': [{ sheet: 'wind', frames: range(0, 13), at: 'self', ms: 55 }],

  // ---------- Glacies ----------
  escarcha: [{ sheet: 'ice', frames: range(0, 6), at: 'target', ms: 75, scale: 1.2 }],
  'dardos-hielo': [
    { sheet: 'iceShards', frames: [0, 1, 2, 0, 1, 2], at: 'travel', ms: 50, mirror: true },
    { sheet: 'iceShards', frames: [3, 4, 5, 6], at: 'target', ms: 70 },
  ],
  'aliento-helado': [
    { sheet: 'newIce', frames: range(0, 5), at: 'target', ms: 70, scale: 1.3 },
    { sheet: 'ice', frames: range(7, 11), at: 'target', ms: 70 },
  ],
  tempano: [{ sheet: 'iceShards', frames: [...range(12, 19), 19, 19], at: 'target', ms: 65, mirror: true, scale: 1.2 }],
  alud: [
    { sheet: 'ice1', frames: range(5, 8), at: 'target', ms: 90, scale: 1.3 },
    { sheet: 'ice', frames: range(0, 5), at: 'target', ms: 70, scale: 1.4, shake: true },
  ],
  'niebla-fria': [{ sheet: 'ice1', frames: [0, 1, 2, 3, 4, 3, 2, 1, 0], at: 'target', ms: 85, scale: 1.4, alpha: 0.9 }],

  // ---------- Fulgur ----------
  chispa: [{ sheet: 'electric', frames: range(9, 16), at: 'target', ms: 70, scale: 1.3 }],
  'chispazo-veloz': [
    { sheet: 'electric', frames: range(24, 28), at: 'travel', ms: 50 },
    { sheet: 'electric', frames: range(0, 8), at: 'target', ms: 50 },
  ],
  relampago: [{ sheet: 'newThunder', frames: [...range(0, 7), 6, 7, 6, 7], at: 'target', ms: 65, scale: 1.4, shake: true }],
  fulminar: [
    { sheet: 'electric1', frames: range(0, 8), at: 'self', ms: 50 },
    { sheet: 'thunder', frames: [0, 1, 2, 3, 4, 5, 4, 5], at: 'target', ms: 70, scale: 1.4, shake: true },
  ],
  calambre: [{ sheet: 'electric', frames: [20, 21, 22, 23, 21, 22, 23, 48, 49, 50, 51], at: 'target', ms: 70, scale: 1.3 }],
  sobrecarga: [{ sheet: 'electric1', frames: [...range(0, 8), ...range(0, 4)], at: 'self', ms: 60 }],

  // ---------- Machina ----------
  tuerca: [
    { sheet: 'weapon', frames: [11, 12, 13, 12, 11, 12], at: 'travel', ms: 55 },
    { sheet: 'weapon', frames: [7, 8, 9], at: 'target', ms: 80 },
  ],
  remaches: [{ sheet: 'weapon', frames: [11, 1, 12, 2, 13, 1, 12, 2, 11], at: 'target', ms: 70 }],
  'sierra-circular': [{ sheet: 'sword', frames: range(3, 20), at: 'target', ms: 45, mirror: true, scale: 1.2 }],
  'martillo-pilon': [
    { sheet: 'weapon', frames: [10, 10, 10], at: 'target', ms: 70, scale: 1.2 },
    { sheet: 'attack1', frames: [0, 1, 2, 9, 9], at: 'target', ms: 80, shake: true },
  ],
  blindaje: [{ sheet: 'barrier', frames: [...range(0, 6), 6, 6], at: 'self', ms: 80, alpha: 0.75 }],
  'puesta-punto': [
    { sheet: 'protect', frames: [0, 1, 2, 3, 4, 4], at: 'self', ms: 80 },
    { sheet: 'weapon', frames: [7, 8, 9], at: 'self', ms: 80 },
  ],

  // ---------- Fortis ----------
  directo: [{ sheet: 'punches', frames: [5, 5, 5, 13, 14, 15], at: 'target', ms: 90, scale: 3 }],
  'rafaga-punos': [{ sheet: 'punches', frames: [5, 13, 0, 14, 5, 13, 0, 14, 15], at: 'target', ms: 75, scale: 3 }],
  agarron: [
    { sheet: 'attack1', frames: [3, 4, 3, 4], at: 'target', ms: 90 },
    { sheet: 'punches', frames: [13, 14, 15], at: 'target', ms: 80, scale: 3 },
  ],
  rodillazo: [
    { sheet: 'tackle', frames: [0, 0, 0], at: 'target', ms: 70, scale: 1.2 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 80 },
  ],
  'embestida-total': [
    { sheet: 'bulkUp', frames: range(0, 3), at: 'self', ms: 80, scale: 3 },
    { sheet: 'attack1', frames: [9, 9, 0, 1, 2], at: 'target', ms: 90, scale: 1.2, shake: true },
  ],
  'tensar-musculos': [{ sheet: 'bulkUp', frames: [0, 1, 2, 3, 0, 1, 2, 3], at: 'self', ms: 100, scale: 3.2 }],

  // ---------- Umbra ----------
  'aranazo-oscuro': [{ sheet: 'slash', frames: [5, 6, 7, 8, 8, 8], at: 'target', ms: 80, mirror: true, scale: 1.3 }],
  'mordisco-vampiro': [{ sheet: 'teeth', frames: range(0, 12), at: 'target', ms: 55, tint: 0xc9a6ff }],
  emboscada: [{ sheet: 'dark', frames: range(6, 13), at: 'target', ms: 85, scale: 1.2 }],
  abismo: [
    { sheet: 'dark', frames: range(0, 5), at: 'target', ms: 75, scale: 1.4 },
    { sheet: 'dark', frames: range(10, 13), at: 'target', ms: 80, scale: 1.4, shake: true },
  ],
  'niebla-toxica': [{ sheet: 'poisonCloud', frames: range(0, 8), at: 'target', ms: 90, scale: 1.2 }],
  'nana-oscura': [
    { sheet: 'dark', frames: [0, 1, 2], at: 'target', ms: 90, scale: 1.2 },
    { sheet: 'sleep', frames: [0, 1, 2, 3], at: 'target', ms: 110 },
  ],

  // ---------- Lux ----------
  destello: [{ sheet: 'light', frames: [...range(0, 6), 5, 6], at: 'target', ms: 75 }],
  'rayo-vital': [{ sheet: 'heal3', frames: range(19, 29), at: 'target', ms: 70 }],
  'rayo-luz': [
    { sheet: 'luster', frames: [2, 3, 2, 3, 2, 3], at: 'travel', ms: 55, scale: 0.7 },
    { sheet: 'light', frames: range(7, 14), at: 'target', ms: 60 },
  ],
  supernova: [
    { sheet: 'luster', frames: [2, 3, 4, 4], at: 'target', ms: 80 },
    { sheet: 'light', frames: range(5, 14), at: 'target', ms: 55, scale: 1.5, shake: true },
  ],
  deslumbrar: [{ sheet: 'light', frames: [0, 1, 2, 3, 4, 5, 6, 6, 5, 6], at: 'target', ms: 70, scale: 1.3 }],
  'aura-curativa': [{ sheet: 'heal5', frames: range(0, 12), at: 'self', ms: 65 }],

  // ---------- Fera ----------
  topetazo: [
    { sheet: 'tackle', frames: [0, 0], at: 'target', ms: 80, scale: 0.9 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 90, scale: 0.8 },
  ],
  'salto-rapido': [{ sheet: 'attack2', frames: [...range(0, 8), 8], at: 'target', ms: 55, mirror: true }],
  zarpazos: [{ sheet: 'scratch', frames: [0, 1, 2, 3, 4, 0, 1, 2, 3, 4], at: 'target', ms: 60, mirror: true, scale: 1.4 }],
  'carga-salvaje': [
    { sheet: 'attack1', frames: [9, 9], at: 'target', ms: 80, scale: 1.2 },
    { sheet: 'tackle', frames: [0, 0], at: 'target', ms: 80, scale: 1.2 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 90, scale: 1.2, shake: true },
  ],
  bufido: [
    { sheet: 'weapon', frames: range(14, 18), at: 'self', ms: 70 },
    { sheet: 'dark', frames: [3, 4, 5], at: 'target', ms: 100 },
  ],
  'lamer-heridas': [{ sheet: 'status', frames: [20, 21, 22, 23, 23, 22, 23, 23], at: 'self', ms: 100, rise: 0.3 }],

  // ================= Ataques del paso 5 =================
  // Combinan cuadros de las mismas hojas con otro color, tamaño o recorrido.

  // ---------- Fera ----------
  empujon: [
    { sheet: 'tackle', frames: [0, 0, 0], at: 'travel', ms: 70, scale: 0.8 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 80, scale: 0.7 },
  ],
  coletazo: [
    { sheet: 'attack2', frames: range(0, 5), at: 'target', ms: 60, mirror: true, dy: 0.15 },
    { sheet: 'attack1', frames: [0, 1], at: 'target', ms: 80, scale: 0.6 },
  ],
  dentellada: [{ sheet: 'teeth', frames: range(0, 12), at: 'target', ms: 45, scale: 0.9 }],
  refunfuno: [{ sheet: 'weapon', frames: [14, 15, 16, 17, 18, 16, 17, 18], at: 'self', ms: 80, scale: 1.2 }],
  embate: [
    { sheet: 'attack2', frames: range(0, 4), at: 'travel', ms: 50, mirror: true },
    { sheet: 'tackle', frames: [0, 0], at: 'target', ms: 80, scale: 1.1 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 80, shake: true },
  ],
  'furia-salvaje': [
    { sheet: 'bulkUp', frames: range(0, 3), at: 'self', ms: 60, scale: 3, tint: 0xff9a70 },
    { sheet: 'scratch', frames: [0, 1, 2, 3, 4], at: 'target', ms: 55, mirror: true, scale: 1.6 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 80, scale: 1.2, shake: true },
  ],

  // ---------- Ignis ----------
  pavesas: [
    { sheet: 'fire', frames: [20, 21, 22, 21, 20, 21], at: 'travel', ms: 50, scale: 0.7, rise: 0.15 },
    { sheet: 'fire', frames: range(14, 17), at: 'target', ms: 50, scale: 0.7 },
  ],
  'soplo-caliente': [
    { sheet: 'wind', frames: range(0, 5), at: 'travel', ms: 60, tint: 0xffa45c },
    { sheet: 'fire', frames: range(24, 28), at: 'target', ms: 60, alpha: 0.85 },
  ],
  'rueda-fuego': [
    { sheet: 'fire', frames: [32, 33, 34, 35, 32, 33, 34, 35], at: 'travel', ms: 50 },
    { sheet: 'fire', frames: range(40, 43), at: 'target', ms: 60, scale: 1.2 },
  ],
  'calor-voraz': [
    { sheet: 'fire', frames: range(24, 31), at: 'target', ms: 55, scale: 1.1 },
    { sheet: 'fire', frames: [20, 21, 22, 21, 20, 21, 22], at: 'back', ms: 65 },
  ],
  'zarpa-ignea': [
    { sheet: 'scratch', frames: [0, 1, 2, 3, 4], at: 'target', ms: 65, mirror: true, scale: 1.6, tint: 0xff7a2c },
    { sheet: 'fire', frames: range(14, 19), at: 'target', ms: 50 },
  ],
  'estallido-magma': [
    { sheet: 'fire', frames: range(6, 11), at: 'target', ms: 50, scale: 0.8, dy: 0.2 },
    { sheet: 'fireBlast', frames: range(0, 9), at: 'target', ms: 60, scale: 1.5, tint: 0xffb070, shake: true },
  ],

  // ---------- Aqua ----------
  'gota-pesada': [
    { sheet: 'bubbles', frames: [0, 0, 0, 0, 0], at: 'target', ms: 60, scale: 1.2, dy: -0.6, rise: -0.6 },
    { sheet: 'water', frames: range(36, 40), at: 'target', ms: 65 },
  ],
  salpicon: [
    { sheet: 'water', frames: range(19, 22), at: 'travel', ms: 50, scale: 0.7 },
    { sheet: 'splash', frames: range(0, 6), at: 'target', ms: 55, scale: 0.9 },
  ],
  'latigazo-agua': [
    { sheet: 'aerialAce', frames: range(0, 3), at: 'target', mirror: true, ms: 75, scale: 1.5 },
    { sheet: 'water', frames: [33, 34, 35], at: 'target', ms: 70 },
  ],
  'abrazo-abisal': [
    { sheet: 'waterPulse', frames: range(0, 6), at: 'target', ms: 65, scale: 1.3, tint: 0x6f8cff },
    { sheet: 'bubbles', frames: [0, 0, 0, 0, 0, 0], at: 'back', ms: 65 },
  ],
  remolino: [{ sheet: 'twister', frames: range(0, 10), at: 'target', ms: 75, scale: 1.2, tint: 0x58b8ff }],
  marejada: [
    { sheet: 'splash', frames: range(0, 6), at: 'travel', ms: 55, scale: 1.2 },
    { sheet: 'splash', frames: range(3, 13), at: 'target', ms: 55, scale: 1.7, dy: 0.3, shake: true },
  ],

  // ---------- Natura ----------
  'lluvia-hojas': [{ sheet: 'grass', frames: range(8, 16), at: 'target', ms: 60, scale: 1.9, dy: -0.4, rise: -0.4 }],
  'latigo-liana': [
    { sheet: 'attack2', frames: range(0, 6), at: 'target', mirror: true, ms: 55, scale: 1.5, tint: 0x7be060 },
    { sheet: 'attack1', frames: [0, 1], at: 'target', ms: 80, scale: 0.6, tint: 0xc8f0a0 },
  ],
  semillazo: [
    { sheet: 'rock', frames: [0, 1, 0, 1, 0, 1], at: 'travel', ms: 50, scale: 0.6, tint: 0x9ccf6a },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 80, scale: 0.8 },
  ],
  zarza: [
    { sheet: 'grass', frames: range(18, 22), at: 'target', ms: 80, scale: 1.2 },
    { sheet: 'grass', frames: [37, 37, 37], at: 'target', ms: 80 },
  ],
  'flor-cortante': [
    { sheet: 'grass', frames: range(8, 16), at: 'travel', ms: 45, scale: 1.5, tint: 0xff9ac8 },
    { sheet: 'attack2', frames: range(0, 8), at: 'target', ms: 50, mirror: true, scale: 1.2, tint: 0xffb0d8 },
  ],
  'bosque-furioso': [
    { sheet: 'grass', frames: range(18, 22), at: 'target', ms: 60, scale: 1.4 },
    { sheet: 'grass', frames: range(23, 27), at: 'target', ms: 70, scale: 1.4, shake: true },
    { sheet: 'grass', frames: range(8, 13), at: 'target', ms: 55, scale: 2.2, rise: 0.3 },
  ],

  // ---------- Terra ----------
  'punado-arena': [{ sheet: 'rockTomb', frames: range(0, 7), at: 'travel', ms: 60, scale: 0.9, tint: 0xf0d08a }],
  pisoton: [
    { sheet: 'earth', frames: [1, 1], at: 'target', ms: 60, scale: 0.8, dy: -0.4, rise: -0.4 },
    { sheet: 'rockTomb', frames: range(0, 5), at: 'target', ms: 60, scale: 1.2, dy: 0.2, shake: true },
  ],
  'rocas-rodantes': [
    { sheet: 'newRock', frames: [0, 1, 2, 3, 4], at: 'travel', ms: 65, dy: 0.2 },
    { sheet: 'attack1', frames: [0, 1], at: 'target', ms: 80, scale: 0.8 },
  ],
  'cabezazo-piedra': [
    { sheet: 'rock', frames: range(0, 4), at: 'self', ms: 50, scale: 1.2 },
    { sheet: 'tackle', frames: [0, 0], at: 'target', ms: 80 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 70 },
  ],
  'colmillo-cuarzo': [
    { sheet: 'teeth', frames: range(0, 12), at: 'target', ms: 50, tint: 0xffd9a0 },
    { sheet: 'iceShards', frames: [3, 4, 5, 6], at: 'target', ms: 60, tint: 0xffe2b0 },
  ],
  socavon: [
    { sheet: 'rockTomb', frames: range(0, 7), at: 'target', ms: 55, scale: 1.8, dy: 0.2, shake: true },
    { sheet: 'earth', frames: range(2, 6), at: 'target', ms: 80, scale: 1.2, rise: -0.3 },
  ],

  // ---------- Ventus ----------
  soplido: [{ sheet: 'wind', frames: range(0, 7), at: 'travel', ms: 60, scale: 0.8 }],
  aletazo: [
    { sheet: 'braveBird', frames: [0, 0], at: 'travel', ms: 70, scale: 0.7 },
    { sheet: 'attack2', frames: range(0, 6), at: 'target', ms: 50, mirror: true },
  ],
  'rafaga-cortante': [
    { sheet: 'wind', frames: range(0, 4), at: 'travel', ms: 50 },
    { sheet: 'aerialAce', frames: range(0, 3), at: 'target', ms: 75, mirror: true },
  ],
  remonte: [
    { sheet: 'wind', frames: range(8, 13), at: 'self', ms: 55, rise: 0.5 },
    { sheet: 'braveBird', frames: [0, 0, 0], at: 'travel', ms: 60, scale: 0.8 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 70 },
  ],
  vendaval: [
    { sheet: 'wind', frames: range(0, 6), at: 'travel', ms: 55, scale: 1.3 },
    { sheet: 'wind', frames: range(7, 13), at: 'target', ms: 60, scale: 1.6, shake: true },
  ],
  'ojo-tormenta': [
    { sheet: 'twister', frames: range(0, 8), at: 'target', ms: 60, scale: 1.4, tint: 0x9aa8c8 },
    { sheet: 'thunder', frames: [2, 3, 4, 5], at: 'target', ms: 75, scale: 1.2, shake: true },
  ],

  // ---------- Glacies ----------
  'copo-punzante': [
    { sheet: 'ice', frames: range(0, 4), at: 'travel', ms: 60, scale: 0.7 },
    { sheet: 'iceShards', frames: [3, 4, 5, 6], at: 'target', ms: 65, scale: 0.8 },
  ],
  granizada: [{ sheet: 'newRock', frames: [0, 1, 2, 3, 4, 0, 1, 2, 3, 4], at: 'target', ms: 55, dy: -0.3, rise: -0.4, tint: 0xa8e8ff }],
  'cuchilla-escarcha': [
    { sheet: 'attack2', frames: range(0, 8), at: 'target', ms: 45, mirror: true, scale: 1.2, tint: 0x9be8ff },
    { sheet: 'ice', frames: range(7, 10), at: 'target', ms: 60 },
  ],
  'abrazo-glacial': [
    { sheet: 'ice1', frames: [0, 1, 2, 3, 4], at: 'target', ms: 75, scale: 1.2, tint: 0xa8dcff },
    { sheet: 'ice', frames: range(0, 5), at: 'back', ms: 65, scale: 0.7 },
  ],
  'colmillo-hielo': [
    { sheet: 'teeth', frames: range(0, 12), at: 'target', ms: 45, tint: 0x9be8ff },
    { sheet: 'ice', frames: range(7, 11), at: 'target', ms: 65 },
  ],
  ventisca: [
    { sheet: 'ice1', frames: [0, 1, 2, 3, 4], at: 'travel', ms: 70, scale: 1.1, tint: 0xc8ecff },
    { sheet: 'newIce', frames: range(0, 5), at: 'target', ms: 75, scale: 1.7, shake: true },
  ],

  // ---------- Fulgur ----------
  'pellizco-electrico': [{ sheet: 'electric', frames: [20, 21, 22, 23, 21, 22, 23], at: 'target', ms: 65, scale: 0.8 }],
  'arco-voltaico': [
    { sheet: 'electric1', frames: range(0, 4), at: 'travel', ms: 50, scale: 0.7 },
    { sheet: 'electric', frames: range(9, 13), at: 'target', ms: 50 },
  ],
  'latigo-rayos': [
    { sheet: 'attack2', frames: range(0, 6), at: 'target', mirror: true, ms: 50, scale: 1.4, tint: 0xffe24d },
    { sheet: 'electric', frames: [48, 49, 50, 51], at: 'target', ms: 65, scale: 1.2 },
  ],
  'sorbo-energia': [
    { sheet: 'electric', frames: range(0, 8), at: 'target', ms: 50 },
    { sheet: 'electric', frames: range(24, 28), at: 'back', ms: 70 },
  ],
  'colmillo-trueno': [
    { sheet: 'teeth', frames: range(0, 12), at: 'target', ms: 45, tint: 0xffe24d },
    { sheet: 'electric', frames: range(12, 16), at: 'target', ms: 60, scale: 1.2 },
  ],
  'gran-descarga': [
    { sheet: 'electric1', frames: range(0, 8), at: 'target', ms: 50, scale: 1.4 },
    { sheet: 'newThunder', frames: [...range(2, 7), 6, 7], at: 'target', ms: 65, scale: 1.6, shake: true },
  ],

  // ---------- Machina ----------
  tornillos: [{ sheet: 'weapon', frames: [11, 12, 13, 11, 12, 13, 11, 12], at: 'target', ms: 65, scale: 1.5, dy: -0.4, rise: -0.4 }],
  'golpe-chapa': [
    { sheet: 'barrier', frames: range(0, 4), at: 'target', ms: 55, alpha: 0.8, tint: 0xc0ccd8 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 80, scale: 0.8 },
  ],
  engranaje: [
    { sheet: 'sword', frames: range(3, 9), at: 'travel', ms: 50, scale: 0.9 },
    { sheet: 'weapon', frames: [7, 8, 9], at: 'target', ms: 80 },
  ],
  taladro: [
    { sheet: 'twister', frames: range(0, 7), at: 'travel', ms: 50, scale: 0.7, tint: 0xb8c4d0 },
    { sheet: 'weapon', frames: [7, 8, 9, 7, 8, 9], at: 'target', ms: 65, scale: 1.2 },
  ],
  prensa: [
    { sheet: 'weapon', frames: [10, 10, 10, 10], at: 'target', ms: 70, scale: 1.4, dy: -0.5, rise: -0.5 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 80, scale: 1.3, shake: true },
  ],
  'canon-vapor': [
    { sheet: 'ice1', frames: [0, 1, 2, 3, 4], at: 'travel', ms: 70, scale: 0.8 },
    { sheet: 'ice1', frames: [2, 3, 4, 3, 2, 1, 0], at: 'target', ms: 80, scale: 1.7, shake: true },
  ],

  // ---------- Fortis ----------
  palmada: [{ sheet: 'punches', frames: [0, 0, 13, 14, 15], at: 'target', ms: 85, scale: 2.4 }],
  codazo: [
    { sheet: 'tackle', frames: [0, 0], at: 'target', ms: 75, scale: 0.8 },
    { sheet: 'punches', frames: [13, 14, 15], at: 'target', ms: 90, scale: 2.8 },
  ],
  'barrido-pierna': [
    { sheet: 'attack2', frames: range(0, 8), at: 'target', ms: 50, mirror: true, dy: 0.3, tint: 0xffb080 },
    { sheet: 'attack1', frames: [0, 1], at: 'target', ms: 80, scale: 0.7, dy: 0.3 },
  ],
  gancho: [
    { sheet: 'punches', frames: [5, 5, 5, 5], at: 'target', ms: 70, scale: 3, dy: 0.4, rise: 0.5 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 80, dy: -0.2 },
  ],
  derribo: [
    { sheet: 'attack2', frames: range(0, 4), at: 'travel', ms: 45, mirror: true, tint: 0xffb080 },
    { sheet: 'attack1', frames: [3, 4, 3, 4], at: 'target', ms: 65 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 90, scale: 1.3, dy: 0.2, shake: true },
  ],
  'golpe-maestro': [
    { sheet: 'bulkUp', frames: range(0, 3), at: 'self', ms: 80, scale: 3, tint: 0xffe08a },
    { sheet: 'punches', frames: [5, 5, 13, 14, 15], at: 'target', ms: 80, scale: 4, shake: true },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 80, scale: 1.4 },
  ],

  // ---------- Umbra ----------
  'toque-sombrio': [
    { sheet: 'dark', frames: range(0, 4), at: 'self', ms: 50, scale: 0.9 },
    { sheet: 'attack1', frames: [0, 1, 2], at: 'target', ms: 70, scale: 0.8, tint: 0xb58cff },
  ],
  susurro: [
    { sheet: 'weapon', frames: range(14, 18), at: 'self', ms: 60, tint: 0xb58cff },
    { sheet: 'dark', frames: [0, 1, 2, 3], at: 'target', ms: 80, alpha: 0.8 },
  ],
  'garras-noche': [{ sheet: 'scratch', frames: [0, 1, 2, 3, 4, 0, 1, 2, 3, 4], at: 'target', ms: 55, mirror: true, scale: 1.7, tint: 0xb080ff }],
  'colmillo-oscuro': [
    { sheet: 'dark', frames: range(0, 4), at: 'target', ms: 55 },
    { sheet: 'teeth', frames: range(0, 12), at: 'target', ms: 45, scale: 1.1, tint: 0x9a70e0 },
  ],
  pesadilla: [
    { sheet: 'sleep', frames: [0, 1, 2, 3], at: 'target', ms: 70, tint: 0xb58cff },
    { sheet: 'dark', frames: range(6, 13), at: 'target', ms: 75, scale: 1.4 },
  ],
  'luna-negra': [
    { sheet: 'dark', frames: [0, 0, 0, 0, 0], at: 'target', ms: 75, scale: 1.3, dy: -0.6, rise: -0.5 },
    { sheet: 'dark', frames: range(5, 13), at: 'target', ms: 75, scale: 1.6, shake: true },
  ],

  // ---------- Lux ----------
  centelleo: [{ sheet: 'light', frames: range(0, 6), at: 'target', ms: 60, scale: 0.8 }],
  prisma: [
    { sheet: 'luster', frames: [2, 3, 2, 3], at: 'travel', ms: 50, scale: 0.5, tint: 0x9ff0ff },
    { sheet: 'light', frames: range(7, 11), at: 'target', ms: 55, tint: 0xffb8f0 },
  ],
  'lanza-luz': [
    { sheet: 'iceShards', frames: [0, 1, 2, 0, 1, 2], at: 'travel', ms: 50, mirror: true, scale: 1.2, tint: 0xffe88a },
    { sheet: 'light', frames: range(0, 5), at: 'target', ms: 60 },
  ],
  'halo-cortante': [
    { sheet: 'sword', frames: range(3, 14), at: 'target', ms: 45, mirror: true, scale: 1.2, tint: 0xfff0a0 },
    { sheet: 'light', frames: [4, 5, 6], at: 'target', ms: 70 },
  ],
  'alba-radiante': [
    { sheet: 'heal3', frames: range(19, 24), at: 'target', ms: 60, scale: 1.2 },
    { sheet: 'light', frames: range(7, 14), at: 'target', ms: 60, scale: 1.4, tint: 0xffd88a },
  ],
  'juicio-luz': [
    { sheet: 'newThunder', frames: range(0, 7), at: 'target', ms: 55, scale: 1.5, tint: 0xfff2b0 },
    { sheet: 'light', frames: range(5, 14), at: 'target', ms: 55, scale: 1.7, shake: true },
  ],
};

/** Animaciones de los efectos (se ven sobre la criatura afectada). */
export const EFFECT_ANIMS = {
  statUp: [
    { sheet: 'stats', frames: range(3, 13), at: 'self', ms: 40, scale: 1.6 },
    { sheet: 'stats', frames: [14, 14, 14, 14, 14, 14, 14], at: 'self', ms: 60, scale: 1.8, rise: 0.5 },
  ],
  statDown: [
    { sheet: 'stats', frames: range(3, 13), at: 'self', ms: 40, scale: 1.6, tint: 0x8fb8ff },
    { sheet: 'stats', frames: [14, 14, 14, 14, 14, 14, 14], at: 'self', ms: 60, scale: 1.8, rise: -0.5, flipY: true, tint: 0x8fb8ff },
  ],
  heal: [{ sheet: 'recovery', frames: [0, 1, 2, 3, 4, 5, 6, 0, 1, 2, 3, 4, 5, 6], at: 'self', ms: 50, scale: 1.4 }],
  burn: [{ sheet: 'status', frames: [12, 13, 14, 15, 16, 14, 15, 16], at: 'self', ms: 75, scale: 1.5 }],
  poison: [{ sheet: 'status', frames: [0, 1, 2, 3, 4, 5, 4, 5], at: 'self', ms: 80, scale: 1.5 }],
  paralysis: [{ sheet: 'status', frames: [9, 10, 11, 9, 10, 11, 9, 10, 11], at: 'self', ms: 70, scale: 1.5 }],
  sleep: [{ sheet: 'sleep', frames: [0, 1, 2, 3, 0, 1, 2, 3], at: 'self', ms: 100, rise: 0.3 }],
} satisfies Record<string, AnimStep[]>;

export type EffectAnimId = keyof typeof EFFECT_ANIMS;
