// Números del movimiento por el mapa. Cámbialos aquí sin tocar el resto.

export const WORLD = {
  /** Tamaño de una casilla en píxeles del arte. */
  tileSize: 16,
  /** Milisegundos que tarda el protagonista en andar una casilla. */
  stepMs: 210,
  /**
   * Cuántas casillas queremos ver, más o menos, en el lado corto de la pantalla.
   * El juego elige el aumento entero (×2, ×3, ×4…) que más se acerque a esto.
   */
  tilesOnShortSide: 10,
  /** Aumento mínimo y máximo de las casillas. */
  minZoom: 2,
  maxZoom: 8,
};

/** Los mapas que se pueden abrir desde el menú. */
export const MAPS = {
  mapa1: {
    name: 'Mapa de prueba',
    file: 'assets/mapas/mapa1.json',
    tileset: 'tileset_provisional',
    tilesetFile: 'assets/mapas/tileset_provisional.png',
  },
} as const;

export type MapId = keyof typeof MAPS;

export const HERO = {
  file: 'assets/personajes/protagonista_provisional.png',
  frameWidth: 16,
  frameHeight: 32,
};

// ---------------------------------------------------------------------------
// Mapas por zonas (mapa 1 en adelante): cada zona ocupa una pantalla.
// ---------------------------------------------------------------------------
export const ZONE_WORLD = {
  /** Tamaño de una casilla en píxeles del arte. */
  tileSize: 32,
  /** Milisegundos que tarda el jugador en andar una casilla. */
  stepMs: 190,
  runStepMs: 105,
  /** Duración del fundido al cruzar una puerta (cada mitad). */
  fadeMs: 160,
  /** Color de las bandas que sobran alrededor de la zona. */
  bandColor: 0x1f2430,
};

/** Los mapas por zonas que se pueden abrir desde el menú. */
export const ZONE_MAPS = {
  mapa1: {
    name: 'Mapa 1 · Los trigales',
    /** Carpeta del mapa: dentro están mapa1.json, zonas/ y tilesets/. */
    base: 'assets/mapa1/',
    file: 'mapa1.json',
  },
} as const;

export type ZoneMapId = keyof typeof ZONE_MAPS;

export const PLAYER_MARKER = {
  file: 'assets/mapa1/personajes/viajero.png',
  frameWidth: 144,
  frameHeight: 156,
  scale: 1 / 3,
};
