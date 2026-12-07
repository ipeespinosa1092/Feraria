// Todos los números del combate en un solo sitio (PROVISIONALES).
// Se pueden ajustar sin tocar la lógica ni las pantallas.

export const BATTLE = {
  level: 5, // nivel de ambas criaturas

  // Cuántos ataques lleva cada criatura (los elige creatures.ts del pool de moves.ts).
  movesPerCreature: 4,

  // Fórmula de daño:
  // ((levelMul × nivel / levelDiv + levelAdd) × potencia × Ataque / Defensa / powerDiv + flatAdd) × bonos × aleatorio
  damage: {
    levelMul: 2,
    levelDiv: 5,
    levelAdd: 2,
    powerDiv: 50,
    flatAdd: 3, // era 2 en el brief; subido en el ajuste de equilibrio
    sameTypeBonus: 1.2, // si el ataque es del tipo principal del atacante
    strongMul: 1.5, // "¡Es muy eficaz!"
    weakMul: 0.5, // "No es muy eficaz…"
    randomMin: 0.85,
    randomMax: 1.0,
    minimum: 1,
  },

  // Efectos de los ataques (aprobados por Felipe al crear el pool de ataques).
  effects: {
    // Estadísticas por escalones de −3 a +3. Multiplicador de cada escalón (índice 0 = −3 … 6 = +3):
    // cada escalón hacia arriba ×1,5 y cada uno hacia abajo ×0,67.
    stageMin: -3,
    stageMax: 3,
    stageMul: [0.3, 0.44, 0.67, 1, 1.5, 2.25, 3.375],
    healFraction: 1 / 2, // Curar: mitad de la vida máxima
    drainFraction: 1 / 2, // Drenar: recupera la mitad del daño hecho
    recoilFraction: 1 / 4, // Rebote: quien ataca recibe 1/4 del daño que hace
    critChance: 1 / 16, // golpe crítico normal
    highCritChance: 1 / 4, // ataques de "crítico fácil"
    critMul: 1.5,
    burnFraction: 1 / 12, // Quemado: pierde 1/12 de la vida máxima cada turno…
    burnAttackMul: 0.75, // …y pega un 25 % menos
    poisonFraction: 1 / 8, // Envenenado: pierde 1/8 de la vida máxima cada turno
    paralysisSpeedMul: 0.5, // Paralizado: mitad de velocidad…
    paralysisSkipChance: 1 / 4, // …y 1 de cada 4 turnos no se mueve
    sleepTurnsMin: 1, // Dormido: de 1 a 3 turnos sin actuar
    sleepTurnsMax: 3,
  },

  // PS máximos = Vida × hpMul × nivel / hpDiv + nivel + hpAdd
  hp: { hpMul: 2, hpDiv: 100, hpAdd: 20 }, // hpAdd era 10 en el brief; subido en el ajuste de equilibrio
};

// Aspecto y ritmo de la pantalla de combate.
export const BATTLE_UI = {
  hpGreenAbove: 0.5, // verde por encima del 50 %
  hpYellowAbove: 0.2, // amarilla entre el 50 y el 20 %, roja por debajo
  hpColors: { green: 0x4caf50, yellow: 0xf2c418, red: 0xe4572e },
  hpDrainMsPerPoint: 60, // lo que tarda la barra en bajar cada PS
  hpDrainMinMs: 300,
  hpDrainMaxMs: 1200,
  entranceMs: 700,
  breatheMs: 1100, // duración de cada respiración (ida)
  breatheScaleY: 1.04, // estiramiento vertical al respirar
  lungeMs: 140,
  shakeMs: 50,
  shakeTimes: 4,
  flashTimes: 3,
  faintMs: 650,
  statBumpMs: 160, // pequeño salto (sube) o agachada (baja) al cambiar una estadística
  // Marca de estado en el panel de vida.
  statusBadges: {
    burn: { label: 'QUE', color: 0xe4572e, textColor: '#ffffff' },
    poison: { label: 'ENV', color: 0x8e4fb5, textColor: '#ffffff' },
    paralysis: { label: 'PAR', color: 0xf2c418, textColor: '#1f2430' },
    sleep: { label: 'DOR', color: 0x8a94a3, textColor: '#ffffff' },
  },
};

// Textos de los combates (para cambiarlos sin tocar la lógica).
export const BATTLE_TEXT = {
  statNames: { attack: 'el Ataque', defense: 'la Defensa', speed: 'la Velocidad' },
  statusGot: {
    burn: '¡{n} se ha quemado!',
    poison: '¡{n} sufre envenenamiento!',
    paralysis: '¡{n} sufre parálisis! Puede que no se mueva.',
    sleep: '¡{n} se ha dormido!',
  },
  hp: {
    heal: '{n} ha recuperado vida.',
    drain: '¡{n} ha absorbido energía!',
    recoil: '{n} se ha hecho daño con el rebote.',
    burn: '{n} sufre por la quemadura.',
    poison: '{n} sufre por el veneno.',
  },
  cantSleep: '{n} está durmiendo…',
  cantParalysis: '¡{n} no se puede mover por la parálisis!',
  wake: '¡{n} se ha despertado!',
  crit: '¡Golpe crítico!',
  hits: '¡Le ha dado {x} veces!',
  fail: '¡No ha tenido efecto!',
  statUp: '¡Ha subido {s} de {n}!',
  statUpMuch: '¡Ha subido mucho {s} de {n}!',
  statDown: '¡Ha bajado {s} de {n}!',
  statDownMuch: '¡Ha bajado mucho {s} de {n}!',
  statMaxed: '¡{S} de {n} no puede subir más!',
  statMinned: '¡{S} de {n} no puede bajar más!',
};
