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
    name: 'Mapa 1',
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
