// Todos los números del combate en un solo sitio (PROVISIONALES).
// Se pueden ajustar sin tocar la lógica ni las pantallas.

export const BATTLE = {
  level: 5, // nivel de ambas criaturas

  // Ataques: cada criatura tiene estos dos, de su tipo principal.
  moves: {
    basic: { namePrefix: 'Golpe', power: 40, accuracy: 100 },
    strong: { namePrefix: 'Ataque', power: 70, accuracy: 85 },
  },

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
};
