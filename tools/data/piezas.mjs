// Catálogo de piezas de varias casillas para los mapas.
// Cada pieza sale de un tileset (`ts`) y se describe de una de estas dos formas:
//   rows: [[id, id], [id, id]]   → casillas fila a fila (0 = hueco, no se pone nada)
//   rect: [columna, fila, ancho, alto] → rectángulo del tileset (con `quitar: [ids]` para dejar huecos)
// Otros campos:
//   base: n       → las n filas de abajo son sólidas (no se pueden pisar). Todo lo que queda por
//                   encima se pinta por encima del jugador (capa "encima"): si pasa por detrás, queda
//                   tapado; nunca se ve "encima" del objeto. Si no se pone, base = 1.
//   plano: true   → cosa plana del suelo (flores pequeñas, matojos, surcos, lona): se puede pisar.
//   suelo: true   → suelo que se repite (surcos, tierra): no se comprueba si está cortado.
//
// IMPORTANTE: el generador de zonas solo acepta piezas de aquí que pasen la
// comprobación de `node tools/catalogo-piezas.mjs` (ninguna pieza cortada).
// Si cambias o añades una pieza, ejecuta el catálogo y mira su imagen en recursos/piezas/.
export const PIECES = {
  roble: { ts: 'trigales', rect: [0,1,4,4], base: 2 },
  olmo: { ts: 'trigales', rect: [4,0,4,4], base: 2 },
  torreGrano: { ts: 'trigales', rect: [8,0,4,6], base: 4 },
  carreta: { ts: 'trigales', rect: [0,5,6,5], base: 3 },
  granero: { ts: 'trigales', rect: [6,6,6,6], base: 4 },
  pozo: { ts: 'trigales', rect: [12,0,3,4], base: 2 },
  guardián: { ts: 'trigales', rect: [12,4,2,3] },
  noria: { ts: 'trigales', rect: [12,7,3,3], base: 2 },
  haz: { ts: 'trigales', rect: [0,10,1,2] },
  pacas: { ts: 'trigales', rect: [1,10,3,3], base: 2 },
  grano: { ts: 'trigales', rect: [4,10,1,1] },
  tonel: { ts: 'trigales', rect: [5,10,1,1] },
  musgo: { ts: 'trigales', rect: [12,10,2,2] },
  cantos: { ts: 'trigales', rect: [14,10,2,1] },
  manzanas: { ts: 'trigales', rect: [15,0,1,1] },
  fuego: { ts: 'trigales', rect: [14,4,2,2] },
  coles: { ts: 'trigales', rect: [6,12,2,1], plano: true },
  prímulas: { ts: 'trigales', rect: [8,12,1,1], plano: true },
  bayas: { ts: 'trigales', rect: [9,12,2,1] },
  juncos: { ts: 'trigales', rect: [11,12,1,1] },
  tramo: { ts: 'trigales', rect: [12,12,1,1] },
  poste: { ts: 'trigales', rect: [13,12,1,1] },
  // Sendero ilustrado. Las filas irregulares siguen los troncos del lindero.
  lindero: { ts: 'sendero', base: 9, rows: [
    Array.from({length:15}, (_,i)=>177+i), Array.from({length:15}, (_,i)=>193+i),
    [209,210,211,0,0,0,0,216,217,0,0,220,221], [225,226,227], [241,242], [257],[273],[289],[305],
  ] },
  indicador: { ts: 'sendero', rect: [4,14,1,2] },
  carroJardin: { ts: 'sendero', base: 2, rect: [6,14,3,3] },
  farolEspiga: { ts: 'sendero', rect: [10,14,2,3] },
  vallaHiedra: { ts: 'sendero', rect: [13,14,2,1] },
  malvas: { ts: 'sendero', rect: [4,18,2,2] },
  girasoles: { ts: 'sendero', rect: [7,18,2,2] },
  // Abeto grande (5 filas). Las ramas tocan el borde porque en el tileset hay otro árbol pegado.
  arbol: { base: 2,
    ts: 'pueblo_trigo',
    rows: [[312, 313, 314], [320, 321, 322], [328, 329, 330], [352, 353, 354], [360, 361, 362]],
    revisado: { '2,2,derecha': 'árbol azul de al lado', '3,2,derecha': 'árbol azul de al lado' },
  },
  arbolAzul: { base: 2,
    ts: 'pueblo_trigo',
    rows: [[315, 316, 317], [323, 324, 325], [331, 332, 333], [355, 356, 357], [363, 364, 365]],
    revisado: {
      '0,1,arriba': 'rocas de encima',
      '2,0,izquierda': 'árbol verde de al lado',
      '3,0,izquierda': 'árbol verde de al lado',
      '2,2,derecha': 'pared de ladrillo de al lado',
      '3,2,derecha': 'pared de ladrillo de al lado',
    },
  },
  // Abeto pequeño (4 filas): la de arriba va en la capa "encima".
  arbusto: { base: 2, ts: 'pueblo_trigo', rows: [[35, 36], [43, 44], [51, 52], [59, 60]], revisado: { '2,1,derecha': 'palmera de al lado' } },
  // 416 es la parte de abajo del barril y 421 la sombra de un poste: no son del silo.
  silo: { base: 7, ts: 'pueblo_trigo', rect: [0, 52, 6, 8], quitar: [416, 421] },
  // Casa entera: tejado (4 filas), fachada (3), macetas (2) y el cartel "BAR" que sobresale a la derecha.
  casa: { base: 5,
    ts: 'pueblo_trigo',
    rows: [
      [480, 481, 482, 483, 484, 485, 486, 0],
      [488, 489, 490, 491, 492, 493, 494, 0],
      [496, 497, 498, 499, 500, 501, 502, 0],
      [504, 505, 506, 507, 508, 509, 510, 0],
      [512, 513, 514, 515, 516, 517, 518, 0],
      [520, 521, 522, 523, 524, 525, 526, 0],
      [528, 529, 530, 531, 532, 533, 534, 535],
      [536, 537, 538, 539, 540, 541, 542, 0],
      [544, 545, 546, 547, 548, 549, 550, 0],
    ],
    revisado: { '7,6,derecha': 'solo sigue la sombra gris del suelo' },
  },
  carroFlores: { base: 2, ts: 'pueblo_trigo', rect: [0, 7, 3, 3], revisado: { '2,0,abajo': 'losas de piedra de debajo', '2,1,abajo': 'losas de piedra de debajo' } },
  farola: { ts: 'pueblo_trigo', rows: [[160, 161], [168, 169], [176, 177]], revisado: { '0,0,arriba': 'casilla de arena de encima' } },
  girasol: { ts: 'pueblo_trigo', rows: [[40], [48]] },
  enredadera: { base: 2, ts: 'pueblo_trigo', rows: [[41, 42], [49, 50]] },
  roca: { ts: 'pueblo_trigo', rows: [[272, 273, 274], [280, 281, 282]], revisado: { '0,1,arriba': 'sombra de la caja de encima', '1,1,abajo': 'piedras planas de debajo' } },
  rocaAlta: { ts: 'pueblo_trigo', rows: [[284, 285], [292, 293]], revisado: { '1,1,abajo': 'muro de rocas de debajo' } },
  rocaPlana: { ts: 'pueblo_trigo', rows: [[288, 289]], revisado: { '0,1,arriba': 'sombra de la roca de encima' } },
  piedra: { ts: 'pueblo_trigo', rows: [[119]] },
  piedra2: { ts: 'pueblo_trigo', rows: [[290]] },
  // La punta de esta piedra está en la casilla de encima (283).
  piedra3: { ts: 'pueblo_trigo', rows: [[283], [291]], revisado: { '1,0,abajo': 'muro de rocas de debajo' } },
  matojo: { plano: true, ts: 'pueblo_trigo', rows: [[118]] },
  barril: { ts: 'pueblo_trigo', rows: [[408], [416]] },
  caja: {
    ts: 'pueblo_trigo',
    rows: [[256, 257], [264, 265]],
    revisado: { '0,0,arriba': 'sombra de la farola de encima', '0,1,arriba': 'poste de la farola de encima', '1,1,abajo': 'roca de debajo' },
  },
  // Gavilla sola (2 filas). La 144 (gavilla baja de al lado) está cortada en recto por arriba: no se usa.
  // El borde izquierdo de la gavilla tiene huecos (no es un corte recto); toca la otra gavilla.
  gavilla: {
    ts: 'pueblo_trigo',
    rows: [[137], [145]],
    revisado: { '0,0,derecha': 'loma de al lado', '1,0,izquierda': 'gavilla 144 pegada', '1,0,derecha': 'loma de al lado', '1,0,abajo': 'arena de debajo' },
  },
  gavilla2: { ts: 'granja_maz', rows: [[97], [105]], revisado: { '1,0,izquierda': 'gavilla 104 pegada' } },
  gavilla3: { ts: 'granja_maz', rows: [[113], [121]], revisado: { '1,0,izquierda': 'gavilla 120 pegada' } },
  montones: { base: 3, ts: 'granja_maz', rect: [0, 69, 3, 4] },
  saco: { ts: 'granja_maz', rows: [[557], [565]] },
  // Carromato reducido al 75 % (lo hace tools/preparar-extras.mjs a partir del de Granja Maz).
  carromato: { base: 3, ts: 'extras', rect: [0, 1, 6, 6] },
  surcos: { plano: true, ts: 'pueblo_trigo', rect: [3, 12, 3, 3], suelo: true },
  tierraArada: { plano: true, ts: 'pueblo_trigo', rect: [0, 12, 3, 3], suelo: true },
  flores: { plano: true, ts: 'pueblo_trigo', rows: [[7]] },
  floresAzules: { plano: true, ts: 'pueblo_trigo', rows: [[22]] },
  florRoja: { ts: 'pueblo_trigo', rows: [[5], [13]] },
  florBlanca: { ts: 'pueblo_trigo', rows: [[6], [14]] },
  florMorada: { ts: 'pueblo_trigo', rows: [[21], [29]] },
  lona: { plano: true, ts: 'granja_maz', rect: [3, 71, 3, 3] },
};
